# Cinema Management System - API Documentation

## 📌 Project Overview

This is a server-side application developed using **Node.js**, **Express**, and **MongoDB (Mongoose)**. The project implements a full RESTful API for managing a cinema's operations, including movies, halls, screenings, users, and reservations.

A key feature of this project is the **centralized exception handling mechanism**, which ensures that all errors (validation, not found, duplicates, or server errors) return a uniform JSON response.

---

## 🏗️ Project Structure

The project follows a **Controller-Service-Model** architectural pattern to separate concerns:

- **`models/`**: Defines the data structure (Schema) for each entity using Mongoose. It includes constraints like `required`, `unique`, `min` values, and custom validators.
- **`services/`**: Contains the core business logic. Services interact with the database and perform validations. They are responsible for throwing custom exceptions when business rules are violated.
- **`controllers/`**: Handle incoming HTTP requests. They extract parameters, call the appropriate service method, and return the HTTP response. They are kept "thin" to avoid logic duplication.
- **`routes/`**: Defines the API endpoints and maps them to specific controller functions.
- **`utils/exceptions.js`**: Contains the custom exception classes used throughout the app.
- **`server.js`**: The entry point of the application. It configures middleware, routes, and the **Global Error Handler**.

---

## 🛠️ Centralized Exception Handling

### Custom Exceptions

We implemented a hierarchy of exceptions to categorize errors:

1. **`ResourceNotFoundException` (404)**: Thrown when a requested ID does not exist in the database.
2. **`DuplicateResourceException` (409)**: Thrown when a unique constraint is violated (e.g., duplicate email or overlapping screening).
3. **`InvalidDataException` (400)**: Thrown when provided data is logically incorrect (e.g., invalid seat format).

### The Global Error Handler

Instead of handling errors in every controller, all errors are passed to a central middleware in `server.js`. This handler:

- **Translates Mongoose `CastError`** $\rightarrow$ `400 Bad Request` (for malformed ObjectIds).
- **Translates Mongoose `ValidationError`** $\rightarrow$ `400 Bad Request` (for missing fields or range errors).
- **Translates Custom Exceptions** $\rightarrow$ Respective status codes.
- **Handles Internal Errors** $\rightarrow$ `500 Internal Server Error`.

**Uniform Error Response Format:**
\`\`\`json
{
"status": 404,
"error": "Client Error",
"message": "Rezervarea nu a fost gasita",
"timestamp": "2026-09-30T..."
}
\`\`\`

---

## 🚀 RESTful API Endpoints

**Base URL:** `http://localhost:3000/api`

### 🎬 Filme (Movies)

| Method      | Endpoint     | Description             |
| :---------- | :----------- | :---------------------- |
| `GET`       | `/filme`     | List all movies         |
| `GET`       | `/filme/:id` | Get movie details by ID |
| `POST`      | `/filme`     | Add a new movie         |
| `PUT/PATCH` | `/filme/:id` | Update movie details    |
| `DELETE`    | `/filme/:id` | Remove a movie          |

### 🏢 Sali (Halls)

| Method      | Endpoint    | Description            |
| :---------- | :---------- | :--------------------- |
| `GET`       | `/sale`     | List all halls         |
| `GET`       | `/sale/:id` | Get hall details       |
| `POST`      | `/sale`     | Create a new hall      |
| `PUT/PATCH` | `/sale/:id` | Update hall dimensions |
| `DELETE`    | `/sale/:id` | Remove a hall          |

### 📅 Proiectii (Screenings)

| Method      | Endpoint         | Description                               |
| :---------- | :--------------- | :---------------------------------------- |
| `GET`       | `/proiectii`     | List all screenings                       |
| `GET`       | `/proiectii/:id` | Get screening details                     |
| `POST`      | `/proiectii`     | Create a screening (checks for conflicts) |
| `PUT/PATCH` | `/proiectii/:id` | Update screening details                  |
| `DELETE`    | `/proiectii/:id` | Remove a screening                        |

### 👤 Utilizatori (Users)

| Method      | Endpoint           | Description                                   |
| :---------- | :----------------- | :-------------------------------------------- |
| `GET`       | `/utilizatori`     | List all users                                |
| `GET`       | `/utilizatori/:id` | Get user profile                              |
| `POST`      | `/utilizatori`     | Register a new user (checks for unique email) |
| `PUT/PATCH` | `/utilizatori/:id` | Update user info                              |
| `DELETE`    | `/utilizatori/:id` | Delete a user                                 |

### 🎟️ Rezervari (Reservations)

