import eventsDAO from '../dao/events.dao.js';

// Capa de Repositorio: Abstracción entre los servicios y la persistencia (DAO).
export class EventsRepository {
  changeStatus(id, status) {
    return eventsDAO.updateById(id, { status });
  }

  /**
   * Obtiene una página de eventos filtrados y ordenados junto al total.
   * @param {object} options - { filter, sort, skip, limit }.
   * @returns {Promise<{ events: Array, total: number }>}
   */
  async findPaginated(options) {
    return eventsDAO.findPaginated(options);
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
}

export const eventsRepository = new EventsRepository();
export default eventsRepository;
