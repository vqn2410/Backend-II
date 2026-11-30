# Plataforma de Eventos e Inscripciones - Backend II

> **Institución:** Coderhouse
> **Estudiante:** Vergara Nicolas
> **Curso:** Programación Backend II: Diseño y Arquitectura Backend
> **Comisión:** Comisión #94925

---

## 📌 Temática del Proyecto
Sistema backend para una **Plataforma de Eventos e Inscripciones**. Permite a organizadores publicar conferencias, talleres y festivales, y a los usuarios registrarse, reservar entradas y gestionar su asistencia.

Esta entrega corresponde a la **Pre-entrega 5: Roles y autorización**, que agrega un sistema de **autorización por roles** sobre la autenticación centralizada de la Pre-entrega 4. Ya no alcanza con iniciar sesión: cada acción protegida valida los permisos reales del rol del usuario (`user`, `organizer`, `admin`).

---

## 🚀 Tecnologías
- **Node.js** (v20+)
- **Express.js** (Framework HTTP)
- **Mongoose** (Modelado de datos para MongoDB)
- **bcrypt** (Hash seguro de contraseñas)
- **Passport.js** (Centralización del registro y login en estrategias)
- **jsonwebtoken** (Firma y verificación de JWT)
- **cookie-parser** (Lectura y escritura de cookies)
- **Dotenv** (Gestión de variables de entorno)
- **Módulos ECMAScript (ESM)** (`import` / `export`)
- **Jest** (framework de tests)
- **Supertest** (cliente HTTP para tests de endpoints)
- **mongodb-memory-server** (MongoDB en memoria para tests)

---

## 📁 Estructura del Proyecto

```text
backend-ii-actividad/
├── src/
│   ├── app.js                 # Configuración de Express, middlewares y enrutadores
│   ├── server.js              # Inicialización y arranque del servidor HTTP
│   ├── config/
│   │   ├── index.js           # Variables de entorno y configuraciones centrales
│   │   ├── database.js        # Conexión a MongoDB con Mongoose
│   │   ├── passport.config.js # Estrategias de Passport: 'register' y 'login'
│   │   └── roles.js           # Roles y matriz de permisos (Pre-entrega 5)
│   ├── routes/
│   │   ├── health.router.js
│   │   ├── events.router.js   # Rutas de eventos protegidas por rol
│   │   ├── sessions.router.js
│   │   └── users.router.js    # Ruta administrativa (solo admin)
│   ├── controllers/
│   │   ├── health.controller.js
│   │   ├── events.controller.js
│   │   ├── sessions.controller.js
│   │   └── users.controller.js
│   ├── services/
│   │   ├── events.service.js  # Lógica de negocio + regla de propiedad
│   │   └── users.service.js
│   ├── repositories/
│   │   ├── events.repository.js
│   │   └── users.repository.js
│   ├── dao/
│   │   ├── events.dao.js
│   │   └── users.dao.js
│   ├── models/
│   │   ├── User.js
│   │   └── Event.js
│   ├── middlewares/
│   │   ├── auth.middleware.js      # JWT desde cookie → 401 si no hay sesión
│   │   ├── authorize.middleware.js # Roles permitidos → 403 si no coincide
│   │   └── errorHandler.js
│   └── utils/
│       ├── index.js
│       ├── hash.js
│       └── jwt.js
├── test/
│   ├── helpers/mongo.js
│   ├── setupEnv.cjs
│   ├── sessions.register.test.js
│   ├── sessions.auth.test.js
│   ├── authorization.test.js   # Roles, 401/403 y propiedad de recursos
│   └── errorHandler.test.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Configuración de Variables de Entorno

Copia `.env.example` a `.env`:

```bash
cp .env.example .env
```

| Variable | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `PORT` | Puerto del servidor | `8080` |
| `NODE_ENV` | Entorno (`development`, `production`) | `development` |
| `MONGO_URL` | URI de MongoDB | `mongodb://localhost:27017/eventos_db` |
| `JWT_SECRET` | Clave para firmar/verificar JWT (**obligatoria**) | — |
| `JWT_EXPIRES_IN` | Vida del token | `1h` |

---

## 🛠️ Instalación y Ejecución

```bash
git clone <URL_DEL_REPOSITORIO>
cd backend-ii-actividad
npm install
```

- **Desarrollo:** `npm run dev`
- **Producción:** `npm start`
- **Tests:** `npm test`

---

## 🔐 Roles y Matriz de Permisos

El modelo `User` tiene un campo `role` con los valores `user`, `organizer` y `admin` (por defecto `user`). El **registro público nunca permite** asignar `organizer` ni `admin` desde el body: el `role` siempre nace como `user`.

