# Finance RBAC Backend

A RESTful API backend for a finance dashboard system with **Role-Based Access Control (RBAC)**, built with Node.js, Express.js, and PostgreSQL.

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Setup & Installation](#-setup--installation)
- [API Documentation](#-api-documentation)
- [Role-Based Access Control](#-role-based-access-control)
- [Testing](#-testing)
- [Design Decisions & Assumptions](#-design-decisions--assumptions)
- [Project Structure](#-project-structure)

---

## ✨ Features

- **User & Role Management** — Register, login, assign roles (Admin/Analyst/Viewer), activate/deactivate accounts
- **Financial Records CRUD** — Create, read, update, and soft-delete financial entries with filtering, pagination, and search
- **Dashboard Analytics** — Summary stats, category breakdowns, recent activity, monthly trends — all computed via PostgreSQL aggregation
- **JWT Authentication** — Secure token-based auth with bcrypt password hashing
- **Role-Based Access Control** — Middleware-enforced permissions per endpoint
- **Input Validation** — Request validation using `express-validator` with descriptive error messages
- **Rate Limiting** — Brute-force protection on auth endpoints
- **Swagger API Docs** — Interactive API documentation at `/api-docs`
- **Soft Deletes** — Records are never permanently deleted; they're flagged as inactive
- **Comprehensive Tests** — Unit tests for auth, RBAC, and records using Jest + Supertest

---

## 🏗 Architecture

```
Client Request
    │
    ▼
┌─────────────────────────────────────────────────┐
│                  Express App                     │
│  ┌─────────┐  ┌──────┐  ┌──────┐  ┌─────────┐ │
│  │ Helmet  │  │ CORS │  │Morgan│  │Rate Limit│ │
│  └─────────┘  └──────┘  └──────┘  └─────────┘ │
│                     │                            │
│              ┌──────▼──────┐                    │
│              │   Router    │                    │
│              └──────┬──────┘                    │
│                     │                            │
│  ┌──────────────────┼──────────────────────┐    │
│  │                  │                      │    │
│  ▼                  ▼                      ▼    │
│ Auth MW  ──►  RBAC MW  ──►  Validate MW        │
│                                    │            │
│                             ┌──────▼──────┐    │
│                             │ Controller  │    │
│                             └──────┬──────┘    │
│                                    │            │
│                          ┌─────────▼─────────┐ │
│                          │  PostgreSQL (pg)   │ │
│                          │  Parameterized SQL │ │
│                          └───────────────────┘ │
└─────────────────────────────────────────────────┘
```

**Middleware Chain:** `Auth → RBAC → Validate → Controller → DB`

---

## 🛠 Tech Stack

| Component      | Technology                           |
|----------------|--------------------------------------|
| Runtime        | Node.js (v18+)                       |
| Framework      | Express.js 4.x                       |
| Database       | PostgreSQL                           |
| Query Layer    | Raw SQL via `pg` (parameterized)     |
| Authentication | JWT (`jsonwebtoken`) + `bcrypt`      |
| Validation     | `express-validator`                  |
| Security       | `helmet`, `cors`, `express-rate-limit` |
| API Docs       | Swagger (`swagger-jsdoc` + `swagger-ui-express`) |
| Testing        | Jest + Supertest                     |
| Logging        | `morgan`                             |

---

## 📦 Prerequisites

- **Node.js** v18 or higher
- **PostgreSQL** installed and running locally
- **npm** (comes with Node.js)

---

## 🚀 Setup & Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Backend-RBAC
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials:

```
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=finance_rbac
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=24h
```

### 4. Create the Database

```bash
psql -U postgres -c "CREATE DATABASE finance_rbac;"
```

### 5. Seed the Database

This creates tables, indexes, triggers, and inserts demo data:

```bash
npm run seed
```

### 6. Start the Server

```bash
npm run dev
```

The server starts at `http://localhost:3000`. API docs are available at `http://localhost:3000/api-docs`.

---

## 📚 API Documentation

### Interactive Docs

Visit **http://localhost:3000/api-docs** for the Swagger UI.

### Endpoints Overview

#### Auth

| Method | Endpoint             | Description              | Auth Required |
|--------|----------------------|--------------------------|:---:|
| POST   | `/api/auth/register` | Register a new user      | ❌ |
| POST   | `/api/auth/login`    | Login and get JWT token  | ❌ |
| GET    | `/api/auth/me`       | Get current user profile | ✅ |

#### Users (Admin Only)

| Method | Endpoint                  | Description           |
|--------|---------------------------|-----------------------|
| GET    | `/api/users`              | List all users        |
| PATCH  | `/api/users/:id/role`     | Update user role      |
| PATCH  | `/api/users/:id/status`   | Activate/deactivate   |

#### Financial Records

| Method | Endpoint              | Description                | Roles          |
|--------|-----------------------|----------------------------|----------------|
| GET    | `/api/records`        | List with filters & pagination | Admin, Analyst |
| GET    | `/api/records/:id`    | Get single record          | Admin, Analyst |
| POST   | `/api/records`        | Create record              | Admin          |
| PUT    | `/api/records/:id`    | Update record              | Admin          |
| DELETE | `/api/records/:id`    | Soft delete record         | Admin          |

**Query Parameters for GET /api/records:**
- `page` (default: 1) — Page number
- `limit` (default: 10, max: 100) — Records per page
- `type` — Filter by `INCOME` or `EXPENSE`
- `category` — Filter by category (partial match)
- `startDate` / `endDate` — Date range filter
- `search` — Search in notes and category

#### Dashboard Analytics

| Method | Endpoint                    | Description                    |
|--------|-----------------------------|--------------------------------|
| GET    | `/api/dashboard/summary`    | Total income, expenses, net    |
| GET    | `/api/dashboard/categories` | Category-wise breakdown        |
| GET    | `/api/dashboard/recent`     | Most recent entries            |
| GET    | `/api/dashboard/trends`     | Monthly income vs expense      |

#### System

| Method | Endpoint       | Description      |
|--------|----------------|------------------|
| GET    | `/api/health`  | Health check     |

---

### Example: Login & Use API

```bash
# 1. Login as Admin
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "admin123"}'

# Copy the token from the response, then:

# 2. Create a record
curl -X POST http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "amount": 15000,
    "type": "INCOME",
    "category": "Freelance",
    "date": "2025-04-01",
    "notes": "Client project payment"
  }'

# 3. Get dashboard summary
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# 4. List records with filters
curl "http://localhost:3000/api/records?type=EXPENSE&category=Rent&page=1&limit=5" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🔐 Role-Based Access Control

### Role Definitions

| Role     | Description                                                |
|----------|------------------------------------------------------------|
| **ADMIN**   | Full access — manage users, create/edit/delete records, view analytics |
| **ANALYST** | Read access to records and analytics — cannot create, edit, or delete  |
| **VIEWER**  | Dashboard analytics only — cannot access individual records or manage users |

### Permission Matrix

| Resource                 | VIEWER | ANALYST | ADMIN |
|--------------------------|:------:|:-------:|:-----:|
| Dashboard (summary, trends, etc.) | ✅ | ✅ | ✅ |
| View records list         | ❌     | ✅      | ✅    |
| View single record        | ❌     | ✅      | ✅    |
| Create records            | ❌     | ❌      | ✅    |
| Update records            | ❌     | ❌      | ✅    |
| Delete records            | ❌     | ❌      | ✅    |
| List users                | ❌     | ❌      | ✅    |
| Update user role/status   | ❌     | ❌      | ✅    |

### Implementation

RBAC is enforced through two chained middleware functions:

1. **`auth.js`** — Extracts and verifies the JWT token, loads the user from the database, and checks that the account is still active.
2. **`rbac.js`** — A factory function `checkRole(['ADMIN', 'ANALYST'])` that gates access based on the user's role.

```javascript
// Example route definition showing the middleware chain
router.get('/records', authenticate, checkRole(['ADMIN', 'ANALYST']), validate, listRecords);
router.post('/records', authenticate, checkRole(['ADMIN']), validate, createRecord);
```

---

## 🧪 Testing

Run the test suite:

```bash
npm test
```

### Test Coverage

| Test File          | What It Tests                                      |
|--------------------|----------------------------------------------------|
| `auth.test.js`     | Registration validation, login, 404 handling, health check |
| `rbac.test.js`     | Role enforcement for all 3 roles, inactive user blocking, token validation |
| `records.test.js`  | CRUD validation, pagination, partial updates, soft delete |

Tests use **Jest** with **Supertest** and mock the database layer to run without a live PostgreSQL connection.

---

## 🤔 Design Decisions & Assumptions

### Decisions

| Decision | Rationale |
|----------|-----------|
| **Raw SQL over ORM** | Demonstrates direct SQL proficiency, transparent query logic, and security-conscious parameterized queries (`$1`, `$2`) |
| **Soft Deletes** | Financial data should never be permanently lost. `DELETE` sets `is_deleted = true` |
| **PostgreSQL Aggregations** | Summary queries use `SUM()`, `GROUP BY`, `DATE_TRUNC()` natively — no JavaScript-side processing for analytics |
| **UUID Primary Keys** | Non-sequential, industry-standard identifiers |
| **ES Modules** | Modern JavaScript with `import/export` syntax |
| **Self-modification protection** | Admins cannot demote or deactivate their own accounts |

### Assumptions

1. **Open Registration** — Registration is open to allow seeding and testing. In production, admin creation would be restricted.
2. **Single Database** — All data lives in one PostgreSQL database. In production, read replicas or partitioning might be used.
3. **Local PostgreSQL** — The app expects PostgreSQL running locally. Configure via `.env`.
4. **No File Uploads** — Financial records are text-only (amounts, categories, notes).
5. **UTC Timestamps** — All timestamps use `TIMESTAMPTZ` (UTC) for consistency.

### Tradeoffs

- **No ORM** — More verbose SQL but full control and visibility. Every query is explicit and auditable.
- **No Redis** — Rate limiting uses in-memory store. In production, a Redis-backed limiter would be used.
- **Mocked Tests** — Tests mock the database layer for speed and isolation. Integration tests with a real DB would be added in a full project.

---

## 📂 Project Structure

```
Backend-RBAC/
├── db/
│   ├── schema.sql              # DDL: tables, indexes, triggers
│   └── seed.js                 # Seeds users + sample records
├── src/
│   ├── config/
│   │   └── db.js               # PostgreSQL pool setup
│   ├── controllers/
│   │   ├── auth.controller.js  # Register, login, profile
│   │   ├── users.controller.js # User CRUD (Admin only)
│   │   ├── records.controller.js # Financial records CRUD
│   │   └── dashboard.controller.js # Analytics queries
│   ├── middleware/
│   │   ├── auth.js             # JWT verification
│   │   ├── rbac.js             # Role gate
│   │   ├── validate.js         # Validation runner
│   │   └── errorHandler.js     # Global error handler
│   ├── routes/
│   │   ├── auth.routes.js      # /api/auth/*
│   │   ├── users.routes.js     # /api/users/*
│   │   ├── records.routes.js   # /api/records/*
│   │   └── dashboard.routes.js # /api/dashboard/*
│   ├── validators/
│   │   ├── auth.validator.js   # Register/login rules
│   │   ├── users.validator.js  # Role/status update rules
│   │   └── records.validator.js # Records CRUD rules
│   └── app.js                  # Express app configuration
├── tests/
│   ├── auth.test.js
│   ├── rbac.test.js
│   └── records.test.js
├── server.js                   # Entry point
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## 🧾 API Response Format

All API responses follow a consistent structure:

### Success
```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": { ... },
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5
  }
}
```

### Error
```json
{
  "success": false,
  "error": "Validation failed.",
  "message": "Descriptive error message.",
  "details": [
    { "field": "email", "message": "Please provide a valid email address." }
  ]
}
```

---

## 👤 Seeded Test Accounts

| Email                | Password    | Role    |
|----------------------|-------------|---------|
| admin@example.com    | admin123    | ADMIN   |
| analyst@example.com  | analyst123  | ANALYST |
| viewer@example.com   | viewer123   | VIEWER  |

---

## 📝 License

ISC
