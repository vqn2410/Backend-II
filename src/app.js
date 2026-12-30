import express from 'express';
import cookieParser from 'cookie-parser';
import passport from './config/passport.config.js';
import ticketsRouter from './routes/tickets.router.js';
import healthRouter from './routes/health.router.js';
import eventsRouter from './routes/events.router.js';
import sessionsRouter from './routes/sessions.router.js';
import usersRouter from './routes/users.router.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// Middlewares globales
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Inicializa Passport. Las estrategias ('register' y 'login') se registran en
// src/config/passport.config.js (fuera de app.js). La autenticación de sesión
// se resuelve con el middleware reutilizable `auth` (src/middlewares/).
app.use(passport.initialize());

// Enrutadores principales
app.use('/api/health', healthRouter);
app.use('/api/events', eventsRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/users', usersRouter);

// Middleware global para manejo de errores
app.use(errorHandler);

export default app;
