import { Router } from 'express';
import passport from 'passport';
import sessionsController from '../controllers/sessions.controller.js';
import auth from '../middlewares/auth.middleware.js';

const router = Router();

// 'register' y 'login' delegan en las estrategias de Passport (definidas en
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

// '/current' usa el middleware reutilizable de autenticación (JWT desde cookie).
router.get('/current', auth, sessionsController.current);

// El logout no pasa por Passport: solo elimina la cookie.
router.post('/logout', sessionsController.logout);

export default router;
