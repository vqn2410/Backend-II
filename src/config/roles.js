// Definición central de roles y matriz de permisos (Pre-entrega 5).

export const ROLES = Object.freeze({
  USER: 'user',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
});

// Matriz de permisos: qué roles pueden realizar cada acción.
// Se documenta también en el README.
export const PERMISSIONS = Object.freeze({
  VIEW_EVENTS: [ROLES.USER, ROLES.ORGANIZER, ROLES.ADMIN],
  CREATE_EVENTS: [ROLES.ORGANIZER, ROLES.ADMIN],
  MANAGE_OWN_EVENTS: [ROLES.ORGANIZER, ROLES.ADMIN],
  MANAGE_ANY_EVENT: [ROLES.ADMIN],
  VIEW_USERS: [ROLES.ADMIN],
});

export default { ROLES, PERMISSIONS };
