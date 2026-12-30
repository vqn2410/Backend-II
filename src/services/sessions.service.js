import usersRepository from '../repositories/users.repository.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { httpError } from '../utils/index.js';

import { sessionDTO, toPublicUser } from '../dto/user.dto.js';
import { signToken } from '../utils/jwt.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

export const issueToken = user => signToken(sessionDTO(user));

export async function register(body) {
  const { first_name, last_name, email, password } = body ?? {};

  const firstName = String(first_name ?? '').trim();
  const lastName = String(last_name ?? '').trim();
  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  const plainPassword = String(password ?? '');

  if (!firstName || !lastName || !normalizedEmail || !plainPassword) {
    throw httpError(400, 'Faltan campos obligatorios');
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw httpError(400, 'El email tiene un formato inválido');
  }

  if (plainPassword.length < PASSWORD_MIN_LENGTH) {
    throw httpError(
      400,
      `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`
    );
  }

  const existingUser = await usersRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw httpError(409, 'El email ya está registrado');
  }

  const hashedPassword = await hashPassword(plainPassword);
  const user = await usersRepository.create({
    first_name: firstName,
    last_name: lastName,
    email: normalizedEmail,
    password: hashedPassword,
  });

  return toPublicUser(user);
}

export async function login(body) {
  const { email, password } = body ?? {};

  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  const plainPassword = String(password ?? '');

  if (!normalizedEmail || !plainPassword) {
    throw httpError(400, 'Email y contraseña son obligatorios');
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw httpError(400, 'El email tiene un formato inválido');
  }

  const user = await usersRepository.findByEmailWithPassword(normalizedEmail);
  if (!user) {
    throw httpError(401, 'Credenciales inválidas');
  }

  const isMatch = await comparePassword(plainPassword, user.password);
  if (!isMatch) {
    throw httpError(401, 'Credenciales inválidas');
  }

  return sessionDTO(user);
}
