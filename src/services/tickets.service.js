import { ROLES } from '../config/roles.js';
import events from '../repositories/events.repository.js';
import tickets from '../repositories/tickets.repository.js';
import { EVENT_STATUSES } from '../config/eventStatuses.js';
import { ticketDTO } from '../dto/ticket.dto.js';
import { httpError } from '../utils/index.js';
import { sendConfirmation } from './mail.service.js';

function validateId(id) {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
    throw httpError(400, 'Identificador inválido');
  }
}

export async function enroll(userId, eventId, quantity = 1) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw httpError(400, 'La cantidad debe ser un entero positivo');
  }
  validateId(eventId);
  // Releer después de cada colisión de plaza entre solicitudes concurrentes.
  for (let attempt = 0; attempt < 10; attempt++) {
    const event = await events.findById(eventId);
    if (!event) throw httpError(404, 'Evento no encontrado');
    if (event.status !== EVENT_STATUSES.PUBLISHED || event.date <= new Date()) {
      throw httpError(409, 'El evento no admite inscripciones');
    }
    const active = await tickets.activeReservations(eventId);
    if (active.some(ticket => String(ticket.user) === userId)) {
      throw httpError(409, 'Ya estás inscripto en este evento');
    }
    const occupied = new Set(active.flatMap(ticket => ticket.slots));
    if (quantity > event.capacity - occupied.size) {
      throw httpError(409, 'No hay cupos suficientes');
    }

    const slots = [];
    for (let slot = 1; slots.length < quantity; slot++) {
      if (!occupied.has(slot)) slots.push(slot);
    }
    const ticket = await tickets.reserve(eventId, userId, slots);
    if (ticket) {
      const result = ticketDTO(ticket);
      await sendConfirmation(result);
      return result;
    }
  }
  throw httpError(409, 'La disponibilidad cambió. Volvé a intentar');
}

export async function myTickets(userId) {
  return (await tickets.findByUser(userId)).map(ticketDTO);
}

export async function eventTickets(actor, eventId) {
  validateId(eventId);
  const event = await events.findById(eventId);
  if (!event) throw httpError(404, 'Evento no encontrado');
  if (actor.role !== ROLES.ADMIN && String(event.organizer) !== actor.id) {
    throw httpError(403, 'No podés consultar inscripciones de otro organizador');
  }
  return (await tickets.findByEvent(eventId)).map(ticketDTO);
}

export async function cancel(actor, ticketId) {
  validateId(ticketId);
  const ticket = await tickets.findById(ticketId);
  if (!ticket) throw httpError(404, 'Ticket no encontrado');
  if (actor.role !== ROLES.ADMIN && String(ticket.user) !== actor.id) throw httpError(403, 'El ticket pertenece a otro usuario');
  const cancelled = await tickets.cancelTicket(ticketId);
  if (!cancelled) throw httpError(409, 'El ticket ya fue cancelado');
  return ticketDTO(cancelled);
}
