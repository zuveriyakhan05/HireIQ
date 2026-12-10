# Hire IQ

Hire IQ is an AI-powered technical interview platform for candidates and recruiters.

## Features

- Candidate and recruiter authentication
- Coding, behavioral, and company-role interview workflows
- Gemini-powered interview conversation and evaluation
- Resume analysis and resume/job-description matching
- Personalized practice plans
- Interview history, analytics, weakness tracking, and reports

## Stack

- React 19, TypeScript, Vite
- Express
- Google Gemini API
- JSON file persistence (backward-compatible migration storage)

## Local setup

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `AUTH_SECRET` to a random value of at least 32 characters.
5. Set `GEMINI_API_KEY` to a valid Gemini API key.
6. Run `npm run dev`.
7. Open `http://localhost:3000`.

## Environment

- `AUTH_SECRET`: required in production; signs short-lived authentication tokens.
- `GEMINI_API_KEY`: required for AI features.
- `CORS_ORIGIN`: comma-separated allowed origins.
- `PORT`: server port (default `3000`).
- `SANDBOX_EXECUTION_URL`: optional trusted sandbox service. Code execution is disabled when unset.
- `DATABASE_URL`: reserved for future PostgreSQL/Prisma migration.

## Validation

```bash
npm run lint
npm run build
```

## Production

```bash
npm run build
NODE_ENV=production AUTH_SECRET="<strong-random-secret>" GEMINI_API_KEY="<key>" npm start
```

Deploy behind HTTPS and configure `CORS_ORIGIN` to the exact frontend origin. Persist the `.data` directory in a durable volume when using JSON storage. Production-scale or multi-instance deployments should migrate JSON data to PostgreSQL/Prisma before launch.

## Security

- Tokens are signed and expire after seven days.
- Logout revokes the current token.
- Private APIs require authentication and enforce role/ownership checks.
- Passwords use PBKDF2 password hashing.
- API requests have size limits, secure headers, CORS controls, and rate limits.
- User code is never executed in the application process. Execution remains disabled until a trusted sandbox URL is configured.
