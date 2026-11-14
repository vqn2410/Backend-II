import { Router } from 'express';
import passport from 'passport';
import sessionsController from '../controllers/sessions.controller.js';

const router = Router();

// Las rutas delegan la lógica en las estrategias de Passport (definidas en
// src/config/passport.config.js). El contrato externo no cambia.
router.post(
  '/register',
  passport.authenticate('register', { session: false }),
  sessionsController.register
);
router.post(
  '/login',
  passport.authenticate('login', { session: false }),
  sessionsController.login
);
router.get(
  '/current',
  passport.authenticate('current', { session: false }),
  sessionsController.current
);

// El logout no pasa por Passport: solo elimina la cookie.
router.post('/logout', sessionsController.logout);

export default router;
