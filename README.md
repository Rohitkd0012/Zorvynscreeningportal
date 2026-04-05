# FinanceOS — Finance Dashboard Backend + Frontend

A full-stack finance dashboard with **Spring Boot** (Java 17), **MySQL**, and **React + Vite**.

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Backend   | Java 17, Spring Boot 3.2            |
| Security  | Spring Security + JWT (jjwt 0.12)   |
| Database  | MySQL 8+ with JPA / Hibernate       |
| Frontend  | React 18, Vite, Recharts, Axios     |
| Auth      | JWT Bearer tokens (stateless)       |

---

## Project Structure

```
finance-app/
├── backend/
│   ├── pom.xml
│   └── src/main/java/com/finance/
│       ├── FinanceApplication.java
│       ├── config/         # SecurityConfig, DataSeeder, CorsConfig
│       ├── controller/     # AuthController, UserController, RecordController, DashboardController
│       ├── dto/            # All request/response DTOs (Dto.java)
│       ├── entity/         # User, FinancialRecord
│       ├── exception/      # AppException, GlobalExceptionHandler
│       ├── repository/     # UserRepository, FinancialRecordRepository
│       ├── security/       # JwtUtil, JwtAuthFilter, UserDetailsServiceImpl
│       └── service/        # AuthService, UserService, RecordService, DashboardService
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── context/AuthContext.jsx
        ├── pages/          # Login, Dashboard, Records, Users
        ├── components/     # Layout (sidebar)
        └── services/api.js
```

---

## Setup & Run

### Prerequisites
- Java 17+
- Maven 3.8+
- MySQL 8+
- Node.js 18+

---

### 1. MySQL — Create database

```sql
CREATE DATABASE finance_db;
-- (Spring Boot auto-creates tables via JPA ddl-auto=update)
```

---

### 2. Backend

**Edit** `backend/src/main/resources/application.properties`:

```properties
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
app.jwt.secret=YOUR_64_CHAR_HEX_SECRET   # openssl rand -hex 64
```

**Run:**

```bash
cd backend
mvn spring-boot:run
# Server starts on http://localhost:8080
```

On first startup, a default admin is seeded:
- **Email:** `admin@finance.local`
- **Password:** `admin123`

---

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# UI at http://localhost:5173
```

Vite proxies `/api/*` → `http://localhost:8080` automatically.

---

## API Reference

### Auth

| Method | Endpoint        | Body                       | Auth | Description  |
|--------|-----------------|----------------------------|------|--------------|
| POST   | `/api/auth/login` | `{ email, password }`    | ✗    | Get JWT token |

### Users (Admin only)

| Method | Endpoint         | Description            |
|--------|------------------|------------------------|
| GET    | `/api/users`     | List all users (paged) |
| GET    | `/api/users/:id` | Get user by ID         |
| POST   | `/api/users`     | Create user            |
| PATCH  | `/api/users/:id` | Update name/role/status |
| DELETE | `/api/users/:id` | Delete user            |

### Records

| Method | Endpoint            | Roles Allowed           | Description                    |
|--------|---------------------|-------------------------|--------------------------------|
| GET    | `/api/records`      | VIEWER, ANALYST, ADMIN  | List records (filtered, paged) |
| GET    | `/api/records/:id`  | VIEWER, ANALYST, ADMIN  | Get single record              |
| POST   | `/api/records`      | ANALYST, ADMIN          | Create record                  |
| PATCH  | `/api/records/:id`  | ANALYST, ADMIN          | Update record                  |
| DELETE | `/api/records/:id`  | ADMIN                   | Soft-delete record             |

**Query params for GET /api/records:**
```
type=INCOME|EXPENSE
category=string (partial match)
dateFrom=YYYY-MM-DD
dateTo=YYYY-MM-DD
page=0
size=20
sortBy=date|amount|category
sortDir=asc|desc
```

### Dashboard

| Method | Endpoint               | Roles Allowed           | Description           |
|--------|------------------------|-------------------------|-----------------------|
| GET    | `/api/dashboard/summary` | VIEWER, ANALYST, ADMIN | Full dashboard data   |

**Response includes:**
- `totalIncome`, `totalExpenses`, `netBalance`
- `incomeByCategory[]`, `expenseByCategory[]`
- `monthlyTrends[]` (last 6 months)
- `recentActivity[]` (last 10 records)

---

## Roles & Permissions

| Action                       | VIEWER | ANALYST | ADMIN |
|------------------------------|--------|---------|-------|
| View records                 | ✅     | ✅      | ✅    |
| View dashboard               | ✅     | ✅      | ✅    |
| Create / update records      | ✗      | ✅      | ✅    |
| Delete records (soft)        | ✗      | ✗       | ✅    |
| Manage users                 | ✗      | ✗       | ✅    |

Access control is enforced at the controller layer via `@PreAuthorize` annotations using Spring Security method security.

---

## Design Decisions & Assumptions

1. **Soft deletes** — Records are never hard-deleted. A `deleted_at` timestamp marks them as deleted. This preserves audit history and allows potential recovery.

2. **JWT stateless auth** — No sessions or refresh tokens. JWT expiry is 24h (configurable). Token contains `userId`, `role`, and `name` as custom claims so downstream code doesn't need a DB hit per request.

3. **Role hierarchy** — Three roles: VIEWER (read-only), ANALYST (read + write records), ADMIN (full access including user management). Roles are stored as plain strings in MySQL, enforced via Spring Security.

4. **Single DTOs file** — All request/response DTOs are colocated in `Dto.java` as nested static classes. This makes the data contract easy to find and review in one place for a project of this size.

5. **`@PreAuthorize` over custom filters** — Spring Security's method-level security (`@EnableMethodSecurity`) is used rather than URL-pattern matching, keeping permission logic directly on the handler methods and easy to audit.

6. **Vite proxy** — The React dev server proxies `/api` to Spring Boot. In production, configure your web server (nginx, etc.) to do the same, or set `VITE_API_BASE_URL`.

7. **Pagination defaults** — 20 items per page. All list endpoints are paged.

8. **Input validation** — Bean Validation (`@Valid`) on DTOs with a global `@RestControllerAdvice` returning structured `{ fieldErrors }` for 422 responses. The frontend reads `fieldErrors` directly for inline form errors.

---

## Environment Variables (Backend)

| Property                       | Description                         | Default             |
|--------------------------------|-------------------------------------|---------------------|
| `spring.datasource.url`        | MySQL JDBC URL                      | localhost:3306/finance_db |
| `spring.datasource.username`   | DB username                         | root                |
| `spring.datasource.password`   | DB password                         | —                   |
| `app.jwt.secret`               | 64-char hex secret for JWT signing  | —                   |
| `app.jwt.expiration-ms`        | Token TTL in ms                     | 86400000 (24h)      |
| `app.cors.allowed-origins`     | Comma-separated allowed origins     | localhost:5173,3000 |
