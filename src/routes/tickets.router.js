import { Router } from 'express';
import auth from '../middlewares/auth.middleware.js';
import * as tickets from '../controllers/tickets.controller.js';

const router = Router();
router.use(auth);
router.get('/my-tickets', tickets.mine);
router.patch('/:tid/cancel', tickets.cancel);

export default router;