| Method      | Endpoint         | Description                                               |
| :---------- | :--------------- | :-------------------------------------------------------- |
| `GET`       | `/rezervari`     | List all reservations                                     |
| `GET`       | `/rezervari/:id` | Get reservation details                                   |
| `POST`      | `/rezervari`     | Book seats (validates user, projection, and availability) |
| `PUT/PATCH` | `/rezervari/:id` | Modify reservation seats                                  |
| `DELETE`    | `/rezervari/:id` | Cancel reservation                                        |

---

## 🔐 Authentication & Authorization (JWT)

**Authentication** answers *who are you?* (login → JWT). **Authorization** answers *what may you do?* (role checks per route).

### 1. Accounts and roles

- Accounts live in the `Utilizator` model (`models/Utilizator.js`) with a `rol`: `"user"` (default) or `"admin"`.
- The `parola` field is stored as a **bcrypt hash** (10 salt rounds, `hashPassword()` in `services/authService.js`) and has `select: false`, so Mongoose queries never return it unless explicitly requested with `.select("+parola")` (only login does that). The hash is still visible directly in the database (Atlas / Compass, collection `utilizatoris`), but the original password cannot be recovered from it.
- **No public registration.** The first admin is seeded at startup (`authService.seedAdmin()`, called from `server.js`) from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `atlas-credentials.env`. It is only created if no user with that email exists. Admins create every other account with `POST /api/utilizatori`.
- **Password policy** (`utils/password.js`, enforced on create and update, and for the seeded admin): minimum 12 characters, no whitespace, at least one upper-case letter, lower-case letter, digit and symbol.

### 2. Configuration (`atlas-credentials.env`)

| Variable | Purpose |
| :-- | :-- |
| `JWT_SECRET` | Secret used to sign and verify tokens. **Required**: `server.js` exits at startup if it is missing. |
| `JWT_EXPIRES_IN` | Access-token lifetime (e.g. `15m`, `1h`). Defaults to `15m`. |
| `JWT_REFRESH_EXPIRES_DAYS` | Refresh-token lifetime in days. Defaults to `7`. |
| `LOGIN_RATE_MAX` | Failed attempts allowed per IP per window on `/auth/login` and `/auth/refresh`. Defaults to `5`. |
| `LOGIN_RATE_WINDOW_MIN` | Rate-limit window in minutes. Defaults to `15`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credentials of the seeded admin account. |

The file is loaded by `config/env.js` and is listed in `.gitignore`. It contains secrets and must never be committed.

### 3. Login and how the JWT is created

`POST /api/auth/login` with body `{ "email": "...", "parola": "..." }` (`routes/authRoutes.js` → `authService.login`):

1. Check that `email` and `parola` are non-empty strings, otherwise `400`.
2. Look up the user by email (trimmed, lower-cased) and load the hash with `.select("+parola")`.
3. Compare the password with the hash using `bcrypt.compare`.
4. If the user does not exist **or** the password is wrong, throw `401 "Email sau parola incorecta"`. The message is identical in both cases, so the endpoint does not reveal which emails are registered.
5. Otherwise sign the token:

```js
jwt.sign(
  { sub: user._id.toString(), email: user.email, role: user.rol },
  process.env.JWT_SECRET,
  { expiresIn: process.env.JWT_EXPIRES_IN || "15m", jwtid: crypto.randomUUID() },
);
```

Token payload (claims):

| Claim | Meaning |
| :-- | :-- |
| `sub` | The user's MongoDB `_id` |
| `email` | The user's email |
| `role` | `"user"` or `"admin"` (copied from `rol`) |
| `jti` | Unique token id, used to revoke the token on logout |
| `iat` / `exp` | Issued-at and expiry, added automatically |

Response: `200 { "token": "<jwt>", "refreshToken": "<opaque string>", "user": { _id, nume, email, rol } }`. The JWT is signed (HS256 by default), **not encrypted**: anyone holding it can read the payload, so never put secrets in it. Nobody can alter it without knowing `JWT_SECRET`.

### 3b. Refresh tokens, logout and revocation

The access token is short-lived (15 min by default). To stay logged in without sending the password again, the client uses the **refresh token** returned by login.

