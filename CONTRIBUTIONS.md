# Contributions

SomaFund was built by one person. There is no team to split the work across, so this file records exactly what was done and how.

## Hibis Mureithi (@gatimooo)

**Role:** sole developer, designer, tester and deployer.

**What I did**
- Designed the data model (funds, applications and their history, saved funds, devices and labs, bookings) and the rules for the application workflow and bookings
- Built the NestJS API: authentication and roles, the fund catalogue, applications, the saved shortlist, bookings, and the officer routes
- Built the React app with shadcn/ui: catalogue and search, sign in, apply, tracking, bookings with a day timeline, and the officer screens
- Wrote the unit and end-to-end tests, set up hosting on Render, Vercel and Neon, and wrote the documentation

**How I worked:** one feature branch per feature (11 pull requests so far), commits in small pieces, and a self-review comment on every pull request describing what I checked and the trade-offs.

## AI assistance

I used Claude (Anthropic) as an assistant throughout: planning the steps, drafting code and tests, and reviewing accessibility and security. I ran every command myself, tested the app in the browser, chose what to build, fixed the problems that came up, and set up and checked the live deployment. The interface follows design guidance from the impeccable skill, with shadcn/ui as the component library.
