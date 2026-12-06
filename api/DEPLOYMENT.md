# Deploying the API

The API runs on **Render** (web service) with a **Neon** PostgreSQL database. Live at https://somafund.onrender.com.

## Render settings

| Setting | Value |
|---|---|
| Root Directory | `api` |
| Build Command | `npm install --include=dev && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && node dist/main.js` |
| Health Check Path (optional) | `/health` |
| Plan | Free |

`--include=dev` is needed because the build uses the Nest CLI and TypeScript, which are dev dependencies. The start command applies any new database migrations before the server starts.

## Environment variables

Set these in Render under *Environment*. Never commit them.

| Variable | Value |
|---|---|
| `DATABASE_URL` | The Neon connection string, ending in `?sslmode=require` |
| `JWT_SECRET` | At least 32 bytes. Generate with `openssl rand -base64 32` |
| `CORS_ORIGIN` | `https://somafund.vercel.app`. Use a comma-separated list for more than one origin. `http://localhost:5173` is always allowed |
| `PORT` | Set by Render. Leave it alone |

`SEED_OFFICER_PASSWORD` is only used when running the seed on your own machine (see below), so it does not need to be set on Render.

The API refuses to start if `DATABASE_URL` or `JWT_SECRET` is missing or too short, and the log says which one.

## First-time database setup

Migrations are applied automatically on every deploy. The seed (funds, devices and labs, and the officer account) is run once by hand from your own machine:

```
cd api
# put the production DATABASE_URL and a strong SEED_OFFICER_PASSWORD in api/.env
npx prisma db seed
```

**Warning:** the seed clears existing data. Run it on a fresh database, or when you really want a reset, and never after real people are using the app.

## Deploying changes

Merging to `main` triggers an automatic deploy. Watch the Render logs for "Nest application successfully started".

## Checking it works

```
curl https://somafund.onrender.com/health
curl https://somafund.onrender.com/funds
curl https://somafund.onrender.com/resources
```

The first request after idle time can take up to a minute (free plan cold start).

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| The web app says "Cannot reach the server" | The API is waking up, or `CORS_ORIGIN` does not exactly match the web app's address. Check with `curl -sI -H "Origin: https://somafund.vercel.app" https://somafund.onrender.com/funds`: the response must contain `access-control-allow-origin`. After changing an environment variable, wait for Render to restart |
| Boot fails with "Invalid environment" | A required variable is missing or too short. The message names it |
| `P1001` database error | The `DATABASE_URL` is wrong, or the Neon database is waking up. Retry after a minute |
| Everyone is signed out | `JWT_SECRET` was changed. That is expected: all existing sessions end |

## Security notes

- Secrets live only in Render's environment and in the local, git-ignored `api/.env`.
- Rotating the officer password: set a new `SEED_OFFICER_PASSWORD`, hash it, and update that one user row. Do not re-seed on a live database.
- Known and accepted: `npm audit` reports advisories in Prisma's command-line tooling. It runs only at build and deploy time, never while serving requests. The fix is a major Prisma upgrade, planned after the capstone, together with moving the `prisma` key in `package.json` to `prisma.config.ts`.
