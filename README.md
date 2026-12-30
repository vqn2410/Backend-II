# Plataforma de Eventos e Inscripciones - Backend II

> **Institución:** Coderhouse
> **Estudiante:** Vergara Nicolas
> **Curso:** Programación Backend II: Diseño y Arquitectura Backend
> **Comisión:** Comisión #94925

---

## 📌 Temática del Proyecto
Sistema backend para una **Plataforma de Eventos e Inscripciones**. Permite a organizadores publicar conferencias, talleres y festivales, y a los usuarios registrarse, reservar entradas y gestionar su asistencia.

**Pre-entrega 8 · Arquitectura con DAO, Repository y DTO**

La API confirma reservas de una o más plazas, conserva el historial de cancelaciones y envía un comprobante por correo.

---

## 🚀 Tecnologías
- **Node.js** (v22.13+)
- **Express.js** (Framework HTTP)
- **Mongoose** (MongoDB 6.0+ para índices parciales con $in)
- **bcrypt** (Hash seguro de contraseñas)
- **Passport.js** (Estrategias de registro y login)
- **jsonwebtoken** (Firma y verificación de JWT)
- **cookie-parser** (Lectura y escritura de cookies)
- **Dotenv** (Gestión de variables de entorno)
- **Módulos ECMAScript (ESM)** (`import` / `export`)
- **Jest** + **Supertest** + **mongodb-memory-server** (Testing automatizado de endpoints y reglas de negocio)

---

## Arquitectura en capas

La API conserva las rutas, las cookies y las respuestas de la pre-entrega 7. El flujo de una solicitud es `Router → Controller → Service → Repository → DAO → MongoDB`. El servicio prepara el DTO antes de devolver datos al controlador.

| Directorio en `src/` | Responsabilidad | Ejemplo |
| --- | --- | --- |
| `routes/` y `middlewares/` | Enrutar, verificar el JWT y controlar roles. Centralizar errores. | `auth`, `authorize`, `errorHandler` |
| `controllers/` | Leer parámetros, invocar el servicio y responder por HTTP. | `tickets.controller.js` extrae el usuario, el evento y la cantidad. |
| `services/` | Validar estados, propiedad, disponibilidad y duplicados. Coordinar correos y autenticación. | `enroll` confirma la reserva antes de solicitar el correo. Passport delega registro y login en `sessions.service.js`. |
| `repositories/` | Traducir operaciones del dominio en consultas al DAO. | `findByEmail`, `changeStatus`, `countOccupiedPlaces`, `cancelTicket` |
| `dao/` | Acceder a Mongoose, aplicar proyecciones, ordenar y poblar referencias. Solo los DAO importan modelos. | `tickets.dao.js` selecciona campos públicos del usuario. |
| `models/` | Definir esquemas, referencias e índices. | `User`, `Event` y `Ticket` |
| `dto/` | Elegir explícitamente los campos de salida. | `sessionDTO` entrega id, email y rol. `ticketDTO` aplica los DTO de usuario y evento a las relaciones. |

La contraseña queda excluida de las consultas habituales. Solo el login pide el hash para compararlo. El DTO filtra también los documentos recién creados y las referencias pobladas. Los errores internos devuelven un mensaje genérico.

## Inscripciones

