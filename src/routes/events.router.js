import { Router } from 'express';
import eventsController from '../controllers/events.controller.js';
import auth from '../middlewares/auth.middleware.js';
import authorize from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

import * as tickets from '../controllers/tickets.controller.js';

const router = Router();

router.post('/:eid/tickets', auth, tickets.enroll);
router.get('/:eid/tickets', auth, authorize(ROLES.ORGANIZER, ROLES.ADMIN), tickets.byEvent);

// Listado paginado con filtros y detalle de evento: acceso público.
router.get('/', eventsController.getEvents);
router.get('/:id', eventsController.getEventById);

// Crear eventos: solo organizer y admin.
router.post(
  '/',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.createEvent
);

// Modificar datos o cambiar estado (incluye cancelar): dueño del evento o admin.
// La validación de propiedad y reglas de negocio viven en EventsService.
router.put(
  '/:id',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.updateEvent
);
router.patch(
  '/:id/status',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.updateEventStatus
);

export default router;
