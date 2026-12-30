import { eventDTO } from './event.dto.js';
import { toPublicUser } from './user.dto.js';

// El DAO devuelve ambas referencias pobladas. Una referencia borrada llega como null.
export function ticketDTO({ _id, user, event, status, quantity, reservationCode, cancelledAt, createdAt, updatedAt }) {
  return {
    id: String(_id), status, quantity, reservationCode, cancelledAt, createdAt, updatedAt,
    user: user ? toPublicUser(user) : null,
    event: event ? eventDTO(event) : null,
  };
}
