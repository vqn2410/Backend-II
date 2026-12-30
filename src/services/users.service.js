import usersRepository from '../repositories/users.repository.js';
import { toPublicUser } from '../dto/user.dto.js';

export class UsersService {
  /**
   * Obtiene todos los usuarios (solo para administradores).
   * Devuelve cada usuario sin contraseña ni `_id`.
   * @returns {Promise<Array>} Lista de usuarios públicos.
   */
  async getAllUsers() {
    const users = await usersRepository.getAll();
    return users.map(toPublicUser);
  }
}

export const usersService = new UsersService();
export default usersService;