- The refresh token is a random 96-character string (not a JWT). Only its **SHA-256 hash** is stored in the `refreshtokens` collection, with an expiry date; MongoDB deletes expired ones automatically (TTL index).
- `POST /api/auth/refresh` with `{ "refreshToken": "..." }` returns a new `token` **and a new `refreshToken`** (same shape as login). The old refresh token is deleted atomically, so each one works **only once** (rotation). An unknown, used or expired refresh token returns `401`. The user is reloaded from the database, so the new access token carries the current role, and deleted users cannot refresh.
- `POST /api/auth/logout` (requires `Authorization: Bearer <token>`), optional body `{ "refreshToken": "..." }` or `{ "all": true }`:
  - the access token's `jti` is written to the `revokedtokens` blacklist until its natural expiry, so it is rejected immediately (`401 "Token revocat"`);
  - the refresh token issued together with that access token is deleted automatically (each refresh token remembers its access token's `jti`), so a body is not required; a `refreshToken` sent in the body is deleted too. With `all: true`, every refresh token of the user is deleted, which logs out all devices;
  - responds `204`.
- Changing a user's password or role, or deleting the user, deletes all of that user's refresh tokens.

### 3c. Brute-force protection (rate limiting)

`middleware/rateLimiter.js` (package `express-rate-limit`) is applied to `POST /auth/login` and `POST /auth/refresh`. Only **failed** requests count: after `LOGIN_RATE_MAX` (default 5) failures from the same IP within `LOGIN_RATE_WINDOW_MIN` (default 15) minutes, further requests return `429 "Prea multe incercari de autentificare..."` with `RateLimit` headers. Successful logins are not counted. The counter is held in server memory, so it resets on restart and is per server instance.

### 4. How requests are authenticated (`middleware/auth.js`)

The client sends the token on every protected request:

```
Authorization: Bearer <token>
```

**`authenticate`**
1. Rejects with `401 "Token lipsa sau format invalid"` if the header is missing or does not start with `Bearer `.
2. Verifies signature and expiry with `jwt.verify(token, JWT_SECRET)`.
3. Checks the token's `jti` against the revoked-tokens blacklist (`401 "Token revocat"`).
4. On success sets `req.user = { id: payload.sub, email, role }` and calls `next()`.
5. On failure responds `401 "Token expirat"` (expired) or `401 "Token invalid"` (bad signature or malformed).

**`requireAdmin`**: runs `authenticate` first, then returns `403 "Doar administratorul poate efectua aceasta operatie"` if `req.user.role !== "admin"`.

Status codes: **401** = not logged in / bad or expired token; **403** = logged in but not allowed.

Because the role is stored inside the token, a role change in the database only takes effect after the user logs in again (or the token expires).

### 5. Authorization rules

| Operation | Public | user | admin |
| :-- | :--: | :--: | :--: |
| `POST /auth/login`, `POST /auth/refresh` | ✅ (rate limited) | ✅ | ✅ |
| `POST /auth/logout` | ❌ 401 | ✅ | ✅ |
| `GET` on `/filme`, `/sali`, `/proiectii` | ✅ | ✅ | ✅ |
| `GET /utilizatori` | ❌ 401 | ❌ 403 | ✅ |
| `GET /utilizatori/:id` | ❌ 401 | ✅ own profile only (else 403) | ✅ any |
| `GET /rezervari` | ❌ 401 | ✅ own reservations only | ✅ all (supports `?user=` and `?proiectie=`) |
| `GET /rezervari/:id` | ❌ 401 | ✅ own only (else 403) | ✅ any |
| `POST /rezervari` | ❌ 401 | ✅ always created for themselves | ✅ for any user |
| `DELETE /rezervari/:id` | ❌ 401 | ✅ own only (else 403) | ✅ any |
| `PUT/PATCH /rezervari/:id` | ❌ 401 | ❌ 403 | ✅ |
| `POST/PUT/PATCH/DELETE` on filme, sali, proiectii, utilizatori | ❌ 401 | ❌ 403 | ✅ |

Two layers are involved:

- **Route level** (`routes/*.js`): `authenticate` or `requireAdmin` decides who may reach the controller.
- **Resource level** (ownership), which a role check cannot express:
  - `rezervareController.list` forces non-admins to their own `req.user.id`, ignoring any `?user=` they send.
  - `rezervareController.getOne` returns `403 "Puteti vedea doar rezervarile proprii"` for someone else's reservation.
  - `rezervareController.create` overrides `utilizator` with `req.user.id` for non-admins, so a user cannot book on behalf of someone else.
  - `rezervareService.deleteRezervare` returns `403 "Puteti anula doar rezervarile proprii"` unless the actor owns the reservation or is an admin.

### 6. Creating users (admin only)

`POST /api/utilizatori` with an admin token:

```json
{
  "nume": "Ion Popescu",
  "email": "ion.popescu@example.com",
  "parola": "Str0ng!Passw0rd-1",
  "rol": "user"
}
```

`rol` is `"user"` or `"admin"` (optional, defaults to `"user"`); anything else returns `400`. The password is validated against the policy, hashed, and never returned in responses.

### 7. Testing flow in Postman

1. `POST /api/auth/login` with the user's credentials and copy `token` from the response.
2. On other requests, set Authorization → Bearer Token and paste it (or store it in a Postman variable).
3. Restart the server after code changes (`npm start` does not auto-reload).
4. Expected checks: no token → `401`; user token on an admin route → `403`; admin token → success.

### 8. Known limitations

- An already-issued access token stays valid until it expires or is revoked via logout. Changing a user's role or deleting the user does not revoke their current access token (at most `JWT_EXPIRES_IN`, 15 min by default), but they cannot refresh it.
- The rate-limit counter is in memory (resets on restart; not shared between several server instances). Behind a reverse proxy, configure `app.set("trust proxy", ...)` so the real client IP is used.
- Login and refresh share the same failed-attempt counter per IP.

### 9. Errors

All errors use the same format `{status, error, message, timestamp}` via the global handler (`middleware/errorHandler.js`). 500 responses are generic; details only appear in server logs.

---

## Lab 4 – Abonamente, cautare/filtrare/paginare, pret dinamic, check-in

### Entitate noua: `Abonament` (One-to-One cu `Utilizator`)
`models/Abonament.js` – campuri: `utilizator` (FK unic → `Utilizator`), `tip` (`Standard` | `VIP` | `Unlimited`), `bileteGratuiteRamase`, `dataReinnoire`, `activ`.

| Tip | Bilete gratuite / luna | Reducere | Puncte / bilet la check-in |
| --- | --- | --- | --- |
| Standard | 2 | 10% | 10 |
| VIP | 5 | 20% | 20 |
| Unlimited | 30 | 30% | 30 |
| (fara abonament) | 0 | 0% | 5 |

| Method | Endpoint | Acces |
| --- | --- | --- |
| `GET` | `/abonamente?tip=&activ=` | admin |
| `GET` | `/abonamente/:id` | admin |
| `GET` | `/abonamente/utilizator/:userId` | user (propriul) / admin |
| `POST` | `/abonamente` | admin – `{ "utilizator", "tip" }`, 404 daca utilizatorul nu exista, 409 daca are deja abonament |
| `PUT/PATCH` | `/abonamente/:id` | admin – `{ "tip", "activ" }` |
| `DELETE` | `/abonamente/:id` | admin |
| `POST` | `/abonamente/reinnoire` | admin – ruleaza manual reinnoirea lunara |

### Cautare, filtrare, sortare, paginare – `GET /filme`
`search` (titlu), `gen`, `anMin`, `anMax`, `durataMax`, `sortBy` (`titlu` | `anulLansarii` | `durataMin` | `gen`), `direction` (`asc` | `desc`), `page` (implicit 0), `size` (implicit 10, max 100).
Raspuns: `{ content, page, size, totalElements, totalPages }`.

### Cautare, filtrare, sortare, paginare – `GET /proiectii`
`search` (titlul filmului), `data` (o zi, `YYYY-MM-DD`), `dataMin` / `dataMax` (interval de zile), `film`, `sala`, `pretMax`, `sortBy` (`data` | `ora` | `pret`, implicit `data`), `direction` (implicit `asc`), `page` (implicit 0), `size` (implicit 10).
Raspuns: `{ content, page, size, totalElements, totalPages }`.

### Functionalitate 1 – Pret dinamic si cota lunara
- `POST /rezervari/calculeaza-pret` `{ "proiectie", "locuri" }` – arata pretul fara sa creeze rezervarea.
- `POST /rezervari` foloseste acelasi calcul: consuma intai biletele gratuite, apoi aplica reducerea tipului. Salveaza `pretTotal` si `bileteGratuiteFolosite`. La stergerea unei rezervari fara check-in, biletele gratuite sunt returnate.

### Functionalitate 2 – Puncte la check-in si reinnoire automata
- `POST /rezervari/:id/check-in` (admin) adauga puncte in `Utilizator.puncteBonus` (409 la al doilea check-in). Punctele nu mai pot fi setate manual prin `/utilizatori`.
- `jobs/reinnoireAbonamente.js` ruleaza la pornire si apoi o data pe ora: abonamentele active cu `dataReinnoire` depasita primesc din nou cota lunara si data se muta cu o luna.
