import { readdirSync, readFileSync } from 'node:fs';
import { it, expect } from '@jest/globals';
import { sessionDTO } from '../src/dto/user.dto.js';
import { ticketDTO } from '../src/dto/ticket.dto.js';

it('mantiene los límites de acceso a datos en los módulos de src', () => {
  const root = new URL('../src/', import.meta.url);
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.js')) continue;
    const source = readFileSync(new URL(file, root), 'utf8');
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match => match[1]);
    for (const path of imports) {
      if (path.includes('/models/')) expect(file).toMatch(/^dao\//);
      if (path.includes('/dao/')) expect(file).toMatch(/^repositories\//);
      if (path.includes('/repositories/')) expect(file).toMatch(/^services\//);
      if (/^(controllers|services|repositories)\//.test(file)) expect(path).not.toBe('mongoose');
    }
  }
});

it('filtra incluso si populate entrega hashes y campos internos', () => {
  const user = { _id: '1', email: 'ana@example.org', role: 'user', password: 'hash', secret: 'privado' };
  const event = { _id: '2', title: 'Taller', organizer: user, secret: 'privado' };
  const dto = ticketDTO({ _id: '3', user, event, slots: [1], secret: 'privado' });
  expect(sessionDTO(user)).toEqual({ id: '1', email: user.email, role: 'user' });
  expect(dto.event.organizer).toBe('1');
  expect(dto.user.email).toBe(user.email);
  expect(JSON.stringify(dto)).not.toMatch(/password|hash|secret|slots|privado/);
});
