/**
 * Convierte un documento de usuario (Mongoose o lean) en un objeto público
 * sin contraseña ni `_id`: expone `id` como string junto a los campos básicos.
 * @param {object} user - Documento de usuario.
 * @returns {object} Payload público con id, first_name, last_name, email y role.
 */
export const toPublicUser = (user) => {
  const { _id, first_name, last_name, email, role } = user;
  return {
    id: String(_id),
    first_name,
    last_name,
    email,
    role,
  };
};

export const sessionDTO = ({ _id, id, email, role }) => ({
  id: String(_id ?? id), email, role,
});
