import {
  beforeAll,
  afterAll,
  afterEach,
  describe,
  it,
  expect,
} from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';

import app from '../src/app.js';
import config from '../src/config/index.js';
import { signToken } from '../src/utils/jwt.js';
import { startMongo, stopMongo, clearCollections } from './helpers/mongo.js';

const COOKIE_NAME = config.cookieName; // 'currentUser'

const uid = () => new mongoose.Types.ObjectId().toString();

const tokenFor = (id, role) =>
  signToken({ id, email: `${role}@mail.com`, role });

const cookieFor = (id, role) => `${COOKIE_NAME}=${tokenFor(id, role)}`;

const validEvent = {
  title: 'Congreso Tech 2030',
  description: 'Evento de tecnología y arquitectura backend',
  category: 'conference',
  date: '2030-12-31',
  location: 'Online',
  capacity: 100,
};

beforeAll(startMongo);
afterAll(stopMongo);
afterEach(clearCollections);

describe('Autorización por roles', () => {
  describe('POST /api/events', () => {
    it('devuelve 403 para un usuario con rol user', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(uid(), 'user'))
        .send(validEvent);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        status: 'error',
        message: 'No tenés permisos para realizar esta acción',
      });
    });

    it('devuelve 201 para un organizer', async () => {
      const organizerId = uid();

      const res = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(organizerId, 'organizer'))
        .send(validEvent);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.payload.id).toBeDefined();
      expect(res.body.payload.title).toBe(validEvent.title);
      expect(res.body.payload.organizer).toBe(organizerId);
    });

    it('devuelve 401 sin cookie (no autenticado)', async () => {
      const res = await request(app).post('/api/events').send(validEvent);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        status: 'error',
        message: 'No autenticado',
      });
    });
  });

  describe('GET /api/users (ruta administrativa)', () => {
    it('devuelve 403 para un organizer', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Cookie', cookieFor(uid(), 'organizer'));

      expect(res.status).toBe(403);
    });

    it('devuelve 200 para un admin', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Cookie', cookieFor(uid(), 'admin'));

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('success');
      expect(Array.isArray(res.body.payload)).toBe(true);
    });
  });

  describe('GET /api/events (acceso público)', () => {
    it('devuelve 200 sin cookie con estructura paginada', async () => {
      const res = await request(app).get('/api/events');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: 'success',
        data: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      });
    });

    it('devuelve 401 en rutas protegidas de modificación sin cookie', async () => {
      const id = uid();
      const putRes = await request(app)
        .put(`/api/events/${id}`)
        .send({ title: 'Intento sin sesión' });
      const patchRes = await request(app)
        .patch(`/api/events/${id}/status`)
        .send({ status: 'cancelled' });

      expect(putRes.status).toBe(401);
      expect(patchRes.status).toBe(401);
    });
  });

  describe('Propiedad de recursos', () => {
    it('organizer no puede modificar un evento ajeno', async () => {
      const organizerA = uid();
      const createRes = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(organizerA, 'organizer'))
        .send(validEvent);
      const eventId = createRes.body.payload.id;

      const organizerB = uid();
      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', cookieFor(organizerB, 'organizer'))
        .send({ title: 'Título robado' });

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        status: 'error',
        message: 'No tenés permisos para realizar esta acción',
      });
    });

    it('organizer puede modificar su propio evento', async () => {
      const organizerA = uid();
      const createRes = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(organizerA, 'organizer'))
        .send(validEvent);
      const eventId = createRes.body.payload.id;

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', cookieFor(organizerA, 'organizer'))
        .send({ title: 'Nuevo título' });

      expect(res.status).toBe(200);
      expect(res.body.payload.title).toBe('Nuevo título');
    });

    it('admin puede modificar cualquier evento', async () => {
      const organizerA = uid();
      const createRes = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(organizerA, 'organizer'))
        .send(validEvent);
      const eventId = createRes.body.payload.id;

      const res = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', cookieFor(uid(), 'admin'))
        .send({ title: 'Cambiado por admin' });

      expect(res.status).toBe(200);
      expect(res.body.payload.title).toBe('Cambiado por admin');
    });
  });
});
