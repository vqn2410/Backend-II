import usersService from '../services/users.service.js';

export class UsersController {
  async getUsers(req, res, next) {
    try {
      const users = await usersService.getAllUsers();
      return res.status(200).json({
        status: 'success',
        payload: users,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const usersController = new UsersController();
export default usersController;
