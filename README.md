# SomaFund

SomaFund helps learners in Kenya find funding and borrow what they need to study. Learners browse a catalogue of funds (stipends, exam fees, device loans and lab access), apply, and follow each application to a decision. They can also book a loan laptop or a computer lab. Fund officers review applications and manage bookings.

It supports **SDG 4 (quality education)** and **SDG 10 (reduced inequalities)**.

## Live demo

| | |
|---|---|
| App | https://somafund.vercel.app |
| API | https://somafund.onrender.com/health (the API has no home page, so also try `/funds` or `/resources`) |

The API runs on a free hosting plan and sleeps when idle, so the first request can take up to a minute. The app shows a notice while it wakes up.

**Learner:** choose *Sign in*, then *Register*, and create an account.
**Fund officer:** a demo officer login is available to reviewers on request. It is not published here, because officers can cancel other people's bookings.

## Features

**For learners**
- Browse and search funds, filter by type, and show only funds that are open
- Save funds to a private shortlist
- Apply with a short reason (and an amount for money funds), then track every status change on a timeline
- Cancel an application, with a warning that you cannot re-apply
- Book a loan laptop or computer lab: pick a day, see what is free on a timeline, and book a slot. The form warns about clashes before you submit

**For fund officers**
- Review queue with filters (waiting, under review, to pay out) and counts
- Move applications through the legal next steps only. Rejecting requires a reason, and approving checks the award against the fund's limit and remaining budget
- See every booking with who made it, and cancel any booking

## Screenshots

| | |
|---|---|
| ![Fund catalogue](docs/screenshots/funds.png) | ![Apply form](docs/screenshots/apply.png) |
| ![Application timeline](docs/screenshots/tracking.png) | ![Booking a lab](docs/screenshots/bookings.png) |
| ![Officer review queue](docs/screenshots/review.png) | |

## Tech stack

| Part | Tools |
|---|---|
| API | NestJS, TypeScript, Prisma, PostgreSQL (Neon), Passport JWT, bcrypt, helmet, rate limiting, class-validator |
| Client | React (Vite, JavaScript), React Router, Tailwind CSS v4, shadcn/ui (Radix), lucide-react |
| Tests | Jest and Supertest |
| Hosting | Render (API), Vercel (client), Neon (database) |

## Project layout

```
api/      NestJS API: src/<feature>/ modules, prisma/ (schema, migrations, seed), test/ (e2e)
client/   React app: src/pages, src/components (shadcn/ui in components/ui)
docs/     Screenshots
```

Hosting details: [api/DEPLOYMENT.md](api/DEPLOYMENT.md) and [client/DEPLOYMENT.md](client/DEPLOYMENT.md).

## Run it locally

You need a current Node.js and a PostgreSQL database (a free Neon database works well).

**API**

```
cd api
npm install
cp .env.example .env        # then fill in DATABASE_URL, JWT_SECRET, SEED_OFFICER_PASSWORD
npx prisma migrate deploy   # create the tables
npx prisma db seed          # funds, devices, labs and the officer account
npm run start:dev           # http://localhost:3000
```

Generate a secret with `openssl rand -base64 32`. Seeding clears existing data, so only run it on a fresh database.

**Client**

```
cd client
npm install
cp .env.example .env.local  # VITE_API_URL=http://localhost:3000
npm run dev                 # http://localhost:5173
```

The officer account created by the seed is `officer@somafund.example`, with the password you set in `SEED_OFFICER_PASSWORD`.

## Tests

```
cd api
npm test            # unit tests: application and booking rules, env checks
npm run test:e2e    # end-to-end tests against the real HTTP layer, with an in-memory database
npm run lint
```

The tests focus on the riskiest logic: who may move an application to which status, the budget cap, one application per fund, double-booking, ownership (learners only ever see their own rows) and officer-only routes.

## How the important rules work

- **Applications** move `SUBMITTED` → `UNDER_REVIEW` → `APPROVED` → `DISBURSED` (or `REJECTED`, which needs a note; learners can cancel early). The server checks every move. Status and budget updates are conditional updates inside a transaction, so two officers cannot both win a race or overspend a fund.
- **Bookings** are open Monday to Saturday, 08:00 to 18:00 (Nairobi time), in 30-minute steps, from 30 minutes to 3 hours, up to 30 days ahead. A learner can hold 3 upcoming bookings and cannot be in two places at once. Back-to-back slots are allowed. The resource row is locked inside a transaction before the clash check, so two people cannot book the same slot.
- **Privacy:** the shared calendar shows slots as taken without saying who booked them. Learners get a 404 for anyone else's application or booking.

## API overview

| Access | Endpoints |
|---|---|
| Public | `GET /health`, `POST /auth/register`, `POST /auth/login`, `GET /funds`, `GET /funds/summary`, `GET /funds/:id`, `GET /resources` |
| Signed in | `GET /auth/me`, `GET /saved`, `PUT` and `DELETE /saved/:fundId`, `GET /bookings/calendar`, `GET /bookings/mine`, `PATCH /bookings/:id/cancel` |
| Learner | `POST /applications`, `GET /applications/mine`, `GET /applications/:id`, `PATCH /applications/:id/cancel`, `POST /bookings` |
| Officer | `GET /admin/applications`, `GET /admin/applications/:id`, `PATCH /admin/applications/:id/status`, `GET /admin/bookings`, `PATCH /admin/bookings/:id/cancel` |

## Security

Passwords are hashed with bcrypt and login takes the same time whether or not the email exists. Roles are read from the database on every request, and nobody can register as an officer. Request bodies reject unknown fields and have length limits. Login, registration and booking are rate limited. The API sends security headers and allows only the app's own origin (CORS). The site sends a strict Content-Security-Policy, and no secrets are stored in the repository.

## Accessibility and design

Large touch targets (44px), visible focus rings, text that never depends on colour alone, honest loading, empty and error states, and respect for reduced-motion settings. The UI uses shadcn/ui with a custom green theme and the Atkinson Hyperlegible font.
