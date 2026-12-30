import passport from 'passport';
import { register, login } from '../services/sessions.service.js';

const { Strategy } = passport;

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

passport.use('register', new CallbackStrategy('register', req => register(req.body)));
passport.use('login', new CallbackStrategy('login', req => login(req.body)));

export default passport;
