import eventsRepository from '../repositories/events.repository.js';
import { httpError } from '../utils/index.js';
import { ROLES } from '../config/roles.js';

const VALID_STATUSES = ['draft', 'published', 'cancelled', 'completed'];

export class EventsService {
  /**
   * Obtiene todos los eventos.
   * @returns {Promise<Array>} Lista de eventos.
   */
  async getAllEvents() {
    return eventsRepository.getAll();
  }

  /**
   * Crea un evento asignando al usuario autenticado como organizador.
   * @param {string} organizerId - id del usuario que crea el evento.
   * @param {object} data - Datos del evento desde el body.
   * @returns {Promise<object>} Evento creado.
   */
  async createEvent(organizerId, data) {
    const title = String(data?.title ?? '').trim();
    const description = String(data?.description ?? '').trim();
    const location = String(data?.location ?? '').trim();
    const date = data?.date ? new Date(data.date) : null;
    const capacity = Number(data?.capacity);

    if (!title || !description || !location) {
      throw httpError(400, 'Faltan campos obligatorios');
    }

    if (!date || Number.isNaN(date.getTime())) {
      throw httpError(400, 'La fecha es inválida');
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      throw httpError(400, 'La capacidad debe ser un número entero mayor o igual a 1');
    }

    const price = data?.price !== undefined ? Number(data.price) : 0;
    if (Number.isNaN(price) || price < 0) {
      throw httpError(400, 'El precio debe ser un número mayor o igual a 0');
    }

    return eventsRepository.create({
      title,
      description,
      location,
      date,
      capacity,
      price,
      organizer: organizerId,
    });
  }

  /**
   * Actualiza un evento. Solo su organizador (o un admin) puede hacerlo.
   * @param {object} actor - Usuario autenticado ({ id, role }).
   * @param {string} eventId - id del evento a modificar.
   * @param {object} data - Campos a actualizar.
   * @returns {Promise<object>} Evento actualizado.
   */
  async updateEvent(actor, eventId, data) {
    const event = await eventsRepository.findById(eventId);
    if (!event) {
      throw httpError(404, 'Evento no encontrado');
    }

    this.#assertCanManage(actor, event);

    const updates = this.#buildUpdates(data);
    return eventsRepository.updateById(eventId, updates);
  }

  /**
   * Elimina un evento. Solo su organizador (o un admin) puede hacerlo.
   * @param {object} actor - Usuario autenticado ({ id, role }).
   * @param {string} eventId - id del evento a eliminar.
   * @returns {Promise<object|null>} Evento eliminado.
   */
  async deleteEvent(actor, eventId) {
    const event = await eventsRepository.findById(eventId);
    if (!event) {
      throw httpError(404, 'Evento no encontrado');
    }

    this.#assertCanManage(actor, event);
    return eventsRepository.deleteById(eventId);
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

  // Filtra y valida solo los campos editables de un evento.
  #buildUpdates(data) {
    const updates = {};

    if (data?.title !== undefined) {
      const title = String(data.title).trim();
      if (!title) throw httpError(400, 'El título no puede estar vacío');
      updates.title = title;
    }

    if (data?.description !== undefined) {
      const description = String(data.description).trim();
      if (!description) throw httpError(400, 'La descripción no puede estar vacía');
      updates.description = description;
    }

    if (data?.location !== undefined) {
      const location = String(data.location).trim();
      if (!location) throw httpError(400, 'La ubicación no puede estar vacía');
      updates.location = location;
    }

    if (data?.date !== undefined) {
      const date = new Date(data.date);
      if (Number.isNaN(date.getTime())) throw httpError(400, 'La fecha es inválida');
      updates.date = date;
    }

    if (data?.capacity !== undefined) {
      const capacity = Number(data.capacity);
      if (!Number.isInteger(capacity) || capacity < 1) {
        throw httpError(400, 'La capacidad debe ser un número entero mayor o igual a 1');
      }
      updates.capacity = capacity;
    }

    if (data?.price !== undefined) {
      const price = Number(data.price);
      if (Number.isNaN(price) || price < 0) {
        throw httpError(400, 'El precio debe ser un número mayor o igual a 0');
      }
      updates.price = price;
    }

    if (data?.status !== undefined) {
      if (!VALID_STATUSES.includes(data.status)) {
        throw httpError(400, 'El estado no es válido');
      }
      updates.status = data.status;
    }

    return updates;
  }
}

export const eventsService = new EventsService();
export default eventsService;
