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
import EventModel from '../src/models/Event.js';
import { signToken } from '../src/utils/jwt.js';
import { startMongo, stopMongo, clearCollections } from './helpers/mongo.js';

const COOKIE_NAME = config.cookieName;

const uid = () => new mongoose.Types.ObjectId().toString();
const cookieFor = (id, role) =>
  `${COOKIE_NAME}=${signToken({ id, email: `${role}@mail.com`, role })}`;

const buildEventPayload = (overrides = {}) => ({
  title: 'Taller de Node.js Avanzado',
  description: 'Arquitectura en capas, testing y reglas de negocio',
  category: 'workshop',
  date: '2030-06-15T18:00:00.000Z',
  location: 'Buenos Aires',
  capacity: 50,
  price: 1500,
  ...overrides,
});

beforeAll(startMongo);
afterAll(stopMongo);
afterEach(clearCollections);

describe('Entidad Events y lógica de negocio (Pre-entrega 6)', () => {
  describe('POST /api/events (creación y validaciones)', () => {
    it('rechaza con 403 cuando el rol es user', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(uid(), 'user'))
        .send(buildEventPayload());

      expect(res.status).toBe(403);
    });

    it('asigna organizer desde req.user ignorando cualquier organizer del body y guarda ObjectId', async () => {
      const realOrganizerId = uid();
      const spoofedOrganizerId = uid();

      const res = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(realOrganizerId, 'organizer'))
        .send(
          buildEventPayload({
            organizer: spoofedOrganizerId,
          })
        );

      expect(res.status).toBe(201);
      expect(res.body.payload.organizer).toBe(realOrganizerId);
      expect(res.body.payload.status).toBe('draft');

      // Verifica en MongoDB que organizer sea un ObjectId real (no un objeto embebido).
      const rawDoc = await EventModel.collection.findOne({
        _id: new mongoose.Types.ObjectId(res.body.payload.id),
      });
      expect(rawDoc.organizer).toBeInstanceOf(mongoose.Types.ObjectId);
      expect(rawDoc.organizer.toString()).toBe(realOrganizerId);
    });

    it('rechaza crear un evento con fecha pasada (400)', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(uid(), 'organizer'))
        .send(buildEventPayload({ date: '2020-01-01T10:00:00.000Z' }));

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
    });

    it('rechaza crear un evento con capacity <= 0 o price < 0 (400)', async () => {
      const orgCookie = cookieFor(uid(), 'organizer');

      const zeroCap = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ capacity: 0 }));

      const negCap = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ capacity: -10 }));

      const negPrice = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ price: -1 }));

      expect(zeroCap.status).toBe(400);
      expect(negCap.status).toBe(400);
      expect(negPrice.status).toBe(400);
    });

    it('rechaza campos obligatorios faltantes o estado inicial inválido (400)', async () => {
      const orgCookie = cookieFor(uid(), 'organizer');

      const noCategory = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ category: '   ' }));

      const cancelledOnCreate = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ status: 'cancelled' }));

      expect(noCategory.status).toBe(400);
      expect(cancelledOnCreate.status).toBe(400);
    });
  });

  describe('GET /api/events/:id (consulta pública)', () => {
    it('devuelve 200 con el evento sin requerir autenticación', async () => {
      const organizerId = uid();
      const created = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(organizerId, 'organizer'))
        .send(buildEventPayload());

      const res = await request(app).get(
        `/api/events/${created.body.payload.id}`
      );

      expect(res.status).toBe(200);
      expect(res.body.payload).toMatchObject({
        id: created.body.payload.id,
        title: 'Taller de Node.js Avanzado',
        category: 'workshop',
        organizer: organizerId,
      });
    });

    it('devuelve 404 al consultar un evento inexistente o id inválido', async () => {
      const missingId = uid();
      const notFoundRes = await request(app).get(`/api/events/${missingId}`);
      const malformedRes = await request(app).get('/api/events/no-existe');

      expect(notFoundRes.status).toBe(404);
      expect(malformedRes.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id y PATCH /api/events/:id/status (permisos y ciclo de vida)', () => {
    it('organizer modifica su propio evento con éxito y no puede sobreescribir organizer', async () => {
      const organizerId = uid();
      const orgCookie = cookieFor(organizerId, 'organizer');

      const created = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload());
      const eventId = created.body.payload.id;

      const updated = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', orgCookie)
        .send({
          title: 'Taller Actualizado',
          capacity: 80,
          organizer: uid(),
        });

      expect(updated.status).toBe(200);
      expect(updated.body.payload.title).toBe('Taller Actualizado');
      expect(updated.body.payload.capacity).toBe(80);
      expect(updated.body.payload.organizer).toBe(organizerId);
    });

    it('organizer recibe 403 al intentar modificar o cambiar estado de un evento ajeno', async () => {
      const ownerId = uid();
      const otherOrganizerId = uid();

      const created = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(ownerId, 'organizer'))
        .send(buildEventPayload());
      const eventId = created.body.payload.id;

      const putRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', cookieFor(otherOrganizerId, 'organizer'))
        .send({ title: 'Intento ajeno' });

      const patchRes = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', cookieFor(otherOrganizerId, 'organizer'))
        .send({ status: 'cancelled' });

      expect(putRes.status).toBe(403);
      expect(patchRes.status).toBe(403);
    });

    it('admin puede modificar y cambiar el estado de un evento de otro organizador', async () => {
      const ownerId = uid();
      const adminCookie = cookieFor(uid(), 'admin');

      const created = await request(app)
        .post('/api/events')
        .set('Cookie', cookieFor(ownerId, 'organizer'))
        .send(buildEventPayload());
      const eventId = created.body.payload.id;

      const putRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', adminCookie)
        .send({ location: 'Córdoba' });

      const patchRes = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', adminCookie)
        .send({ status: 'published' });

      expect(putRes.status).toBe(200);
      expect(putRes.body.payload.location).toBe('Córdoba');
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.payload.status).toBe('published');
    });

    it('cancela lógicamente el evento (status = cancelled) sin eliminarlo y bloquea cambios posteriores', async () => {
      const organizerId = uid();
      const orgCookie = cookieFor(organizerId, 'organizer');

      const created = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ status: 'published' }));
      const eventId = created.body.payload.id;

      const cancelRes = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', orgCookie)
        .send({ status: 'cancelled' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.payload.status).toBe('cancelled');

      // Sigue persistido en la base de datos.
      const detailRes = await request(app).get(`/api/events/${eventId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.payload.status).toBe('cancelled');

      // Cambiar estado o editar un evento cancelado devuelve error (400).
      const republishRes = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', orgCookie)
        .send({ status: 'published' });

      const editCancelledRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', orgCookie)
        .send({ title: 'No debería editarse' });

      expect(republishRes.status).toBe(400);
      expect(editCancelledRes.status).toBe(400);
    });

    it('no permite publicar un evento ya finalizado (400)', async () => {
      const organizerId = uid();
      const orgCookie = cookieFor(organizerId, 'organizer');

      const created = await request(app)
        .post('/api/events')
        .set('Cookie', orgCookie)
        .send(buildEventPayload({ status: 'published' }));
      const eventId = created.body.payload.id;

      const finishRes = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', orgCookie)
        .send({ status: 'finished' });
      expect(finishRes.status).toBe(200);

      const publishAfterFinish = await request(app)
        .patch(`/api/events/${eventId}/status`)
        .set('Cookie', orgCookie)
        .send({ status: 'published' });

      const putPublishAfterFinish = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Cookie', orgCookie)
        .send({ status: 'published' });

      expect(publishAfterFinish.status).toBe(400);
      expect(putPublishAfterFinish.status).toBe(400);
    });
  });

  describe('GET /api/events (filtros, paginación y ordenamiento)', () => {
    it('filtra por ?status=published&category=workshop&page=2&limit=5 y calcula metadatos de paginación', async () => {
      const organizerId = new mongoose.Types.ObjectId();

      // Crea 7 workshops publicados, 2 workshops en draft y 2 conferencias publicadas.
      const docs = [];
      for (let i = 1; i <= 7; i += 1) {
        docs.push({
          title: `Workshop ${i}`,
          description: 'Taller práctico',
          category: 'workshop',
          date: new Date(`2030-07-${String(i).padStart(2, '0')}T10:00:00.000Z`),
          location: i <= 4 ? 'Buenos Aires' : 'Rosario',
          capacity: 30,
          price: i * 100,
          status: 'published',
          organizer: organizerId,
        });
      }
      docs.push(
        {
          title: 'Workshop Draft',
          description: 'Borrador',
          category: 'workshop',
          date: new Date('2030-08-01T10:00:00.000Z'),
          location: 'Buenos Aires',
          capacity: 20,
          price: 0,
          status: 'draft',
          organizer: organizerId,
        },
        {
          title: 'Conferencia Cloud',
          description: 'Charla cloud',
          category: 'conference',
          date: new Date('2030-08-10T10:00:00.000Z'),
          location: 'Online',
          capacity: 200,
          price: 500,
          status: 'published',
          organizer: organizerId,
        }
      );
      await EventModel.insertMany(docs);

      const res = await request(app).get(
        '/api/events?status=published&category=workshop&page=2&limit=5'
      );

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(2);
      expect(res.body.limit).toBe(5);
      expect(res.body.total).toBe(7);
      expect(res.body.totalPages).toBe(2);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((e) => e.title)).toEqual([
        'Workshop 6',
        'Workshop 7',
      ]);
    });

    it('filtra por location, rango de fechas (dateFrom, dateTo) y soporta sort', async () => {
      const organizerId = new mongoose.Types.ObjectId();
      await EventModel.insertMany([
        {
          title: 'Evento Julio Temprano',
          description: 'Desc',
          category: 'meetup',
          date: new Date('2030-07-05T15:00:00.000Z'),
          location: 'Sala Centro, Mendoza',
          capacity: 40,
          price: 300,
          status: 'published',
          organizer: organizerId,
        },
        {
          title: 'Evento Julio Tarde',
          description: 'Desc',
          category: 'meetup',
          date: new Date('2030-07-20T19:00:00.000Z'),
          location: 'Mendoza Norte',
          capacity: 40,
          price: 100,
          status: 'published',
          organizer: organizerId,
        },
        {
          title: 'Evento Septiembre',
          description: 'Desc',
          category: 'meetup',
          date: new Date('2030-09-01T15:00:00.000Z'),
          location: 'Mendoza',
          capacity: 40,
          price: 200,
          status: 'published',
          organizer: organizerId,
        },
      ]);

      const res = await request(app).get(
        '/api/events?location=mendoza&dateFrom=2030-07-01&dateTo=2030-07-20&sort=-date'
      );

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(2);
      expect(res.body.data.map((e) => e.title)).toEqual([
        'Evento Julio Tarde',
        'Evento Julio Temprano',
      ]);
    });

    it('rechaza parámetros de paginación, ordenamiento o filtros inválidos (400)', async () => {
      const badPage = await request(app).get('/api/events?page=0');
      const badSort = await request(app).get('/api/events?sort=password');
      const badStatus = await request(app).get('/api/events?status=hacked');
      const badRange = await request(app).get(
        '/api/events?dateFrom=2030-10-10&dateTo=2030-01-01'
      );

      expect(badPage.status).toBe(400);
      expect(badSort.status).toBe(400);
      expect(badStatus.status).toBe(400);
      expect(badRange.status).toBe(400);
    });
  });
});
