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

## 🔐 Authentication & roles (JWT) — Lab 3

- **Accounts** live in `Utilizator` with a `rol`: `"user"` (default) or `"admin"`. Passwords are stored as bcrypt hashes and never returned.
- **No public registration.** The first admin is seeded at startup from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (`atlas-credentials.env`). Admins create every other account with `POST /api/utilizatori`, choosing the `rol`.
- **Password policy:** min 12 characters, no spaces, with upper-case, lower-case, digit and symbol (on create and update).
- `POST /api/auth/login` `{email, parola}` → `200 {token, user}`. Wrong credentials → `401` (same message for unknown email), missing fields → `400`.
- Send `Authorization: Bearer <token>` (lifetime `JWT_EXPIRES_IN`, default `1h`).

| Operation                                   | Public | user | admin |
| :------------------------------------------ | :----: | :--: | :---: |
| any `GET` (incl. `/proiectii`)              |   ✅   |  ✅  |  ✅   |
| `POST /rezervari`                           |   ❌ 401 |  ✅ (always for self) |  ✅ (any user) |
| `DELETE /rezervari/:id`                     |   ❌ 401 |  ✅ own only (else 403) |  ✅ any |
| every other `POST/PUT/PATCH/DELETE` (filme, sali, proiectii, utilizatori, `PUT/PATCH /rezervari`) | ❌ 401 | ❌ 403 | ✅ |

**Create user / admin** — `POST /api/utilizatori` (admin token required):
```json
{
  "nume": "Ion Popescu",
  "email": "ion.popescu@example.com",
  "parola": "Str0ng!Passw0rd-1",
  "rol": "user"
}
```
`rol` is `"user"` or `"admin"` (optional, defaults to `"user"`). Anything else → `400`.

**Validation (400):** required fields, integer/range checks (film duration/year, hall rows/seats), `HH:MM` time, non-negative price, e-mail format, role, password policy, seat format — on create and update.

**Errors:** all use `{status, error, message, timestamp}` via the global handler (`middleware/errorHandler.js`); 500s are generic, details only in server logs.
