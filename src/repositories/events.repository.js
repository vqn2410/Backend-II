import eventsDAO from '../dao/events.dao.js';

// Capa de Repositorio: Abstracción entre los servicios y la persistencia (DAO)
export class EventsRepository {
  /**
   * Obtiene todos los eventos.
   * @returns {Promise<Array>} Lista de eventos.
   */
  async getAll() {
    return eventsDAO.getAll();
  }

  /**
   * Busca un evento por id.
   * @param {string} id - Identificador del evento.
   * @returns {Promise<object|null>} Documento del evento o null.
   */
  async findById(id) {
    return eventsDAO.findById(id);
  }

  /**
   * Crea un evento.
   * @param {object} data - Datos del evento.
   * @returns {Promise<object>} Documento del evento creado.
   */
  async create(data) {
    return eventsDAO.create(data);
  }

  /**
   * Actualiza un evento por id.
   * @param {string} id - Identificador del evento.
   * @param {object} data - Campos a actualizar.
   * @returns {Promise<object|null>} Documento actualizado o null.
   */
  async updateById(id, data) {
    return eventsDAO.updateById(id, data);
  }

  /**
   * Elimina un evento por id.
   * @param {string} id - Identificador del evento.
   * @returns {Promise<object|null>} Documento eliminado o null.
   */
  async deleteById(id) {
    return eventsDAO.deleteById(id);
  }
}

export const eventsRepository = new EventsRepository();
export default eventsRepository;