| Método | Ruta | Acceso | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/events/:eid/tickets` | Con sesión | 201, ticket confirmado |
| GET | `/api/tickets/my-tickets` | Con sesión | 200, historial propio con datos del evento |
| GET | `/api/events/:eid/tickets` | Organizador del evento o admin | 200, inscripciones con datos públicos del usuario |
| PATCH | `/api/tickets/:tid/cancel` | Titular o admin | 200, ticket cancelado con fecha |

### Cómo probar una reserva

1. Registrá dos cuentas con `first_name`, `last_name`, `email` y `password` (mínimo 8 caracteres). En tu base local asigná el rol de organizador a una de ellas antes del login. Por ejemplo en mongosh, dentro de la base configurada, ejecutá `db.users.updateOne({email: "organiza@example.org"}, {$set: {role: "organizer"}})` usando el email registrado.
2. Iniciá sesión como organizador y creá un evento futuro con `status: "published"` siguiendo el ejemplo de eventos. Copiá `payload.id`.
3. Iniciá sesión con la segunda cuenta y conservá la cookie `currentUser`. Enviá `POST /api/events/:eid/tickets` con el ID del evento y el JSON `{"quantity": 2}`. La cantidad predeterminada es 1. Debe ser un entero positivo.
4. Consultá `GET /api/tickets/my-tickets`. Cada ticket incluye `id`, `reservationCode`, cantidad, estado, fechas y referencias pobladas. El evento incluye título, fecha y ubicación.
5. Enviá `PATCH /api/tickets/:tid/cancel` con el ID del ticket. Se puede volver a reservar con un código nuevo.

### Estados y cupos

MongoDB guarda referencias ObjectId a usuario y evento. Los tickets `confirmed` y `pending` ocupan tantas plazas como indica `quantity`. La API confirma directamente. El estado pendiente queda disponible para reservas pendientes de confirmación. Un ticket `cancelled` conserva su historial y registra `cancelledAt`.

Solo se admite una reserva activa por usuario y evento publicado con fecha futura. Dos índices únicos parciales protegen la inscripción y las plazas numeradas internamente frente a solicitudes simultáneas. Una cancelación libera ambas restricciones. La capacidad no puede reducirse por debajo del total reservado.

Los errores tienen formato `{"status":"error","message":"..."}`. Se usa 400 para cantidades inválidas, 401 sin sesión, 403 por falta de permisos, 404 para recursos inexistentes, 409 para conflictos de cupo, estado o duplicados y 500 para fallos internos.

### Correo

Nodemailer envía al titular el título, la fecha, la ubicación, la cantidad y el código de reserva. Configurá el servidor SMTP en el archivo local `.env`. El puerto 465 usa TLS directo. Sin host o remitente el envío queda desactivado. Si SMTP falla, la reserva permanece confirmada y el servidor registra una advertencia.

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
| `MAIL_HOST` | Servidor SMTP | — |
| `MAIL_PORT` | Puerto SMTP | 587 |
| `MAIL_USER` | Usuario SMTP | — |
| `MAIL_PASS` | Contraseña de aplicación SMTP | — |
| `MAIL_FROM` | Remitente autorizado | — |

---

## 🛠️ Instalación y Ejecución

```bash
git clone -b pre-entrega-8 https://github.com/vqn2410/Backend-II.git
cd Backend-II
npm ci
cp .env.example .env
```

- **Desarrollo:** `npm run dev`
- **Producción:** `npm start`
- **Tests:** `npm test`

---

## 🔐 Roles y Matriz de Permisos

El modelo `User` define `role` con valores `user`, `organizer` y `admin` (por defecto `user`). El registro público nunca permite elegir rol desde el body.

| Acción | Público (sin sesión) | `user` | `organizer` | `admin` |
| :--- | :---: | :---: | :---: | :---: |
| Listar y consultar detalle de eventos (`GET /api/events`, `GET /api/events/:id`) | ✅ | ✅ | ✅ | ✅ |
| Crear eventos (`POST /api/events`) | ❌ (`401`) | ❌ (`403`) | ✅ | ✅ |
| Modificar o cambiar estado de eventos **propios** (`PUT`, `PATCH`) | ❌ (`401`) | ❌ (`403`) | ✅ | ✅ |
| Modificar o cambiar estado de **cualquier** evento (`PUT`, `PATCH`) | ❌ (`401`) | ❌ (`403`) | ❌ (`403`) | ✅ |
| Ver todos los usuarios (`GET /api/users`) | ❌ (`401`) | ❌ (`403`) | ❌ (`403`) | ✅ |

- **401 Unauthorized (`"No autenticado"`):** sin cookie `currentUser` o con JWT inválido/expirado (`auth.middleware.js`).
- **403 Forbidden (`"No tenés permisos para realizar esta acción"`):** sesión válida, pero el rol no está autorizado (`authorize.middleware.js`) o un `organizer` intenta modificar un evento ajeno (`EventsService`).

---

## 🛣️ Rutas Disponibles

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Estado del servidor |
| `POST` | `/api/events` | `organizer`, `admin` | Crear un evento (`organizer` se toma de `req.user`) |
| `GET` | `/api/events` | Público | Listar eventos con filtros, paginación y ordenamiento |
| `GET` | `/api/events/:id` | Público | Consultar el detalle de un evento por ID |
| `PUT` | `/api/events/:id` | Dueño del evento o `admin` | Actualizar datos de un evento no cancelado |
| `PATCH` | `/api/events/:id/status` | Dueño del evento o `admin` | Cambiar estado del evento (incluye cancelar) |
| `POST` | `/api/sessions/register` | Público | Registrar un usuario (`role` fijo `user`) |
| `POST` | `/api/sessions/login` | Público | Iniciar sesión y emitir JWT en cookie httpOnly |
| `GET` | `/api/sessions/current` | Autenticado | Usuario autenticado (`{ id, email, role }`) |
| `POST` | `/api/sessions/logout` | Público | Cerrar sesión (borra la cookie) |
| `GET` | `/api/users` | `admin` | Listar todos los usuarios |

---

## 📅 Entidad `Event` y Reglas de Negocio

### Modelo `Event` (`src/models/Event.js`)

| Campo | Tipo | Reglas |
| :--- | :--- | :--- |
| `title` | `String` | Obligatorio (`trim`) |
| `description` | `String` | Obligatorio (`trim`) |
| `category` | `String` | Obligatorio (`trim`, ej. `workshop`, `conference`, `meetup`) |
| `date` | `Date` | Obligatorio; debe ser futura |
| `location` | `String` | Obligatorio (`trim`) |
| `capacity` | `Number` | Obligatorio, entero `> 0` (`min: 1`) |
| `price` | `Number` | `>= 0` (por defecto `0`) |
| `status` | `String` | Enum: `draft`, `published`, `cancelled`, `finished` (por defecto `draft`) |
| `organizer` | `ObjectId` (`ref: 'User'`) | Referencia al usuario creador (no objeto embebido) |

### Reglas de negocio principales (en `src/services/events.service.js`)

1. **Asignación automática de `organizer`:** al crear un evento, `organizer` se toma exclusivamente de `req.user.id`; cualquier valor enviado en `req.body.organizer` es ignorado (tanto en `POST` como en `PUT`).
2. **Propiedad del recurso:** un `organizer` solo puede editar o cambiar el estado de sus propios eventos (`403` si intenta tocar uno ajeno); un `admin` puede gestionar cualquier evento.
3. **Validación de fecha, cupo y precio:**
   - No se permite crear (ni reprogramar) eventos con fecha pasada (`date <= ahora` → `400`).
   - `capacity` debe ser un entero mayor a `0` (`capacity <= 0` → `400`).
   - `price` debe ser un número mayor o igual a `0` (`price < 0` → `400`).
   - Un evento nuevo solo puede nacer en estado `draft` (default) o `published`.
4. **Ciclo de vida y estados (`draft`, `published`, `cancelled`, `finished`):**
   - **Sin eliminación física:** cancelar un evento consiste en cambiar su `status` a `cancelled` mediante `PATCH /api/events/:id/status`; el registro permanece en MongoDB.
   - **Inmutabilidad de eventos cancelados:** un evento en estado `cancelled` no puede editarse (`PUT`) ni cambiar de estado (`PATCH`) → `400`.
   - **Eventos finalizados:** un evento en estado `finished` no puede volver a publicarse (`published`) ni cambiar a otro estado → `400`.

---

## 🔎 Listado de Eventos: Filtros, Paginación y Ordenamiento

### `GET /api/events` (público)

Todos los listados están paginados por defecto (`page=1`, `limit=10`, máximo `100`).

#### Query params soportados

| Parámetro | Ejemplo | Descripción |
| :--- | :--- | :--- |
| `status` | `?status=published` | Filtra por estado exacto (`draft`, `published`, `cancelled`, `finished`) |
| `category` | `?category=workshop` | Filtra por categoría (insensible a mayúsculas/minúsculas) |
| `location` | `?location=Buenos Aires` | Filtra por coincidencia en ubicación (insensible a mayúsculas/minúsculas) |
| `dateFrom` | `?dateFrom=2030-07-01` | Fecha mínima (`date >= dateFrom`) |
| `dateTo` | `?dateTo=2030-07-31` | Fecha máxima (`date <= dateTo`, incluye todo el día si es `YYYY-MM-DD`) |
| `page` | `?page=2` | Número de página (entero `>= 1`, default `1`) |
| `limit` | `?limit=5` | Cantidad por página (entero `1..100`, default `10`) |
| `sort` | `?sort=date` o `?sort=-date` | Ordena por `date`, `price`, `capacity`, `title` o `createdAt` (`-campo` o `campo:desc` para descendente; default `date` ascendente) |

#### Ejemplo de consulta y respuesta

`GET /api/events?status=published&category=workshop&page=2&limit=5&sort=date`

```json
{
  "status": "success",
  "data": [
    {
      "id": "6690f1...",
      "title": "Workshop 6",
      "description": "Taller práctico",
      "category": "workshop",
      "date": "2030-07-06T10:00:00.000Z",
      "location": "Rosario",
      "capacity": 30,
      "price": 600,
      "status": "published",
      "organizer": "665f2a..."
    }
  ],
  "page": 2,
  "limit": 5,
  "total": 7,
  "totalPages": 2
}
```

### Ejemplos de creación, edición y cambio de estado

#### Crear evento (`POST /api/events` — `organizer` o `admin`)
```json
{
  "title": "Taller de Node.js Avanzado",
  "description": "Arquitectura en capas y testing",
  "category": "workshop",
  "date": "2030-06-15T18:00:00.000Z",
  "location": "Buenos Aires",
  "capacity": 50,
  "price": 1500
}
```

#### Publicar o cancelar evento (`PATCH /api/events/:id/status` — dueño o `admin`)
```json
{
  "status": "published"
}
```
```json
{
  "status": "cancelled"
}
```

---

## 🧪 Tests Automatizados

```bash
npm test
```

La suite usa MongoDB temporal y un servidor SMTP local. No necesita credenciales reales. Ejecutá `npm test -- --runInBand` para correr las suites en serie.

### Cobertura de suites

- **`architecture.test.js`** — dependencias entre capas y filtrado de documentos relacionados con campos sensibles.

- **`tickets.test.js`** — registro, login, creación, confirmación SMTP, privacidad, permisos, estados, duplicados, concurrencia, cupos y cancelación.

- **`events.test.js`** (Pre-entrega 6):
  - Crear evento con rol `user` → **403**.
  - Asignación automática de `organizer` como `ObjectId` ignorando `req.body.organizer`.
  - Fecha pasada al crear → **400**; `capacity: 0` / negativa o `price < 0` → **400**; campos obligatorios faltantes → **400**.
  - Consulta pública `GET /api/events/:id` → **200** y evento inexistente → **404**.
  - `organizer` modifica evento propio → **200**; `organizer` modifica evento ajeno → **403**; `admin` modifica evento de otro organizador → **200**.
  - Cancelación lógica (`PATCH /api/events/:id/status` a `cancelled`) sin borrado físico y rechazo (**400**) al intentar editar o cambiar el estado de un evento cancelado.
  - Rechazo (**400**) al intentar publicar un evento ya `finished`.
  - Listado con `?status=published&category=workshop&page=2&limit=5`, filtros por `location`, `dateFrom`/`dateTo`, ordenamiento `sort` y validación de parámetros.
- **`authorization.test.js`** — middlewares `auth` (`401`) y `authorize` (`403`), acceso público a listado y rutas administrativas (`GET /api/users`).
- **`sessions.register.test.js`** — registro, validación, normalización, hash bcrypt y `409` por email duplicado.
- **`sessions.auth.test.js`** — login, cookie httpOnly `currentUser`, `/current` y logout.
- **`errorHandler.test.js`** — mapeo de `E11000` a `409` y preservación de `statusCode`.