La definición canónica de roles y permisos vive en `src/config/roles.js`.

| Acción | user | organizer | admin |
| :--- | :---: | :---: | :---: |
| Consultar eventos publicados | ✅ | ✅ | ✅ |
| Crear eventos | ❌ | ✅ | ✅ |
| Modificar/cancelar eventos **propios** | ❌ | ✅ | ✅ |
| Modificar/cancelar **cualquier** evento | ❌ | ❌ | ✅ |
| Ver todos los usuarios | ❌ | ❌ | ✅ |

---

## 🧱 Middlewares de Autenticación y Autorización

Ambos middlewares son **reutilizables** y están **separados del código de rutas**.

### `auth` (`src/middlewares/auth.middleware.js`)
- Lee el JWT desde la cookie httpOnly `currentUser`.
- Lo verifica y puebla `req.user = { id, email, role }`.
- Responde **401** si no hay cookie o el token es inválido/expirado.

### `authorize(...roles)` (`src/middlewares/authorize.middleware.js`)
- Recibe los roles permitidos como parámetro (p. ej. `authorize('organizer', 'admin')`).
- Compara `req.user.role` contra la lista.
- Responde **403** si hay sesión pero el rol no coincide.
- Debe ejecutarse **después** de `auth`.

---

## ⚖️ Diferencia entre 401 y 403

| Código | Significado | Cuándo ocurre | Mensaje |
| :--- | :--- | :--- | :--- |
| **401 Unauthorized** | No autenticado | Sin cookie / token inválido o expirado | `"No autenticado"` |
| **403 Forbidden** | Autenticado pero sin permisos | El rol no tiene acceso a la acción | `"No tenés permisos para realizar esta acción"` |

> Los permisos se validan en el **middleware** (no en el frontend ni solo en la lógica de negocio), y nunca se usa `500` como respuesta genérica para estos casos.

---

## 🛣️ Rutas Disponibles

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Estado del servidor |
| `GET` | `/api/events` | Autenticado | Listar eventos publicados |
| `POST` | `/api/events` | `organizer`, `admin` | Crear un evento |
| `PUT` | `/api/events/:id` | `organizer` (propio), `admin` | Modificar un evento |
| `DELETE` | `/api/events/:id` | `organizer` (propio), `admin` | Cancelar/eliminar un evento |
| `POST` | `/api/sessions/register` | Público | Registrar un usuario (`role` siempre `user`) |
| `POST` | `/api/sessions/login` | Público | Iniciar sesión y emitir JWT en cookie httpOnly |
| `GET` | `/api/sessions/current` | Autenticado | Usuario autenticado (`{ id, email, role }`) |
| `POST` | `/api/sessions/logout` | Público | Cerrar sesión (borra la cookie) |
| `GET` | `/api/users` | `admin` | Ver todos los usuarios |

---

## 📅 Eventos

### Consultar eventos (autenticado)
- **GET `/api/events`** → `200 OK` con la lista de eventos.

### Crear evento (`organizer` o `admin`)
- **POST `/api/events`**
  - **Body:**
    ```json
    {
      "title": "Congreso Tech 2026",
      "description": "Evento de tecnología",
      "date": "2030-12-31",
      "location": "Online",
      "capacity": 100,
      "price": 0
    }
    ```
  - **`201 Created`:**
    ```json
    {
      "status": "success",
      "payload": {
        "id": "6690...",
        "title": "Congreso Tech 2026",
        "organizer": "665f2a..."
      }
    }
    ```
  - **`403 Forbidden`** (rol `user`):
    ```json
    { "status": "error", "message": "No tenés permisos para realizar esta acción" }
    ```
  - **`401 Unauthorized`** (sin cookie):
    ```json
    { "status": "error", "message": "No autenticado" }
    ```

### Modificar / cancelar evento (propiedad de recursos)
- **PUT `/api/events/:id`** y **DELETE `/api/events/:id`**
  - Un `organizer` solo puede gestionar **sus propios** eventos; un `admin` puede gestionar **cualquiera**.
  - La validación de propiedad vive en el **service** (`EventsService`), después de la autorización por rol del middleware.
  - Intentos de modificar un evento ajeno por un `organizer` → **403**.

---

## 👥 Usuarios (ruta administrativa)

- **GET `/api/users`** → solo `admin`.
  - **`200 OK`:**
    ```json
    {
      "status": "success",
      "payload": [
        { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com", "role": "user" }
      ]
    }
    ```
  - **`403 Forbidden`** para `user` u `organizer`.

---

## 🔑 Autenticación (sesiones)

