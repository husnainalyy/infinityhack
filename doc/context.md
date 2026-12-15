# ShifaCare AI — Project Context & Development Tracker

> This document is the current source of truth for project progress.
>
> Read this file before implementing any new feature.
>
> Update it after completing every meaningful task.
>
> Never mark a feature as completed unless it has been implemented and tested.

---

# 1. Project Identity

**Project:** ShifaCare AI

**Description:** AI-powered clinic receptionist with chat and voice-based appointment management.

**Primary objective:** Allow patients to book, reschedule and cancel appointments through natural conversation.

**Channels:**

- Web AI chatbot.
- AI telephone receptionist using Vapi.

**Team size:** 2 registered members.

**Deployment:** Vercel.

**Repository:** [Add GitHub repository URL]

**Production URL:** [Add Vercel URL]

---

# 2. Team Responsibilities

## Developer 1 — UI, SaaS and Product Integration

**Responsible person:** Project owner

Responsibilities:

- Next.js architecture.
- UI/UX.
- Authentication screens.
- Patient dashboard.
- Reception dashboard.
- Chat interface.
- Appointment components.
- Supabase frontend integration.
- API integration.
- Responsive design.
- Vercel deployment.
- End-to-end integration.

## Developer 2 — AI, Automation and Backend

**Responsible person:** Shoaib

Responsibilities:

- AI assistant.
- LLM integration.
- Intent detection.
- Structured AI responses.
- Appointment tool calling.
- Backend appointment logic.
- Availability validation.
- Vapi voice receptionist.
- Webhooks.
- Call summaries.
- Conversation context.
- RAG integration.
- AI testing.

Both developers must agree on database schemas and API contracts before implementation.

---

# 3. Technology Stack

| Layer          | Technology                | Status  |
| -------------- | ------------------------- | ------- |
| Frontend       | Next.js 16                | Configured locally |
| Language       | TypeScript                | Configured locally |
| Styling        | Tailwind CSS 4            | Configured locally |
| UI Components  | shadcn/ui                 | Configured locally |
| Authentication | Supabase Auth             | Planned |
| Google Login   | Google OAuth              | Planned |
| Database       | Supabase PostgreSQL       | Planned |
| Vector Search  | pgvector                  | Planned |
| AI Model       | OpenRouter / selected LLM | Planned |
| Voice Agent    | Vapi                      | Planned |
| Email          | Supabase Auth Email       | Planned |
| Payments       | Stripe                    | Future  |
| Deployment     | Vercel                    | Planned |
| Validation     | Zod                       | Configured locally |

Update the status as each integration becomes operational.

---

# 4. Non-Negotiable Architecture Decisions

1. Chat and voice must share the same appointment backend.
2. Supabase is the single source of truth.
3. AI never directly writes appointment records.
4. Every appointment mutation requires confirmation.
5. Backend validates all requested dates and times.
6. Database prevents double bookings.
7. Patient identity comes from trusted authentication.
8. RAG is only for clinic knowledge and FAQs.
9. Live schedules come from PostgreSQL, not embeddings.
10. Patient data must remain isolated.
11. All critical appointment changes must be logged.
12. Demo reset must restore the exact initial dataset.

---

# 5. Fixed Clinic Configuration

**Clinic:** ShifaCare Family Clinic

**Location:** Islamabad, Pakistan

**Timezone:** Asia/Karachi

**Clinic date:** Tuesday, 15 December 2026

**Clinic time:** 09:00

Environment variable:

`CLINIC_TODAY=2026-12-15`

**Appointment duration:** 30 minutes.

**Closed:** Saturday and Sunday.

## Doctors

| Doctor           | Specialty         | Working days  | Working hours |
| ---------------- | ----------------- | ------------- | ------------- |
| Dr. Nadia Rehman | General Physician | Mon–Fri       | 10:00–13:00   |
| Dr. Kashif Mir   | Dentist           | Mon, Wed, Fri | 15:00–18:00   |
| Dr. Amna Farooq  | Paediatrician     | Tue, Thu      | 11:00–14:00   |

Never change these initial demo settings without updating the requirements and seed data.

---

# 6. Demo Accounts

