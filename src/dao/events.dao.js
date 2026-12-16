import { isValidObjectId } from 'mongoose';
import EventModel from '../models/Event.js';

// Capa DAO (Data Access Object): Operaciones directas sobre la base de datos.
// Los eventos no se eliminan físicamente (la cancelación cambia status a 'cancelled').
export class EventsDAO {
  /**
   * Lista eventos aplicando filtros, ordenamiento y paginación junto al total.
   * @param {object} options - { filter, sort, skip, limit }.
   * @returns {Promise<{ events: Array, total: number }>}
   */
  async findPaginated({ filter = {}, sort = { date: 1 }, skip = 0, limit = 10 } = {}) {
    const [events, total] = await Promise.all([
      EventModel.find(filter).sort(sort).skip(skip).limit(limit),
      EventModel.countDocuments(filter),
    ]);
    return { events, total };
  }

  /**
   * Busca un evento por su id.
   * @param {string} id - Identificador del evento.
   * @returns {Promise<object|null>} Documento del evento o null.
   */
  async findById(id) {
    if (!isValidObjectId(id)) return null;
    return EventModel.findById(id);
  }

  /**
   * Crea un nuevo evento.
   * @param {object} data - Datos del evento (incluye `organizer`).
   * @returns {Promise<object>} Documento del evento creado.
   */
  async create(data) {
    return EventModel.create(data);
  }

  /**
   * Actualiza un evento por id y devuelve el documento actualizado.
   * @param {string} id - Identificador del evento.
   * @param {object} data - Campos a actualizar.
   * @returns {Promise<object|null>} Documento actualizado o null.
   */
  async updateById(id, data) {
    if (!isValidObjectId(id)) return null;
    return EventModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
  }
}

export const eventsDAO = new EventsDAO();
export default eventsDAO;
