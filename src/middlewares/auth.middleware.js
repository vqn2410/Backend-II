import config from '../config/index.js';
import { verifyToken } from '../utils/jwt.js';
import { httpError } from '../utils/index.js';

/**
 * Middleware de autenticación.
 * Lee el JWT desde la cookie httpOnly `currentUser`, lo verifica y puebla
 * `req.user` con { id, email, role }. Si no hay token o es inválido/expirado,
 * responde 401 "No autenticado".
 */
export const auth = (req, res, next) => {
  const token = req.cookies?.[config.cookieName];

  if (!token) {
    return next(httpError(401, 'No autenticado'));
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch {
    return next(httpError(401, 'No autenticado'));
  }
};

export default auth;
