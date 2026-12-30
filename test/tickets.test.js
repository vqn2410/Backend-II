import { beforeAll, afterAll, beforeEach, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { SMTPServer } from 'smtp-server';
import app from '../src/app.js';
import config from '../src/config/index.js';
import { startMongo, stopMongo, clearCollections } from './helpers/mongo.js';

const inbox = [];
const smtp = new SMTPServer({
  disabledCommands: ['AUTH', 'STARTTLS'],
  onData(stream, session, done) {
    let message = '';
    stream.on('data', chunk => { message += chunk; });
    stream.on('end', () => {
      inbox.push({ to: session.envelope.rcptTo[0].address, message });
      done();
    });
  },
});

beforeAll(async () => {
  await startMongo();
  await new Promise(resolve => smtp.listen(0, '127.0.0.1', resolve));
  config.mail = {
    host: '127.0.0.1', port: smtp.server.address().port, from: 'eventos@example.org',
  };
});

afterAll(async () => {
  await new Promise(resolve => smtp.close(resolve));
  await stopMongo();
});

async function session(name, role = 'user') {
  const client = request.agent(app);
  const email = name + '@example.org';
  const credentials = { email, password: 'prueba-local' };
  await client.post('/api/sessions/register')
    .send({ first_name: name, last_name: 'Test', ...credentials }).expect(201);
  if (role !== 'user') {
    await mongoose.connection.collection('users').updateOne({ email }, { $set: { role } });
  }
  await client.post('/api/sessions/login').send(credentials).expect(200);
  return client;
}

let organizer, user, eventPath, tickets;
const mine = '/api/tickets/my-tickets';
const cancel = id => '/api/tickets/' + id + '/cancel';
const missing = '123456789012345678901234';

beforeEach(async () => {
  await clearCollections();
  inbox.length = 0;
  organizer = await session('organiza', 'organizer');
  user = await session('ana');
  const { body } = await organizer.post('/api/events').send({
    title: 'Taller', description: 'Node', date: new Date(Date.now() + 86400000),
    location: 'Centro', category: 'tech', status: 'published', capacity: 2,
  }).expect(201);
  eventPath = '/api/events/' + body.payload.id;
  tickets = eventPath + '/tickets';
});

it('confirma por SMTP, filtra relaciones y permite cancelar y reinscribirse', async () => {
  const current = await user.get('/api/sessions/current').expect(200);
  expect(current.body.payload).not.toHaveProperty('password');
  const { body: { payload } } = await user.post(tickets).send({ quantity: 2 }).expect(201);
  expect(payload).toMatchObject({ status: 'confirmed', quantity: 2, cancelledAt: null });
  expect(inbox).toHaveLength(1);
  expect(inbox[0].to).toBe('ana@example.org');
  expect(inbox[0].message.replace(/=\r?\n/g, '')).toContain(payload.reservationCode);
  expect(inbox[0].message).toContain('Cantidad: 2');
  const list = await user.get(mine).expect(200);
  expect(list.body.payload).toEqual([payload]);
  expect(payload.event).toMatchObject({ title: 'Taller', location: 'Centro', date: expect.any(String) });
  expect(payload.user.email).toBe('ana@example.org');
  expect(list.text).not.toMatch(/password|slots|_id/);
  await organizer.put(eventPath).send({ capacity: 1 }).expect(409);
  const result = await user.patch(cancel(payload.id)).expect(200);
  expect(result.body.payload).toMatchObject({ status: 'cancelled', cancelledAt: expect.any(String) });
  await user.patch(cancel(payload.id)).expect(409);
  await user.post(tickets).send({ quantity: 2 }).expect(201);
  expect((await user.get(mine)).body.payload).toHaveLength(2);
});

it('distingue sesión ausente, identificadores inválidos y recursos inexistentes', async () => {
  await request(app).post(tickets).expect(401);
  await request(app).get(mine).expect(401);
  await user.post('/api/events/abc/tickets').expect(400);
  await user.post('/api/events/' + missing + '/tickets').expect(404);
  await user.patch(cancel(missing)).expect(404);
  for (const quantity of [0, -1, 1.5, '2', null, true]) {
    await user.post(tickets).send({ quantity }).expect(400);
  }
});

it.each(['draft', 'cancelled', 'finished'])('rechaza un evento %s', async status => {
  await organizer.patch(eventPath + '/status').send({ status }).expect(200);
  await user.post(tickets).expect(409);
  expect(inbox).toHaveLength(0);
});

it('impide duplicados y verifica cantidad contra el cupo restante', async () => {
  await user.post(tickets).expect(201);
  await user.post(tickets).expect(409);
  const result = await organizer.post(tickets).send({ quantity: 2 }).expect(409);
  expect(result.body.message).toMatch(/cupos/);
  await organizer.post(tickets).expect(201);
});

it('restringe listados y cancelación por rol y propiedad', async () => {
  const other = await session('otro', 'organizer');
  const admin = await session('admin', 'admin');
  const stranger = await session('juan');
  const { body } = await user.post(tickets).expect(201);
  const path = cancel(body.payload.id);
  await user.get(tickets).expect(403);
  await other.get(tickets).expect(403);
  await stranger.patch(path).expect(403);
  expect((await stranger.get(mine)).body.payload).toEqual([]);
  expect((await organizer.get(tickets).expect(200)).text).not.toContain('password');
  await admin.get(tickets).expect(200);
  await admin.patch(path).expect(200);
});

it('admite una sola reserva simultánea para las últimas dos plazas', async () => {
  const results = await Promise.all([user, organizer].map(client =>
    client.post(tickets).send({ quantity: 2 })));
  expect(results.map(r => r.status).sort()).toEqual([201, 409]);
  expect(inbox).toHaveLength(1);
});