| User          | Email                       | Role    | Initial status |
| ------------- | --------------------------- | ------- | -------------- |
| Reception     | reception@shifacare.example | Admin   | Pending        |
| Bilal Hassan  | bilal@shifacare.example     | Patient | Pending        |
| Usama Tariq   | usama@shifacare.example     | Patient | Pending        |
| Rabia Anwar   | rabia@shifacare.example     | Patient | Pending        |
| Hira Siddiqui | hira@shifacare.example      | Patient | Pending        |

**Password for all accounts:** `Demo123!`

Never change these credentials.

Do not require email verification for these accounts.

---

# 7. Initial Seed Appointments

These three records must exist in the initial database.

| Patient      | Doctor           | Appointment        | Status |
| ------------ | ---------------- | ------------------ | ------ |
| Bilal Hassan | Dr. Nadia Rehman | 17 Dec 2026, 11:00 | BOOKED |
| Usama Tariq  | Dr. Kashif Mir   | 16 Dec 2026, 16:00 | BOOKED |
| Rabia Anwar  | Dr. Amna Farooq  | 17 Dec 2026, 11:00 | BOOKED |

Hira Siddiqui starts without appointments.

**Reset demo data must restore exactly this state.**

---

# 8. Development Progress

Status definitions:

- `[ ]` Not started.
- `[~]` In progress.
- `[x]` Implemented and tested.
- `[!]` Blocked or needs fixing.

Do not mark something as completed just because code has been generated.

## Phase 1 — Project Foundation

- [x] Inspect repository structure.
- [x] Confirm Next.js setup.
- [x] Configure TypeScript.
- [x] Configure Tailwind CSS.
- [x] Configure shadcn/ui.
- [x] Install required dependencies.
- [x] Configure Supabase clients.
- [x] Create environment variable example.
- [x] Configure application layout.
- [x] Establish shared types.
- [x] Establish error-handling conventions.

## Phase 2 — Database and Supabase

- [ ] Create Supabase project.
- [ ] Configure PostgreSQL.
- [ ] Enable pgvector.
- [ ] Create profiles table.
- [ ] Create doctors table.
- [ ] Create doctor schedules table.
- [ ] Create appointments table.
- [ ] Create appointment proposals table.
- [ ] Create appointment change logs.
- [ ] Create conversations table.
- [ ] Create messages table.
- [ ] Create call logs table.
- [ ] Create clinic documents table.
- [ ] Create vector chunks table.
- [ ] Add indexes.
- [ ] Add double-booking constraint.
- [ ] Configure RLS.
- [ ] Write migration files.
- [ ] Write seed scripts.
- [ ] Implement demo reset.
- [ ] Verify seeded data.

## Phase 3 — Authentication

- [ ] Configure Supabase Auth.
- [ ] Implement email/password login.
- [ ] Seed demo authentication users.
- [ ] Create user profiles.
- [ ] Implement session persistence.
- [ ] Implement role-based routing.
- [ ] Implement patient authorization.
- [ ] Implement reception authorization.
- [ ] Implement logout.
- [ ] Test all demo credentials.
- [ ] Test unauthorized access.
- [ ] Configure Google OAuth.

## Phase 4 — Appointment Backend

- [ ] Implement doctor listing.
- [ ] Implement doctor details.
- [ ] Implement working schedule lookup.
- [ ] Implement availability calculation.
- [ ] Implement 30-minute slot validation.
- [ ] Implement date validation.
- [ ] Implement past-date rejection.
- [ ] Implement existing appointment lookup.
- [ ] Implement booking proposals.
- [ ] Implement rescheduling proposals.
- [ ] Implement cancellation proposals.
- [ ] Implement confirmation.
- [ ] Implement proposal rejection.
- [ ] Implement proposal expiration.
- [ ] Implement transactional booking.
- [ ] Implement double-booking prevention.
- [ ] Implement alternative slot suggestions.
- [ ] Implement change history.
- [ ] Test all critical backend operations.

## Phase 5 — Patient Frontend

- [ ] Login page.
- [ ] Patient dashboard.
- [ ] Patient profile.
- [ ] My appointments.
- [ ] Appointment details.
- [ ] Doctor information.
- [ ] AI chat interface.
- [ ] Chat loading states.
- [ ] Chat conversation history.
- [ ] Confirmation cards.
- [ ] Alternative slot cards.
- [ ] Booking success states.
- [ ] Error states.
- [ ] Responsive mobile design.

