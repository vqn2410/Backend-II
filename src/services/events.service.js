import { eventDTO } from '../dto/event.dto.js';
import ticketsRepository from '../repositories/tickets.repository.js';
import eventsRepository from '../repositories/events.repository.js';
import { EVENT_STATUSES, VALID_EVENT_STATUSES } from '../config/eventStatuses.js';
import { httpError } from '../utils/index.js';
import { ROLES } from '../config/roles.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const ALLOWED_SORT_FIELDS = ['date', 'price', 'capacity', 'title', 'createdAt'];
const INITIAL_STATUSES = [EVENT_STATUSES.DRAFT, EVENT_STATUSES.PUBLISHED];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isDateOnlyString = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export class EventsService {
  /**
   * Lista eventos con filtros, paginación y ordenamiento.
   * @param {object} query - Query params (status, category, location, dateFrom, dateTo, page, limit, sort, order).
   * @returns {Promise<{ data: Array, page: number, limit: number, total: number, totalPages: number }>}
   */
  async listEvents(query = {}) {
    const filter = this.#buildFilter(query);
    const { page, limit, skip } = this.#parsePagination(query);
    const sort = this.#parseSort(query);

    const { events, total } = await eventsRepository.findPaginated({
      filter,
      sort,
      skip,
      limit,
    });

    return {
      data: events.map(eventDTO),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Obtiene el detalle de un evento por su id.
   * @param {string} eventId - id del evento.
   * @returns {Promise<object>} Evento encontrado.
   */
  async getEventById(eventId) {
    const event = await eventsRepository.findById(eventId);
    if (!event) {
      throw httpError(404, 'Evento no encontrado');
    }
    return eventDTO(event);
  }

  /**
   * Crea un evento asignando automáticamente al usuario autenticado como organizador.
   * Ignora cualquier `organizer` enviado en el body.
   * @param {string} organizerId - id del usuario que crea el evento (desde req.user).
   * @param {object} data - Datos del evento desde el body.
   * @returns {Promise<object>} Evento creado.
   */
  async createEvent(organizerId, data) {
    const title = this.#parseNonEmptyString(data?.title);
    const description = this.#parseNonEmptyString(data?.description);
    const category = this.#parseNonEmptyString(data?.category);
    const location = this.#parseNonEmptyString(data?.location);

    if (!title || !description || !category || !location) {
      throw httpError(400, 'Faltan campos obligatorios');
    }

    const date = this.#parseFutureDate(data?.date);
    const capacity = this.#parseCapacity(data?.capacity);
    const price = data?.price !== undefined ? this.#parsePrice(data.price) : 0;

    let status = EVENT_STATUSES.DRAFT;
    if (data?.status !== undefined) {
      if (typeof data.status !== 'string' || !VALID_EVENT_STATUSES.includes(data.status)) {
        throw httpError(400, 'El estado no es válido');
      }
      if (!INITIAL_STATUSES.includes(data.status)) {
        throw httpError(400, 'Un evento nuevo solo puede crearse en estado draft o published');
      }
      status = data.status;
    }

    return eventDTO(await eventsRepository.create({
      title,
      description,
      category,
      location,
      date,
      capacity,
      price,
      status,
      organizer: organizerId,
    }));
  }

  /**
   * Actualiza un evento. Solo su organizador (o un admin) puede hacerlo.
   * Los eventos cancelados no pueden modificarse.
   * @param {object} actor - Usuario autenticado ({ id, role }).
   * @param {string} eventId - id del evento a modificar.
   * @param {object} data - Campos a actualizar.
   * @returns {Promise<object>} Evento actualizado.
   */
  async updateEvent(actor, eventId, data) {
    const event = await this.getEventById(eventId);
    this.#assertCanManage(actor, event);

    if (event.status === EVENT_STATUSES.CANCELLED) {
      throw httpError(400, 'No se puede modificar un evento cancelado');
    }

    const updates = this.#buildUpdates(data, event.status);
    if (updates.capacity !== undefined &&
        updates.capacity < await ticketsRepository.countOccupiedPlaces(eventId)) {
      throw httpError(409, 'La capacidad no puede ser menor a las inscripciones activas');
    }
    return eventDTO(await eventsRepository.updateById(eventId, updates));
  }

  /**
   * Cambia el estado de un evento (incluyendo su cancelación lógica con status = 'cancelled').
   * Solo su organizador (o un admin) puede hacerlo.
   * @param {object} actor - Usuario autenticado ({ id, role }).
   * @param {string} eventId - id del evento.
   * @param {string} nextStatus - Nuevo estado deseado.
   * @returns {Promise<object>} Evento actualizado.
   */
  async updateEventStatus(actor, eventId, nextStatus) {
    const event = await this.getEventById(eventId);
    this.#assertCanManage(actor, event);

    this.#validateStatusTransition(event.status, nextStatus);
    return eventDTO(await eventsRepository.changeStatus(eventId, nextStatus));
  }

  // Regla de propiedad: un organizer solo gestiona sus propios eventos;
  // un admin puede gestionar cualquiera.
  #assertCanManage(actor, event) {
    const isAdmin = actor.role === ROLES.ADMIN;
    const isOwner = String(event.organizer) === String(actor.id);

    if (!isAdmin && !isOwner) {
      throw httpError(403, 'No tenés permisos para realizar esta acción');
    }
  }

  #validateStatusTransition(currentStatus, nextStatus) {
    if (currentStatus === EVENT_STATUSES.CANCELLED) {
      throw httpError(400, 'No se puede modificar un evento cancelado');
    }

    if (typeof nextStatus !== 'string' || !VALID_EVENT_STATUSES.includes(nextStatus)) {
      throw httpError(400, 'El estado no es válido');
    }

    if (
      nextStatus === EVENT_STATUSES.PUBLISHED &&
      currentStatus === EVENT_STATUSES.FINISHED
    ) {
      throw httpError(400, 'No se puede publicar un evento finalizado o cancelado');
    }

    if (
      currentStatus === EVENT_STATUSES.FINISHED &&
      nextStatus !== EVENT_STATUSES.FINISHED
    ) {
      throw httpError(400, 'No se puede cambiar el estado de un evento finalizado');
    }
  }

  // Filtra y valida solo los campos editables de un evento (ignora `organizer`).
  #buildUpdates(data, currentStatus) {
    const updates = {};

    if (data?.title !== undefined) {
      const title = this.#parseNonEmptyString(data.title);
      if (!title) throw httpError(400, 'El título no puede estar vacío');
      updates.title = title;
    }

    if (data?.description !== undefined) {
      const description = this.#parseNonEmptyString(data.description);
      if (!description) throw httpError(400, 'La descripción no puede estar vacía');
      updates.description = description;
    }

    if (data?.category !== undefined) {
      const category = this.#parseNonEmptyString(data.category);
      if (!category) throw httpError(400, 'La categoría no puede estar vacía');
      updates.category = category;
    }

    if (data?.location !== undefined) {
      const location = this.#parseNonEmptyString(data.location);
      if (!location) throw httpError(400, 'La ubicación no puede estar vacía');
      updates.location = location;
    }

    if (data?.date !== undefined) {
      updates.date = this.#parseFutureDate(data.date);
    }

    if (data?.capacity !== undefined) {
      updates.capacity = this.#parseCapacity(data.capacity);
    }

    if (data?.price !== undefined) {
      updates.price = this.#parsePrice(data.price);
    }

    if (data?.status !== undefined) {
      this.#validateStatusTransition(currentStatus, data.status);
      updates.status = data.status;
    }

    return updates;
  }

  #buildFilter(query) {
    const filter = {};

    if (query.status !== undefined && query.status !== '') {
      if (typeof query.status !== 'string' || !VALID_EVENT_STATUSES.includes(query.status)) {
        throw httpError(400, 'El filtro status no es válido');
      }
      filter.status = query.status;
    }

    if (query.category !== undefined && query.category !== '') {
      if (typeof query.category !== 'string') {
        throw httpError(400, 'El filtro category no es válido');
      }
      const category = query.category.trim();
      if (category) {
        filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
      }
    }

    if (query.location !== undefined && query.location !== '') {
      if (typeof query.location !== 'string') {
        throw httpError(400, 'El filtro location no es válido');
      }
      const location = query.location.trim();
      if (location) {
        filter.location = new RegExp(escapeRegex(location), 'i');
      }
    }

    let fromDate = null;
    let toDate = null;

    if (query.dateFrom !== undefined && query.dateFrom !== '') {
      if (typeof query.dateFrom !== 'string') {
        throw httpError(400, 'El filtro dateFrom es inválido');
      }
      fromDate = new Date(query.dateFrom.trim());
      if (Number.isNaN(fromDate.getTime())) {
        throw httpError(400, 'El filtro dateFrom es inválido');
      }
    }

    if (query.dateTo !== undefined && query.dateTo !== '') {
      if (typeof query.dateTo !== 'string') {
        throw httpError(400, 'El filtro dateTo es inválido');
      }
      const rawTo = query.dateTo.trim();
      toDate = new Date(rawTo);
      if (Number.isNaN(toDate.getTime())) {
        throw httpError(400, 'El filtro dateTo es inválido');
      }
      if (isDateOnlyString(rawTo)) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
    }

    if (fromDate && toDate && fromDate > toDate) {
      throw httpError(400, 'El rango de fechas es inválido');
    }

    if (fromDate || toDate) {
      filter.date = {};
      if (fromDate) filter.date.$gte = fromDate;
      if (toDate) filter.date.$lte = toDate;
    }

    return filter;
  }

  #parsePagination(query) {
    let page = DEFAULT_PAGE;
    let limit = DEFAULT_LIMIT;

    if (query.page !== undefined && query.page !== '') {
      const parsedPage = Number(query.page);
      if (!Number.isInteger(parsedPage) || parsedPage < 1) {
        throw httpError(400, 'El parámetro page debe ser un entero mayor o igual a 1');
      }
      page = parsedPage;
    }

    if (query.limit !== undefined && query.limit !== '') {
      const parsedLimit = Number(query.limit);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
        throw httpError(400, `El parámetro limit debe ser un entero entre 1 y ${MAX_LIMIT}`);
      }
      limit = parsedLimit;
    }

    return { page, limit, skip: (page - 1) * limit };
  }

  #parseSort(query) {
    if (query.sort === undefined || query.sort === '') {
      return { date: 1 };
    }

    if (typeof query.sort !== 'string') {
      throw httpError(400, 'El parámetro sort no es válido');
    }

    const rawSort = query.sort.trim();
    let field = rawSort;
    let direction = 1;

    if (rawSort.includes(':')) {
      const [rawField, rawDir] = rawSort.split(':');
      if (!['asc', 'desc'].includes(rawDir)) {
        throw httpError(400, 'La dirección de ordenamiento debe ser asc o desc');
      }
      field = rawField;
      direction = rawDir === 'desc' ? -1 : 1;
    } else if (rawSort.startsWith('-')) {
      field = rawSort.slice(1);
      direction = -1;
    } else {
      if (rawSort.startsWith('+')) {
        field = rawSort.slice(1);
      }
      if (query.order !== undefined && query.order !== '') {
        if (!['asc', 'desc'].includes(query.order)) {
          throw httpError(400, 'El parámetro order debe ser asc o desc');
        }
        direction = query.order === 'desc' ? -1 : 1;
      }
    }

    if (!ALLOWED_SORT_FIELDS.includes(field)) {
      throw httpError(400, 'El campo de ordenamiento no es válido');
    }

    return { [field]: direction };
  }

  #parseNonEmptyString(value) {
    if (typeof value !== 'string') return '';
    return value.trim();
  }

  #parseFutureDate(rawDate) {
    if (
      rawDate === undefined ||
      rawDate === null ||
      rawDate === '' ||
      typeof rawDate === 'boolean'
    ) {
      throw httpError(400, 'La fecha es inválida');
    }

    const date = new Date(rawDate);
    if (Number.isNaN(date.getTime())) {
      throw httpError(400, 'La fecha es inválida');
    }

    if (date.getTime() <= Date.now()) {
      throw httpError(400, 'La fecha del evento no puede ser en el pasado');
    }

    return date;
  }

  #parseCapacity(rawCapacity) {
    if (
      rawCapacity === undefined ||
      rawCapacity === null ||
      rawCapacity === '' ||
      typeof rawCapacity === 'boolean'
    ) {
      throw httpError(400, 'La capacidad debe ser un número entero mayor a 0');
    }

    const capacity = Number(rawCapacity);
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw httpError(400, 'La capacidad debe ser un número entero mayor a 0');
    }

    return capacity;
  }

  #parsePrice(rawPrice) {
    if (
      rawPrice === null ||
      rawPrice === '' ||
      typeof rawPrice === 'boolean'
    ) {
      throw httpError(400, 'El precio debe ser un número mayor o igual a 0');
    }

    const price = Number(rawPrice);
    if (!Number.isFinite(price) || price < 0) {
      throw httpError(400, 'El precio debe ser un número mayor o igual a 0');
    }

    return price;
  }
}

export const eventsService = new EventsService();
export default eventsService;
