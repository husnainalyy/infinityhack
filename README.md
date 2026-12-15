# ShifaCare AI

Clinic receptionist for ShifaCare Family Clinic. Chat and phone share one appointment service. Supabase is the source of truth.

Product docs: `doc/context.md`, `doc/requirement.md`, `doc/design.md`.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

The app shell runs without Supabase keys. Appointment routes return a clear error until the database and auth phases are connected.

`CLINIC_TODAY` defaults to `2026-12-15` and `CLINIC_TIMEZONE` defaults to `Asia/Karachi`.

## Checks

```bash
npm test
npm run lint
npm run build
```

## Demo data

Apply `supabase/migrations/20261215100000_init.sql`, fill in the Supabase keys, then:

```bash
npm run seed
```

That creates the five demo accounts and restores the three opening appointments. Password: `Demo123!`