## Phase 6 — Reception Frontend

- [ ] Reception dashboard.
- [ ] Statistics.
- [ ] Appointment table.
- [ ] Calendar view.
- [ ] Doctor filters.
- [ ] Date filters.
- [ ] Status filters.
- [ ] Patient search.
- [ ] Appointment details.
- [ ] Change history.
- [ ] Conversation history.
- [ ] Call history.
- [ ] Reset demo data.
- [ ] Reception action logging.

## Phase 7 — AI Chatbot

- [ ] Create AI provider account.
- [ ] Generate API key.
- [ ] Select tool-calling model.
- [ ] Implement AI service.
- [ ] Write assistant instructions.
- [ ] Define supported intents.
- [ ] Implement structured output.
- [ ] Implement Zod validation.
- [ ] Implement backend tool calling.
- [ ] Implement conversation persistence.
- [ ] Implement pending-action context.
- [ ] Implement relative date understanding.
- [ ] Implement follow-up handling.
- [ ] Implement English support.
- [ ] Implement Roman Urdu support.
- [ ] Implement emergency detection.
- [ ] Implement AI fallback.
- [ ] Test booking through chat.
- [ ] Test rescheduling through chat.
- [ ] Test cancellation through chat.

## Phase 8 — Vapi Voice Agent

- [ ] Create Vapi account.
- [ ] Generate API key.
- [ ] Configure voice assistant.
- [ ] Configure voice and model.
- [ ] Define assistant instructions.
- [ ] Create shared tool definitions.
- [ ] Configure server webhook.
- [ ] Implement webhook authentication.
- [ ] Implement caller identity verification.
- [ ] Connect doctor listing.
- [ ] Connect availability checking.
- [ ] Connect booking proposal.
- [ ] Connect rescheduling proposal.
- [ ] Connect cancellation proposal.
- [ ] Connect confirmation.
- [ ] Implement spoken confirmation.
- [ ] Implement call logging.
- [ ] Implement call summaries.
- [ ] Implement failure handling.
- [ ] Test incoming calls.
- [ ] Test successful booking.
- [ ] Test rescheduling.
- [ ] Test cancellation.
- [ ] Test privacy restrictions.

## Phase 9 — RAG and Email

- [ ] Prepare clinic FAQ documents.
- [ ] Create document ingestion process.
- [ ] Configure embedding model.
- [ ] Implement chunking.
- [ ] Store embeddings.
- [ ] Implement vector similarity search.
- [ ] Integrate retrieved context into AI.
- [ ] Test FAQ accuracy.
- [ ] Configure email delivery.
- [ ] Implement appointment confirmation emails.
- [ ] Implement rescheduling notifications.
- [ ] Implement cancellation notifications.

## Phase 10 — Production and Testing

- [ ] Configure Vercel.
- [ ] Add production Supabase URL.
- [ ] Add production Supabase keys.
- [ ] Add production AI key.
- [ ] Configure Vapi credentials.
- [ ] Configure application URL.
- [ ] Configure Google OAuth redirect.
- [ ] Test production login.
- [ ] Test patient privacy.
- [ ] Test double booking.
- [ ] Test all appointment operations.
- [ ] Test chat and voice consistency.
- [ ] Test reset.
- [ ] Test mobile layout.
- [ ] Test error states.
- [ ] Test incognito access.
- [ ] Verify no secrets in GitHub.
- [ ] Prepare final demonstration.

---

# 9. API and Shared Backend Contract

Chat and Vapi must use the same business logic.

Shared service operations:

| Function                 | Purpose                                       |
| ------------------------ | --------------------------------------------- |
| listDoctors              | Retrieve doctors                              |
| getDoctorDetails         | Retrieve doctor information                   |
| getAvailableSlots        | Retrieve real free slots                      |
| getMyAppointments        | Retrieve authenticated patient's appointments |
| findAppointmentForChange | Identify target appointment                   |
| proposeBooking           | Create booking proposal                       |
| proposeReschedule        | Create rescheduling proposal                  |
| proposeCancellation      | Create cancellation proposal                  |
| confirmAction            | Commit confirmed action                       |
| rejectAction             | Reject proposal                               |
| getAlternativeSlots      | Find nearby alternatives                      |

