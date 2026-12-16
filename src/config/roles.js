// Definición central de roles y matriz de permisos.

export const ROLES = Object.freeze({
  USER: 'user',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
});

// Matriz de permisos por acción protegida (el listado y detalle de eventos son públicos).
// Se documenta también en el README.
export const PERMISSIONS = Object.freeze({
  CREATE_EVENTS: [ROLES.ORGANIZER, ROLES.ADMIN],
  MANAGE_OWN_EVENTS: [ROLES.ORGANIZER, ROLES.ADMIN],
  MANAGE_ANY_EVENT: [ROLES.ADMIN],
  VIEW_USERS: [ROLES.ADMIN],
});

export default { ROLES, PERMISSIONS };