### Registro
- **POST `/api/sessions/register`** — registra un usuario con validación, normalización de email y hash de bcrypt.
  - `first_name`, `last_name`, `email`, `password` son obligatorios; `password` mínimo 8 caracteres; email con formato válido.
  - El `role` **no puede manipularse desde el body**: siempre queda `user`.
  - `201` con `{ id, first_name, last_name, email, role }`; `400` si faltan campos; `409` si el email ya existe.

### Login
- **POST `/api/sessions/login`** — valida credenciales y emite JWT en cookie httpOnly `currentUser`.
  - `200` con `{ "message": "Login correcto" }`; `401` "Credenciales inválidas"; `400` si faltan campos o el email es inválido.

### Sesión actual (autenticado)
- **GET `/api/sessions/current`** — usa el middleware `auth` (JWT desde cookie).
  - `200` con `{ id, email, role }`; `401` "No autenticado" sin cookie o token inválido/expirado.

### Logout
- **POST `/api/sessions/logout`** — borra la cookie y responde `200`.

---

## 🧪 Cómo probar la autorización (con `curl`)

> Requisito: servidor levantado con `npm run dev` y MongoDB corriendo.

**1. Login como usuario regular y crear evento (espera `403`)**
```bash
curl -X POST http://localhost:8080/api/sessions/login \
  -H "Content-Type: application/json" -c cookies.txt \
  -d '{ "email": "ana@mail.com", "password": "Secreta123" }'

curl -X POST http://localhost:8080/api/events \
  -b cookies.txt -H "Content-Type: application/json" \
  -d '{ "title": "Congreso Tech 2026", "description": "Evento", "date": "2030-12-31", "location": "Online", "capacity": 100 }'
```

**2. Ruta privada sin cookie (espera `401`)**
```bash
curl -X GET http://localhost:8080/api/events
```

**3. Ruta administrativa con rol `user` u `organizer` (espera `403`)**
```bash
curl -X GET http://localhost:8080/api/users -b cookies.txt
```

---

## 🧪 Tests automatizados

```bash
npm test
```

### Cobertura

- **`sessions.register.test.js`** — registro (validación, normalización, rol fijo `user`, 409, 400, hash).
- **`sessions.auth.test.js`** — login, `/current` y logout (cookie httpOnly, 401 sin token/inválido/expirado).
- **`authorization.test.js`** (Pre-entrega 5):
  - `POST /api/events` con rol `user` → **403**.
  - `POST /api/events` con rol `organizer` → **201** (con `organizer` en el payload).
  - Ruta administrativa (`GET /api/users`) con `organizer` → **403** y con `admin` → **200**.
  - Ruta privada sin cookie → **401**.
  - Propiedad de recursos: `organizer` no puede modificar un evento ajeno (**403**), sí el propio (**200**), y `admin` puede modificar cualquiera (**200**).
- **`errorHandler.test.js`** — mapeo de `E11000` a `409` y preservación de `statusCode`.

---

## 📋 Modelos Base

- **`User` (`src/models/User.js`):** `first_name`, `last_name`, `email` (único), `password` (`select: false`), `role` (`user`/`organizer`/`admin`, default `user`), timestamps. `toJSON` expone `id` y omite `password`.
- **`Event` (`src/models/Event.js`):** `title`, `description`, `date`, `location`, `capacity`, `price`, `status`, **`organizer`** (referencia al `User` creador), timestamps. `toJSON` expone `id` y `organizer` como string.

---

## ✅ Implementación de roles y autorización (Pre-entrega 5)

- **Roles** — el modelo `User` ya define `role` con `enum: ['user', 'organizer', 'admin']` y default `user`; el registro ignora cualquier `role` del body.
- **Matriz de permisos** — centralizada en `src/config/roles.js` (`ROLES` y `PERMISSIONS`).
- **`auth` middleware** — reutilizable, lee JWT de la cookie, puebla `req.user`, responde `401`.
- **`authorize` middleware** — recibe roles permitidos, responde `403` si no coincide.
- **Rutas protegidas** — `GET /api/sessions/current` (autenticado), `POST /api/events` (`organizer`/`admin`), `PUT`/`DELETE /api/events/:id` (propiedad + `organizer`/`admin`), `GET /api/users` (`admin`).
- **Propiedad de recursos** — la regla "organizer solo sus propios eventos; admin cualquiera" vive en `EventsService`.
- **Errores** — `401` sin sesión, `403` sin permisos; nunca `500` genérico para estos casos.

### Siguientes pasos sugeridos

- Emitir JWT con expiración más corta para `access token` + `refresh token`.
- Promover usuarios de la lista de espera cuando se libera un cupo.
- Integrar estrategias OAuth (Google, GitHub) usando la base preparada en `passport.config.js`.
- Rate limiting y protección contra fuerza bruta en el login.
