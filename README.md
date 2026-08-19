# Auth Service

A production-style Node.js + Express authentication service with:

- JWT access tokens
- rotating refresh tokens stored in PostgreSQL
- bcrypt password hashing
- rate limiting for login attempts
- cookie-based refresh token flow
- Express app structure separated by responsibility

## Project structure

```text
auth-service/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── src/
│   ├── server.js
│   ├── app.js
│   ├── config/
│   │   └── db.js
│   ├── db/
│   │   ├── migrate.js
│   │   └── migrations/
│   │       └── 001_init.sql
│   ├── middleware/
│   │   ├── auth.js
│   │   └── rateLimiter.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── me.routes.js
│   ├── controllers/
│   │   └── auth.controller.js
│   ├── services/
│   │   └── token.service.js
│   └── utils/
│       ├── hash.js
│       └── asyncHandler.js
```

## Prerequisites

- Node.js 18+
- PostgreSQL running locally or remotely

## Installation

```bash
npm install
```

## Environment setup

Create a `.env` file from the example:

```bash
copy .env.example .env
```

Then update the values with your real configuration, especially:

```env
DATABASE_URL=postgres://username:password@localhost:5432/auth_service
ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
CORS_ORIGIN=http://localhost:3000
```

The app uses the following environment variables:

- `NODE_ENV`
- `PORT`
- `DATABASE_URL`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`
- `ACCESS_TOKEN_TTL`
- `REFRESH_TOKEN_TTL_DAYS`
- `CORS_ORIGIN`

## Database setup

Create your PostgreSQL database, then run the migration:

```bash
npm run migrate
```

This runs the SQL in `src/db/migrations/001_init.sql` and initializes the `users` and `refresh_tokens` tables.

## Run the server

Development mode:

```bash
npm run dev
```

Production-style start:

```bash
npm start
```

The app runs on port 4000 by default unless `PORT` is set in `.env`.

## API endpoints

### Signup

```bash
curl -X POST http://localhost:4000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"a@b.com","password":"password123"}'
```

### Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"a@b.com","password":"password123"}' \
  -c cookies.txt
```

### Get current user

```bash
curl http://localhost:4000/api/me \
  -H "Authorization: Bearer <access_token>"
```

### Refresh token

```bash
curl -X POST http://localhost:4000/api/auth/refresh \
  -b cookies.txt \
  -c cookies.txt
```

### Logout

```bash
curl -X POST http://localhost:4000/api/auth/logout \
  -b cookies.txt
```

### Health check

```bash
curl http://localhost:4000/health
```

## Security notes

- Refresh tokens are stored as SHA-256 hashes, never in plain text.
- Access tokens are signed with a secret from environment variables.
- Refresh cookies are `httpOnly` and scoped to `/api/auth`.
- Login requests are rate-limited to reduce brute-force attacks.

## Notes on the architecture

This project follows a common Express layering pattern:

- `routes/` = define URL mappings
- `controllers/` = handle request logic
- `services/` = reusable business logic
- `middleware/` = auth and rate-limiting checks
- `config/` = shared infrastructure setup
- `utils/` = generic helper functions

That separation makes the service easier to maintain and extend as it grows.
