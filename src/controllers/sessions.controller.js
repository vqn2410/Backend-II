import config from '../config/index.js';
import { signToken } from '../utils/jwt.js';

export class SessionsController {
  // La estrategia 'register' ya validó y creó el usuario; queda en req.user.
  async register(req, res, next) {
    try {
      return res.status(201).json({
        status: 'success',
        payload: req.user,
      });
    } catch (error) {
      next(error);
    }
  }

  // La estrategia 'login' validó las credenciales. Aquí (no en la estrategia)
  // se genera el JWT y se setea la cookie httpOnly `currentUser`.
  async login(req, res, next) {
    try {
      const token = signToken({
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
      });

      res.cookie(config.cookieName, token, {
        httpOnly: true,
        secure: config.nodeEnv === 'production',
        sameSite: 'lax',
        maxAge: config.cookieMaxAge,
      });

      return res.status(200).json({
        status: 'success',
        message: 'Login correcto',
      });
    } catch (error) {
      next(error);
    }
  }

  // La estrategia 'current' dejó { id, email, role } en req.user.
  async current(req, res, next) {
    try {
      return res.status(200).json({
        status: 'success',
        payload: req.user,
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      res.clearCookie(config.cookieName);

      return res.status(200).json({
        status: 'success',
        message: 'Sesión cerrada',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const sessionsController = new SessionsController();
export default sessionsController;
