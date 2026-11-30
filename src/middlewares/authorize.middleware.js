import { httpError } from '../utils/index.js';

/**
 * Middleware de autorización por roles.
 * Recibe los roles permitidos y verifica que `req.user.role` esté entre ellos.
 * Debe ejecutarse DESPUÉS del middleware `auth`. Responde 403 si el rol no
 * coincide (hay sesión, pero sin permisos).
 *
 * @param  {...string} allowedRoles - Roles habilitados (p. ej. 'organizer', 'admin').
 * @returns {Function} Middleware de Express.
 */
export const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    const { role } = req.user ?? {};

    if (!role || !allowedRoles.includes(role)) {
      return next(httpError(403, 'No tenés permisos para realizar esta acción'));
    }

    return next();
  };

export default authorize;
