import { Router } from 'express';
import eventsController from '../controllers/events.controller.js';
import auth from '../middlewares/auth.middleware.js';
import authorize from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router();

// Consultar eventos publicados: cualquier rol autenticado.
router.get('/', auth, eventsController.getEvents);

// Crear eventos: solo organizer y admin.
router.post(
  '/',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.createEvent
);

// Modificar/cancelar eventos: organizer (solo propios) y admin (cualquiera).
// La validación de propiedad vive en el service (no en el middleware).
router.put(
  '/:id',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.updateEvent
);
router.delete(
  '/:id',
  auth,
  authorize(ROLES.ORGANIZER, ROLES.ADMIN),
  eventsController.deleteEvent
);

export default router;
