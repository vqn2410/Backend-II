import passport from 'passport';

import config from './index.js';
import usersRepository from '../repositories/users.repository.js';
import { hashPassword, comparePassword } from '../utils/hash.js';
import { verifyToken } from '../utils/jwt.js';
import { httpError, toPublicUser } from '../utils/index.js';

const { Strategy } = passport;

// Políticas de validación compartidas (mismas que en entregas anteriores).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;

/**
 * Estrategia base reutilizable.
 * Ejecuta un `verify(req)` async que devuelve el usuario o lanza un `httpError`,
 * y traduce el resultado a `success` / `error` de Passport. Esta abstracción
 * permite agregar nuevas estrategias (Google, GitHub, etc.) sin tocar app.js:
 * solo se registran acá con `passport.use(...)`.
 */
class CallbackStrategy extends Strategy {
  constructor(name, verify) {
    super();
    this.name = name;
    this._verify = verify;
  }

  async authenticate(req) {
    try {
      const user = await this._verify(req);
      this.success(user);
    } catch (error) {
      this.error(error);
    }
  }
}

// ---------------------------------------------------------------------------
// Estrategia 'register'
// Valida, normaliza, verifica unicidad, hashea y persiste un nuevo usuario.
// El `role` nunca se toma del body: siempre se asigna el valor por defecto.
// ---------------------------------------------------------------------------
passport.use(
  'register',
  new CallbackStrategy('register', async (req) => {
    const { first_name, last_name, email, password } = req.body ?? {};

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
  })
);

// ---------------------------------------------------------------------------
// Estrategia 'login'
// Valida credenciales (presencia, formato, coincidencia de hash) y devuelve
// los datos mínimos del usuario. El JWT y la cookie los genera el controller.
// Credenciales inválidas → mensaje genérico, sin distinguir email de password.
// ---------------------------------------------------------------------------
passport.use(
  'login',
  new CallbackStrategy('login', async (req) => {
    const { email, password } = req.body ?? {};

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

    return {
      id: String(user._id),
      email: user.email,
      role: user.role,
    };
  })
);

// ---------------------------------------------------------------------------
// Estrategia 'current'
// Lee el JWT desde la cookie httpOnly `currentUser`, lo verifica y expone
// { id, email, role } en req.user. Sin token válido → 401 "No autenticado".
// ---------------------------------------------------------------------------
passport.use(
  'current',
  new CallbackStrategy('current', (req) => {
    const token = req.cookies?.[config.cookieName];
    if (!token) {
      throw httpError(401, 'No autenticado');
    }

    try {
      const payload = verifyToken(token);
      return {
        id: payload.id,
        email: payload.email,
        role: payload.role,
      };
    } catch {
      throw httpError(401, 'No autenticado');
    }
  })
);

// ---------------------------------------------------------------------------
// Preparado para futuras estrategias de providers externos (Google, GitHub…).
// Basta con registrar una nueva estrategia aquí, p. ej.:
//   passport.use('google', new GoogleStrategy({ ... }, async (accessToken,
//     refreshToken, profile, done) => { ... }));
// app.js no necesita cambios.
// ---------------------------------------------------------------------------

export default passport;