All appointment-changing operations must follow:

`REQUEST → VALIDATE → PROPOSE → CONFIRM → EXECUTE → LOG`

---

# 10. Important Test Scenarios

- [ ] Bilal reschedules his appointment from Thursday to Friday.
- [ ] Reception sees the new appointment.
- [ ] The old slot becomes free.
- [ ] Hira attempts to book an occupied slot.
- [ ] The system rejects double booking.
- [ ] Hira receives real alternative slots.
- [ ] A Saturday booking is rejected.
- [ ] Dentist booking on Tuesday is rejected.
- [ ] An emergency request triggers 1122/ER guidance.
- [ ] Patient cannot retrieve another patient's appointments.
- [ ] Patient says no to confirmation and nothing changes.
- [ ] Patient says yes and the operation executes.
- [ ] Roman Urdu requests work.
- [ ] Voice and chat use the same appointment rules.
- [ ] Vapi cannot change an unverified patient's appointment.
- [ ] AI service failure does not corrupt appointment data.
- [ ] Refresh preserves all saved information.
- [ ] Reset restores the exact initial seed data.

---

# 11. Environment Variables Tracker

Never paste real secret values into this file.

| Variable                           | Purpose                                | Configured |
| ---------------------------------- | -------------------------------------- | ---------- |
| NEXT_PUBLIC_APP_URL                | Application URL                        | [ ]        |
| CLINIC_TODAY                       | Fixed demo date                        | [ ]        |
| CLINIC_TIMEZONE                    | Clinic timezone                        | [ ]        |
| NEXT_PUBLIC_SUPABASE_URL           | Supabase URL                           | [ ]        |
| NEXT_PUBLIC_SUPABASE_ANON_KEY      | Supabase public key                    | [ ]        |
| SUPABASE_SERVICE_ROLE_KEY          | Server-only admin key                  | [ ]        |
| OPENROUTER_API_KEY                 | LLM API key                            | [ ]        |
| OPENROUTER_MODEL                   | LLM model ID                           | [ ]        |
| GOOGLE_CLIENT_ID                   | Google OAuth                           | [ ]        |
| GOOGLE_CLIENT_SECRET               | Google OAuth                           | [ ]        |
| VAPI_API_KEY                       | Vapi server API key                    | [ ]        |
| VAPI_ASSISTANT_ID                  | Vapi assistant                         | [ ]        |
| VAPI_PHONE_NUMBER_ID               | Vapi phone number                      | [ ]        |
| VAPI_PUBLIC_KEY                    | Client-side Vapi integration if needed | [ ]        |
| VAPI_WEBHOOK_SECRET                | Custom webhook verification secret     | [ ]        |
| EMBEDDING_API_KEY                  | Embedding provider                     | [ ]        |
| EMBEDDING_MODEL                    | Embedding model                        | [ ]        |
| RESEND_API_KEY                     | Optional email provider                | [ ]        |
| EMAIL_FROM                         | Sender address                         | [ ]        |
| STRIPE_SECRET_KEY                  | Future billing                         | [ ]        |
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | Future billing                         | [ ]        |
| STRIPE_WEBHOOK_SECRET              | Future billing                         | [ ]        |
| SUPABASE_DB_URL                    | Optional migration connection          | [ ]        |

Some integrations use dashboard configuration rather than application environment variables. Mark those as configured only after verifying the actual integration.

---

# 12. Current Blockers

Keep this section updated.

| Blocker           | Owner | Status | Resolution |
| ----------------- | ----- | ------ | ---------- |
| None recorded yet | —     | —      | —          |

---

# 13. Architecture Decisions Log

Record important decisions here.

| Date        | Decision                                     | Reason                         |
| ----------- | -------------------------------------------- | ------------------------------ |
| 15 Dec 2026 | Shared appointment engine for chat and voice | One source of truth            |
| 15 Dec 2026 | Supabase PostgreSQL for appointments         | Transactional consistency      |
| 15 Dec 2026 | RAG only for clinic knowledge                | Live availability requires SQL |
| 15 Dec 2026 | Confirmation before appointment mutations    | Prevent unintended changes     |
| 15 Dec 2026 | Stripe deferred                              | Not required for clinic MVP    |
| 15 Dec 2026 | Landing and future UI follow `doc/design.md` | Keep the teal and navy tokens  |
| 15 Dec 2026 | One appointment service module for chat, voice, and reception | Stops a second booking engine |

