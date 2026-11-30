import EventModel from '../models/Event.js';

// Capa DAO (Data Access Object): Operaciones directas sobre la base de datos
export class EventsDAO {
  /**
   * Obtiene todos los eventos de la base de datos.
   * @returns {Promise<Array>} Lista de eventos.
   */
  async getAll() {
    return EventModel.find();
  }

  /**
   * Busca un evento por su id.
   * @param {string} id - Identificador del evento.
   * @returns {Promise<object|null>} Documento del evento o null.
   */
  async findById(id) {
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
    return EventModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
  }

  /**
   * Elimina un evento por id.
   * @param {string} id - Identificador del evento.
   * @returns {Promise<object|null>} Documento eliminado o null.
   */
  async deleteById(id) {
    return EventModel.findByIdAndDelete(id);
  }
}

export const eventsDAO = new EventsDAO();
export default eventsDAO;
