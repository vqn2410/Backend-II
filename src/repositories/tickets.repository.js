import ticketsDAO from '../dao/tickets.dao.js';

const active = { $in: ['confirmed', 'pending'] };

export class TicketsRepository {
  findById(id) {
    return ticketsDAO.findById(id);
  }

  findByUser(user) {
    return ticketsDAO.find({ user });
  }

  findByEvent(event) {
    return ticketsDAO.find({ event });
  }

  activeReservations(event) {
    return ticketsDAO.findSlots({ event, status: active });
  }

  async countOccupiedPlaces(event) {
    const reservations = await this.activeReservations(event);
    return reservations.reduce((total, item) => total + item.quantity, 0);
  }

  async reserve(event, user, slots) {
    try {
      return await ticketsDAO.create({ event, user, slots, quantity: slots.length });
    } catch (error) {
      // Si otra solicitud ganó la plaza, el servicio vuelve a comprobar disponibilidad.
      if (error.code === 11000 && error.keyPattern?.slots) return null;
      throw error;
    }
  }

  cancelTicket(id) {
    return ticketsDAO.update(
      { _id: id, status: active },
      { status: 'cancelled', cancelledAt: new Date() }
    );
  }
}

export default new TicketsRepository();