Add new decisions instead of silently changing the architecture.

---

# 13b. Build Session Log (15 Dec 2026, Claude Code)

Live tracker for the full build. Update after every step so work survives a lost session.

Decisions this session:
- AI provider is **OpenAI** (not OpenRouter). Env: `OPENAI_API_KEY`, `OPENAI_MODEL`.
- The assistant is **Doccy**, an animated character (poses in `public/doccy/`).
- Three agents share one appointment engine: **Chat** (text), **Voice** ("Hey Doccy" in the browser), **Calling** (Vapi web call + phone).
- Landing page is owned by a teammate. Do not edit `components/landing/*` or `app/page.tsx`.

Progress:
- [x] Migration extended: doctor emails, `call` channel, proposal reason/channel, change-log actor role, call-log fields, atomic `confirm_appointment_proposal()` and `reception_cancel_appointment()`.
- [x] Doctor demo logins added to `lib/demo/dataset.ts`.
- [x] Pure rules `lib/appointments/rules.ts` + time helpers `lib/clinic/time.ts` + Roman Urdu dates. 13 unit tests pass.
- [ ] Appointment service (DB) — in progress
- [ ] Auth (login/logout/role routing)
- [ ] OpenAI agent + streaming chat route
- [ ] Doccy UI, chat, voice wake word
- [ ] Vapi calling
- [ ] Reception + doctor screens
- [ ] DB setup script, README, env list

# 14. Current Development State

**Overall status:** Phase 1 foundation is in the repo and verified locally. Supabase is not connected.

**Current phase:** Phase 2 — Database and Supabase.

**Last completed task:** Project foundation (Next.js app, shared types, Supabase client utilities, screen shells, API contracts).

**Current task:** Create the Supabase project and apply `supabase/migrations/20261215100000_init.sql`.

**Next task:** Seed the five demo accounts and the three opening appointments with `npm run seed`.

**Current known limitations:**

- No Supabase project is linked, so login, appointments, and demo reset cannot succeed yet.
- Appointment service functions validate input and then return `NOT_IMPLEMENTED`.
- Chat, voice, and reception data screens are shells. They do not read or write appointments.
- The landing page was rebuilt against `doc/design.md` and checked in the browser on 15 Dec 2026. Desktop and a 390px stack both render. Appointment copy comes from the demo seed.
- Google sign-in and the Vapi webhook are refused until their credentials and the real integrations exist.
- The migration and seed script have not been applied to a database.

---

# 15. Instructions for Claude Code / Cursor

Whenever you start a development session:

1. Read `doc/requirement.md`.
2. Read `doc/context.md`.
3. Read `doc/design.md` before any UI, layout, or styling work.
4. Inspect the existing repository.
5. Identify the current development phase.
6. Inspect existing implementations before writing code.
7. Identify incomplete functionality.
8. Work on the next logical task.
9. Do not duplicate existing working code.
10. Test your implementation.
11. Update `doc/context.md`.
12. Report exactly what was implemented.
13. Report what remains incomplete.
14. Identify any blockers.
15. Give the next recommended task.

At the end of every task, provide:

### Implementation Summary

What was actually implemented?

### Files Changed

Which files were created or modified?

### Verification

Which tests or manual checks passed?

### Remaining Work

What is still incomplete?

### Context Update

Which sections of `doc/context.md` were updated?

### Next Step

What is the next task in dependency order?

**Important:** Never claim completion based on generated code alone. Verify the actual application and database behaviour.

---

# 16. Final Product Direction

ShifaCare AI should evolve into a clinic receptionist SaaS platform.

The long-term differentiator is not simply having an AI chatbot or an AI telephone agent.

It is having one intelligent receptionist that can operate across multiple channels, understand the patient, retrieve accurate clinic information, manage appointments reliably, and keep the human reception team informed.

**One clinic. One intelligent receptionist. Chat and voice. One reliable appointment system.**
