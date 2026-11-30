import { Router } from 'express';
import usersController from '../controllers/users.controller.js';
import auth from '../middlewares/auth.middleware.js';
import authorize from '../middlewares/authorize.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router();

// Ruta administrativa: solo un admin puede listar todos los usuarios.
router.get('/', auth, authorize(ROLES.ADMIN), usersController.getUsers);

export default router;
