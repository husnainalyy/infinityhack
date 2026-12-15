# ShifaCare AI — Product Requirements & Technical Specification

**Product:** ShifaCare AI — Intelligent Clinic Receptionist  
**Product Type:** AI-powered Clinic Appointment Management SaaS  
**Primary Interfaces:** AI Chat + AI Voice Calling  
**Frontend:** Next.js + TypeScript  
**Backend:** Next.js Server Actions / Route Handlers  
**Database:** Supabase PostgreSQL  
**Authentication:** Supabase Auth (Email/Password + Google OAuth)  
**Vector Search:** Supabase pgvector  
**AI Calling:** Vapi  
**Payments:** Stripe (future SaaS billing; not part of the clinic booking MVP)  
**Email:** Supabase Auth Email  
**Deployment:** Vercel  
**Team:** Two registered developers

---

# 1. Product Vision

Build an intelligent clinic receptionist that allows patients to interact with a clinic through natural-language chat and voice calls.

Patients should be able to book, reschedule, cancel, and manage appointments without manually navigating complicated booking forms.

The AI receptionist should understand natural-language requests, retrieve actual information from the clinic database, check availability, suggest alternatives, explain clinic policies, and execute appointment changes only after explicit patient confirmation.

The system must provide the same appointment functionality through both channels:

1. Web-based AI chat.
2. AI-powered telephone conversations through Vapi.

Both interfaces must use the same backend business logic, database, validation rules, and appointment-management functions.

**Core product principle:**

The AI understands and communicates. The backend validates and executes.

Never allow an LLM or voice agent to directly decide that an appointment is booked, available, or cancelled without backend verification.

# 2. Main Objectives

1. Deliver a fully functional clinic appointment management system.
2. Provide a natural conversational booking experience.
3. Support both chat and telephone interactions.
4. Prevent double bookings through database-level constraints.
5. Require explicit confirmation before appointment mutations.
6. Provide an administrative reception dashboard.
7. Maintain complete appointment change history.
8. Protect patient data through authentication and authorization.
9. Support English and Roman Urdu requests.
10. Provide a scalable foundation for a multi-clinic SaaS product.

# 3. Project Scope and Priorities

## P0 — Mandatory working MVP

- Authentication and role management.
- Patient dashboard.
- Reception dashboard.
- Doctor directory.
- Doctor working hours.
- Appointment booking.
- Appointment rescheduling.
- Appointment cancellation.
- Availability checking.
- Double-booking prevention.
- Confirmation workflow.
- AI chatbot.
- Conversation persistence.
- Reception appointment management.
- Change history.
- Demo reset.
- Emergency detection.
- Privacy and access control.
- Live deployment.

## P1 — Important differentiators

- Vapi voice receptionist.
- Shared chat and voice appointment tools.
- English and Roman Urdu.
- Smart alternative appointment suggestions.
- AI call summaries.
- Conversation history for reception.
- Email appointment notifications.
- Receptionist handoff.
- Clinic FAQ knowledge base.

## P2 — Future product capabilities

- Multi-clinic SaaS.
- Stripe subscription billing.
- Multiple branches.
- Doctor-specific schedules.
- Waitlists.
- Automated reminders.
- No-show analytics.
- Appointment cancellation notifications.
- Advanced reporting.
- Custom clinic branding.
- Usage-based AI billing.

Do not sacrifice P0 functionality to implement P1 or P2.

# 4. Clinic Scenario and Fixed Demo Configuration

The demo clinic is:

**ShifaCare Family Clinic**

Location: Islamabad, Pakistan.

Timezone: Asia/Karachi.

## Fixed clinic date

The application must use:

`2026-12-15 09:00 Asia/Karachi`

Configure the date in one place:

`CLINIC_TODAY=2026-12-15`

Do not hardcode the date in multiple files.

Show the clinic date prominently in the application.

All relative date interpretation must use this configured date, not the computer's actual clock.

Expected date interpretation:

| Expression                  | Date                        |
| --------------------------- | --------------------------- |
| Today                       | Tuesday, 15 December 2026   |
| Tomorrow / Kal              | Wednesday, 16 December 2026 |
| Day after tomorrow / Parson | Thursday, 17 December 2026  |
| Friday                      | Friday, 18 December 2026    |
| Saturday                    | Saturday, 19 December 2026  |
| Next Monday                 | Monday, 21 December 2026    |
| Next Tuesday                | Tuesday, 22 December 2026   |

Saturday and Sunday are closed.

## Doctors and schedules

| Doctor           | Specialty         | Working days              | Hours       |
| ---------------- | ----------------- | ------------------------- | ----------- |
| Dr. Nadia Rehman | General Physician | Monday–Friday             | 10:00–13:00 |
| Dr. Kashif Mir   | Dentist           | Monday, Wednesday, Friday | 15:00–18:00 |
| Dr. Amna Farooq  | Paediatrician     | Tuesday, Thursday         | 11:00–14:00 |

Appointment duration: 30 minutes.

The last available slot must start 30 minutes before closing.

Use the clinic's timezone for all schedule calculations and display.

# 5. Demo Authentication and Seed Data

These accounts are mandatory and must work on the deployed production application.

Do not change their credentials.

| Email                       | Password | Role      |
| --------------------------- | -------- | --------- |
| reception@shifacare.example | Demo123! | Reception |
| bilal@shifacare.example     | Demo123! | Patient   |
| usama@shifacare.example     | Demo123! | Patient   |
| rabia@shifacare.example     | Demo123! | Patient   |
| hira@shifacare.example      | Demo123! | Patient   |

Optional doctor accounts:

- nadia@shifacare.example
- kashif@shifacare.example
- amna@shifacare.example

All demo users must be seeded with working Supabase Auth accounts and corresponding profile records.

Do not require email verification, OTP, CAPTCHA, or additional onboarding steps for demo accounts.

Google OAuth can be provided for normal users, but it must never interfere with demo email/password login.

## Exact initial appointments

All three appointments must initially have BOOKED status.

| Patient      | Doctor           | Date and time          |
| ------------ | ---------------- | ---------------------- |
| Bilal Hassan | Dr. Nadia Rehman | Thu 17 Dec 2026, 11:00 |
| Usama Tariq  | Dr. Kashif Mir   | Wed 16 Dec 2026, 16:00 |
| Rabia Anwar  | Dr. Amna Farooq  | Thu 17 Dec 2026, 11:00 |

Rabia's appointment is for her child.

Hira Siddiqui starts with no appointments.

The reception dashboard must contain a Reset Demo Data button.

Reset must:

1. Remove appointments created during testing.
2. Remove conversation records created during testing.
3. Remove pending appointment proposals.
4. Remove relevant demo audit history.
5. Restore exactly the three initial appointments.
6. Preserve all required demo authentication accounts.
7. Preserve doctor and clinic configuration.

Reset must be an authorized server-side operation and must not be exposed to patient accounts.

# 6. User Roles and Permissions

Implement role-based access control.

## Patient

Can:

- View personal profile.
- View personal appointments.
- Start a chat conversation.
- Communicate with the AI receptionist.
- Book appointments.
- Reschedule appointments.
- Cancel appointments.
- View appointment history.
- View own conversation history.
- Receive booking notifications.
- Use the voice receptionist.

Cannot:

- View other patients.
- View all clinic appointments.
- Access reception functions.
- Reset demo data.
- Modify doctor schedules.
- View other patients' call transcripts.

## Reception / Admin

Can:

- View all appointments.
- Search patients.
- Filter appointments by doctor.
- Filter appointments by date.
- View patient details necessary for reception.
- View appointment status.
- View appointment change history.
- View AI conversation summaries.
- View call logs.
- Manage appointments manually.
- Manage doctor schedules.
- View available slots.
- Reset demo data.
- View booking and cancellation statistics.

Reception actions must also be logged.

## Doctor (optional)

Can:

- View assigned appointments.
- View relevant patient booking information.
- View their working schedule.

Doctor accounts are optional for the initial judging MVP.

# 7. Application Screens

## 7.1 Authentication

Create:

- Login page.
- Email/password authentication.
- Google OAuth option.
- Logout.
- Protected routes.
- Role-based redirection.
- Session persistence.

Redirect patients to `/dashboard`.

Redirect reception to `/reception`.

Do not expose service-role credentials in frontend code.

## 7.2 Patient Dashboard

The patient dashboard should contain:

### Main navigation

- Dashboard
- AI Assistant
- My Appointments
- Call Assistant
- Profile

### Dashboard overview

Display:

- Welcome message.
- Current clinic date.
- Next appointment.
- Total upcoming appointments.
- Appointment status.
- Quick booking action.

### My Appointments

Show:

- Doctor name.
- Specialty.
- Date.
- Time.
- Status.
- Appointment reason.
- Booking channel.

Actions:

- View details.
- Reschedule.
- Cancel.

Update the dashboard immediately after successful booking changes.

## 7.3 AI Chat Interface

This is a core product screen.

The chat must support natural-language interactions.

Examples:

- Book me with the dentist on Wednesday at 4.
- I want to see Dr. Nadia tomorrow.
- Move my appointment to Friday.
- Cancel my appointment.
- What doctors are available today?
- Show me the earliest available slot.
- Do you have any appointments after 11?
- Parson busy hoon, Friday kar do.
- Mujhe dentist ka appointment chahiye.

The assistant must maintain conversational context.

Example:

Patient: I want to book a dentist appointment.

AI: Dr. Kashif is available on Wednesday and Friday. Which day works for you?

Patient: Friday.

AI: What time would you prefer?

Patient: 4 PM.

AI: Friday, 18 December 2026 at 16:00 is available. Would you like me to book it?

Patient: Yes.

AI: Your appointment has been confirmed.

The assistant must not ask for information that is already available in the conversation or authenticated patient profile.

### Chat interface features

- Streaming responses where practical.
- Loading/progress indicators.
- Message timestamps.
- Conversation persistence.
- New conversation.
- Confirmation cards.
- Appointment detail cards.
- Alternative slot suggestions.
- Error messages.
- Retry support.
- Scroll-to-latest-message.
- Clear pending action indicators.

Use explicit message states:

- Thinking.
- Checking availability.
- Waiting for confirmation.
- Booking.
- Rescheduling.
- Cancelling.
- Completed.
- Failed.

Do not show a generic blank loading screen.

## 7.4 Reception Dashboard

The reception dashboard is a major judging screen.

Display:

- Total appointments.
- Today's appointments.
- Upcoming appointments.
- Cancelled appointments.
- Total patients.
- Doctor-wise appointment count.

Provide table and/or calendar views.

Appointment table columns:

- Patient.
- Doctor.
- Specialty.
- Appointment date.
- Appointment time.
- Status.
- Booking channel.
- Created date.
- Actions.

Filters:

- Doctor.
- Date.
- Status.
- Patient.
- Booking channel.

Additional sections:

- Recent appointment changes.
- Recent AI conversations.
- Recent voice calls.
- AI-generated call summaries.

Include the mandatory Reset Demo Data button.

## 7.5 Doctor Management

Display:

- Doctor name.
- Specialty.
- Working days.
- Start time.
- End time.
- Appointment duration.
- Active/inactive status.

Allow authorized reception users to update schedules in the future.

For the judging MVP, the three seeded doctor schedules must remain correct.

# 8. Appointment Management Engine

This is the most important backend module.

Create a shared appointment service independent of whether the request originated from chat, voice, or reception.

## Required functions

- `list_doctors()`
- `get_doctor_details(doctor_id)`
- `get_available_slots(doctor_id, date)`
- `get_my_appointments()`
- `get_appointment_details(appointment_id)`
- `find_appointment_for_change()`
- `propose_booking(...)`
- `propose_reschedule(...)`
- `propose_cancellation(...)`
- `confirm_appointment_action(proposal_id)`
- `reject_appointment_action(proposal_id)`
- `get_nearest_available_slots(...)`

All patient operations must obtain the authenticated user ID from the verified session or trusted voice-call identity mapping.

Never accept a patient ID or patient name supplied by the LLM as proof of identity.

## Booking rules

Before offering a slot, verify:

1. Doctor exists.
2. Doctor is active.
3. Doctor works on the requested day.
4. Clinic is open.
5. Requested time is within working hours.
6. Requested time is aligned to a 30-minute slot.
7. Requested date is not in the past.
8. Slot is not already booked.
9. Authenticated patient is authorized to book.

Before confirming, repeat all critical validations.

Use a database transaction or atomic database function to prevent race conditions.

## Double-booking protection

The database must enforce uniqueness for an active appointment's doctor and start time.

A normal application-level availability check is not enough because two patients may confirm simultaneously.

Use a suitable PostgreSQL partial unique index or equivalent transactional constraint.

The database must be the final authority.

## Confirmation workflow

Never write a booking immediately after an AI proposal.

Use a pending proposal.

Example:

1. Patient requests Friday at 11.
2. AI identifies the doctor and date.
3. Backend checks availability.
4. Backend creates a proposal.
5. AI displays a confirmation card.
6. Patient confirms.
7. Backend rechecks availability.
8. Backend performs the booking transaction.
9. Backend creates an audit log.
10. Frontend updates the appointment list.

If the patient rejects the proposal, nothing changes.

Proposals must expire after a configurable period and must be bound to the correct user and conversation.

For voice calls, a clear spoken confirmation is required.

Do not interpret silence, unrelated speech, or ambiguous responses as confirmation.

## Rescheduling

- Find the correct existing appointment.
- Confirm which appointment is being changed if there are multiple possibilities.
- Preserve the old appointment until confirmation.
- Verify the new slot.
- Recheck availability at commit time.
- Update the appointment atomically.
- Free the old slot.
- Create a change-history entry.

## Cancellation

- Identify the correct appointment.
- Explain which appointment will be cancelled.
- Ask for explicit confirmation.
- Update status to CANCELLED.
- Free the slot.
- Record the cancellation.
- Update reception and patient views.

## Alternative slots

When a slot is unavailable:

- Do not invent alternatives.
- Query the actual database.
- Offer the nearest valid slots.
- Prefer the same doctor.
- Prefer nearby dates and times.
- Respect the doctor's working schedule.
- Ask the patient to choose.
- Create a proposal only after the patient selects a valid alternative.

# 9. AI Assistant Architecture

The AI must be a conversational orchestrator, not a replacement for backend business logic.

## AI responsibilities

- Understand natural-language requests.
- Identify intent.
- Extract doctor, date, time and appointment context.
- Resolve relative dates.
- Handle follow-up messages.
- Ask for missing information.
- Call backend functions.
- Explain availability results.
- Generate natural conversational responses.
- Present confirmation requests.
- Handle English and Roman Urdu.
- Detect emergency language.
- Answer clinic FAQ questions using approved knowledge.

## Supported intents

- `BOOK_APPOINTMENT`
- `RESCHEDULE_APPOINTMENT`
- `CANCEL_APPOINTMENT`
- `CHECK_AVAILABILITY`
- `LIST_DOCTORS`
- `GET_MY_APPOINTMENTS`
- `CLINIC_INFORMATION`
- `EMERGENCY`
- `UNKNOWN`

Use structured AI output and validate it with a schema such as Zod.

The AI should return structured intent data rather than executing database mutations through generated SQL.

## Conversation context

Persist:

- Conversation ID.
- Authenticated patient ID.
- Message history.
- Detected intent.
- Extracted entities.
- Pending proposal ID.
- Current conversation state.
- Channel.
- Created and updated timestamps.

The conversation must understand short follow-ups.

Examples:

- Yes.
- No.
- Same time.
- Make it 11:30.
- Friday instead.
- Cancel that.
- The earlier one.

Follow-ups must be linked to the active conversation and pending proposal.

Do not reuse expired proposals or execute actions from unrelated conversations.

# 10. AI Voice Receptionist — Vapi

Implement a telephone-based AI receptionist using Vapi.

The voice assistant should have the same appointment-management capabilities as the chat assistant.

## Voice capabilities

- Answer incoming calls.
- Introduce itself as ShifaCare's AI receptionist.
- Understand appointment requests.
- Identify the doctor's specialty.
- Check actual doctor schedules.
- Offer available slots.
- Book appointments.
- Reschedule appointments.
- Cancel appointments.
- Answer clinic FAQs.
- Understand English.
- Understand Roman Urdu where supported by the selected voice/model.
- Confirm appointment details verbally.
- Provide a call summary.

## Shared tools

The Vapi assistant must access the same shared backend functions:

- `list_doctors`
- `get_available_slots`
- `get_my_appointments`
- `propose_booking`
- `propose_reschedule`
- `propose_cancellation`
- `confirm_appointment_action`
- `reject_appointment_action`

Do not create a second appointment engine specifically for voice.

## Voice identity and privacy

A telephone caller must not be able to access another patient's appointments by simply saying their name.

Implement a trusted identity verification mechanism before exposing or changing private appointment information.

For the MVP, the safest approach is to:

- Support anonymous general clinic questions.
- Allow public schedule inquiries.
- Use a verified patient account or trusted phone-number mapping for private appointment operations.
- Require additional verification for sensitive operations where necessary.

If caller identity cannot be verified, offer a secure web login or reception handoff.

## Voice confirmation

Example:

AI: I found your appointment with Dr. Nadia on Thursday, 17 December at 11 AM. I can move it to Friday, 18 December at 11 AM. Would you like me to confirm this change?

Patient: Yes, please.

AI: Your appointment has been successfully rescheduled.

Only after a clear confirmation should the backend commit the operation.

## Call lifecycle

Track:

- Call ID.
- Caller identity or verification status.
- Patient ID when verified.
- Call start time.
- Call end time.
- Call status.
- Transcript, subject to privacy policy.
- Call summary.
- Appointment actions.
- Errors.
- Booking outcome.

## Voice error handling

If Vapi fails:

- Do not claim that an appointment was booked.
- Preserve the last known valid appointment state.
- Inform the user that the call service is unavailable.
- Provide the web chat alternative.
- Log the error for reception.

# 11. RAG and Clinic Knowledge Base

Use Supabase pgvector for clinic information retrieval.

RAG should answer information questions, not determine live appointment availability.

## Knowledge base content

- Clinic location.
- Opening hours.
- Doctor specialties.
- Doctor profiles.
- Appointment policies.
- Cancellation policies.
- Rescheduling policies.
- Clinic FAQs.
- General contact information.
- Emergency instructions.

## RAG workflow

1. Store approved clinic documents.
2. Split documents into meaningful chunks.
3. Generate embeddings.
4. Save embeddings in Supabase using pgvector.
5. Search relevant chunks.
6. Pass retrieved content to the AI.
7. Generate an answer based on the retrieved information.

Do not use vector similarity as a substitute for exact doctor schedule queries.

Doctor schedules and appointment availability must come directly from PostgreSQL.

If no relevant knowledge is found, the AI must say it does not have the information rather than inventing a clinic policy.

# 12. Emergency Handling and Medical Safety

This product is an appointment assistant, not a medical diagnosis system.

The AI must never:

- Diagnose medical conditions.
- Prescribe medication.
- Suggest medicine names or doses.
- Tell patients to ignore emergency symptoms.
- Delay emergency care to complete a booking.

For severe symptoms such as chest pain or breathing difficulty:

- Stop the normal appointment workflow.
- Tell the patient to call 1122 or go to the nearest emergency department immediately.
- Do not attempt to schedule a routine appointment as a substitute for emergency care.

This check must exist across chat and voice.

# 13. Database Architecture

Use Supabase PostgreSQL.

Suggested tables:

## `profiles`

- id (references auth.users)
- full_name
- email
- phone
- role
- created_at
- updated_at

Roles:

- patient
- reception
- doctor

## `doctors`

- id
- full_name
- specialty
- description
- is_active
- created_at

## `doctor_schedules`

- id
- doctor_id
- day_of_week
- start_time
- end_time
- slot_duration_minutes
- is_active

## `appointments`

- id
- patient_id
- doctor_id
- appointment_start
- appointment_end
- status
- reason
- booking_channel
- created_at
- updated_at

Statuses:

- BOOKED
- CANCELLED

## `appointment_proposals`

- id
- patient_id
- conversation_id
- action_type
- appointment_id
- proposed_doctor_id
- proposed_start
- proposed_end
- status
- expires_at
- created_at

Proposal statuses:

- PENDING
- CONFIRMED
- REJECTED
- EXPIRED
- FAILED

## `appointment_change_logs`

- id
- appointment_id
- action
- old_start
- new_start
- changed_by
- channel
- created_at

## `conversations`

- id
- patient_id
- channel
- status
- context
- created_at
- updated_at

## `messages`

- id
- conversation_id
- sender
- content
- metadata
- created_at

## `call_logs`

- id
- vapi_call_id
- patient_id
- caller_phone
- verification_status
- status
- started_at
- ended_at
- transcript
- summary
- appointment_outcome
- created_at

## `clinic_documents`

- id
- title
- content
- metadata
- created_at

## `clinic_document_chunks`

- id
- document_id
- content
- embedding
- metadata
- created_at

Enable the pgvector extension for embeddings.

Use migrations for all schema changes.

# 14. Database Security and RLS

Enable Row Level Security on all patient-related tables.

Policies must enforce:

- Patients can read only their own profiles and appointments.
- Patients can access only their own conversations and messages.
- Patients cannot access other patients' call records.
- Reception can access authorized clinic-wide records.
- Doctors can access assigned appointments only if doctor access is implemented.
- Unauthenticated users cannot access private patient information.
- Patients cannot update their role.
- Patients cannot create arbitrary appointment change logs.
- Patients cannot execute demo reset operations.

Use server-side authorization for every sensitive action.

The Supabase service-role key must never be exposed in browser code.

Never trust user IDs, roles, appointment IDs, or confirmation statuses supplied by the AI without validating them against the authenticated session and database.

# 15. Shared API Architecture

Use Next.js Route Handlers or Server Actions.

Keep business logic in reusable service modules.

Suggested API routes:

### Authentication

Supabase Auth handles login and session management.

### Doctors

- `GET /api/doctors`
- `GET /api/doctors/[id]`
- `GET /api/doctors/[id]/availability`

### Appointments

- `GET /api/appointments`
- `POST /api/appointments/proposals`
- `GET /api/appointments/proposals/[id]`
- `POST /api/appointments/proposals/[id]/confirm`
- `POST /api/appointments/proposals/[id]/reject`

### AI

- `POST /api/ai/chat`
- `GET /api/ai/conversations`
- `GET /api/ai/conversations/[id]`

### Vapi

- `POST /api/vapi/webhook`

### Reception

- `GET /api/reception/appointments`
- `GET /api/reception/analytics`
- `GET /api/reception/change-logs`
- `GET /api/reception/calls`
- `POST /api/reception/reset-demo`

These are suggested API contracts. The implementation may consolidate endpoints if that makes the system simpler, but must preserve the separation of concerns.

# 16. Email Notifications

Use Supabase Auth email for authentication-related emails.

For appointment notifications, implement a notification service.

Potential events:

- Appointment confirmed.
- Appointment rescheduled.
- Appointment cancelled.
- Appointment reminder.
- Failed appointment operation.

The initial MVP should prioritize reliable booking over a complex notification system.

Do not add mandatory email verification to demo accounts.

Supabase Auth SMTP settings must be configured in the Supabase dashboard if custom email delivery is required.

# 17. Stripe and SaaS Billing

Stripe is part of the future commercial SaaS architecture, not the immediate clinic-booking challenge requirements.

Do not introduce payment steps into patient appointment booking.

Future functionality:

- Clinic subscription plans.
- Monthly and yearly billing.
- Free trial.
- Stripe Checkout.
- Subscription management.
- Webhook-based subscription status.
- Usage limits.
- AI call usage billing.

Keep the future billing architecture separate from appointment transactions.

Do not make the appointment system depend on Stripe.

# 18. Frontend Design Requirements

The design must feel like a professional healthcare SaaS application.

Visual direction:

- Clean, modern and trustworthy.
- White and light neutral surfaces.
- Dark navy or deep blue typography.
- Subtle healthcare-inspired accent colors.
- Clear status indicators.
- Consistent spacing.
- Professional typography.
- Responsive layouts.
- Accessible contrast.
- Clear form validation.
- Polished loading and empty states.

Avoid:

- Generic AI-purple gradients.
- Excessive glassmorphism.
- Unnecessary animations.
- Excessive decorative elements.
- Cluttered dashboards.
- Overly complicated navigation.

Use a consistent design system.

Suggested components:

- Sidebar.
- Header.
- Stat cards.
- Appointment table.
- Calendar.
- Doctor cards.
- Chat bubbles.
- Confirmation cards.
- Status badges.
- Loading indicators.
- Toast notifications.
- Dialogs.
- Empty states.
- Search and filter components.

Prioritize desktop reception usability and mobile patient usability.

# 19. Error Handling

All external services can fail.

Handle:

- LLM unavailable.
- LLM rate limits.
- Invalid AI output.
- Supabase connection errors.
- Authentication expiry.
- Vapi service errors.
- Invalid webhook requests.
- Database constraint violations.
- Concurrent booking attempts.
- Expired proposals.
- Invalid appointment dates.
- Unauthorized access.

Use structured error responses.

Never return a success response when the database transaction fails.

Never tell a patient that a booking is complete until the database confirms it.

Log technical errors without exposing secrets or sensitive patient information.

# 20. Environment Variables

Create `.env.example` with placeholders only.

Never commit real credentials.

## Required for the core MVP

```env
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
CLINIC_TODAY=2026-12-15
CLINIC_TIMEZONE=Asia/Karachi

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI provider
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
```

The Supabase publishable key may be used instead of the legacy anon key if the project uses the newer key format. Use the actual key type supported by the installed Supabase SDK.

## Optional Google OAuth

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Configure the Google provider, redirect URLs and OAuth credentials in Supabase Auth as well. These variables are only needed in the application if its implementation directly consumes them.

## Vapi voice integration

```env
VAPI_API_KEY=
VAPI_ASSISTANT_ID=
VAPI_PHONE_NUMBER_ID=
VAPI_PUBLIC_KEY=
VAPI_WEBHOOK_SECRET=
```

`VAPI_PUBLIC_KEY` is only needed if the chosen client-side Vapi integration requires it.

`VAPI_WEBHOOK_SECRET` represents an application-configured verification secret if using a custom verification header. Implement the actual Vapi webhook authentication mechanism supported by the selected integration.

## RAG and embeddings

```env
EMBEDDING_API_KEY=
EMBEDDING_MODEL=
```

If using a dedicated OpenAI embedding model, use:

```env
OPENAI_API_KEY=
OPENAI_EMBEDDING_MODEL=
```

Do not configure multiple providers unnecessarily.

## Optional email service

```env
RESEND_API_KEY=
EMAIL_FROM=
```

Only required if using a separate email provider rather than Supabase's configured SMTP delivery.

## Future Stripe integration

```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

These are not required for the appointment MVP.

## Optional database migration connection

```env
SUPABASE_DB_URL=
```

Use only in secure server-side migration tooling.

Do not prefix server secrets with `NEXT_PUBLIC_`.

# 21. Testing and Acceptance Criteria

The system is not complete merely because the UI renders.

Every workflow must be tested against actual database state.

## Test 1 — Patient login

- Bilal can log in.
- Usama can log in.
- Rabia can log in.
- Hira can log in.
- Reception can log in.
- Every account receives the correct role.
- No extra verification step is required.

## Test 2 — Existing appointment

- Bilal sees his appointment with Dr. Nadia.
- Usama sees his appointment with Dr. Kashif.
- Rabia sees her appointment with Dr. Amna.
- Hira sees an empty appointment state.
- No patient can see another patient's appointment.

## Test 3 — Booking

- Hira requests an available slot.
- The AI checks the database.
- The AI offers an actual slot.
- The patient receives a confirmation request.
- No booking occurs before confirmation.
- After confirmation, the appointment is saved.
- The reception dashboard reflects the change.

## Test 4 — Rescheduling

- Bilal asks to move his appointment from Thursday to Friday.
- The assistant identifies his correct appointment.
- The assistant checks Friday availability.
- The assistant displays old and new details.
- Nothing changes before confirmation.
- Confirming updates the appointment.
- The old slot becomes available.
- A change-history entry is created.

## Test 5 — Double booking

- Hira requests an already occupied slot.
- The backend rejects it.
- The assistant offers genuine alternatives.
- No duplicate appointment is created.
- Selecting an alternative and confirming works.

## Test 6 — Cancellation

- Patient selects an existing appointment.
- Assistant explains which appointment will be cancelled.
- Assistant requests confirmation.
- Cancellation only happens after confirmation.
- The old slot becomes free.
- History is updated.

## Test 7 — Edge cases

- Booking on Saturday is rejected.
- Booking on Sunday is rejected.
- Booking outside doctor hours is rejected.
- Booking with the wrong doctor schedule is rejected.
- Booking in the past is rejected.
- Invalid slot increments are rejected.
- Severe emergency symptoms trigger emergency guidance.
- Privacy override requests are rejected.

## Test 8 — Voice

- Vapi can access shared doctor information.
- Vapi checks actual availability.
- Vapi understands appointment requests.
- Vapi asks for confirmation.
- Vapi cannot commit an appointment before confirmation.
- Vapi cannot access unverified patients' private data.
- Vapi creates the same database appointment as chat.
- Call summaries are visible to authorized reception users.

## Test 9 — Persistence and reset

- Refresh does not delete appointments.
- Refresh does not delete conversation history.
- Reset restores exactly three initial appointments.
- Reset removes test-generated chats and proposals.
- Demo accounts remain usable.

## Test 10 — Deployment

- Vercel production URL works.
- Demo logins work in incognito.
- Mobile view works.
- Supabase RLS is active.
- Environment variables are configured.
- No secrets exist in the public repository.

# 22. Implementation Order

Build the product in this exact dependency order.

### Phase 1 — Project foundation

1. Inspect the existing repository.
2. Confirm Next.js and TypeScript setup.
3. Configure the project structure.
4. Install necessary dependencies.
5. Configure Supabase client and server utilities.
6. Create `.env.example`.
7. Connect Supabase.
8. Configure migrations.
9. Establish shared types.
10. Establish error-handling conventions.

### Phase 2 — Database

1. Create profiles.
2. Create doctors.
3. Create doctor schedules.
4. Create appointments.
5. Create appointment proposals.
6. Create appointment change logs.
7. Create conversations.
8. Create messages.
9. Create call logs.
10. Configure indexes and constraints.
11. Enable RLS.
12. Write seed scripts.
13. Test demo reset.

### Phase 3 — Authentication and authorization

1. Implement Supabase authentication.
2. Seed exact demo users.
3. Implement session handling.
4. Implement role-based access.
5. Implement protected routes.
6. Implement logout.
7. Test patient/reception isolation.
8. Configure optional Google OAuth.

### Phase 4 — Appointment engine

1. Doctor listing.
2. Doctor schedule retrieval.
3. Availability calculation.
4. Existing appointment lookup.
5. Booking proposal.
6. Rescheduling proposal.
7. Cancellation proposal.
8. Confirmation.
9. Rejection.
10. Atomic database validation.
11. Alternative slot suggestions.
12. Change logging.
13. Unit and integration testing.

### Phase 5 — Frontend

1. Authentication pages.
2. Patient dashboard.
3. Appointment panel.
4. Doctor selection.
5. Chat interface.
6. Confirmation cards.
7. Reception dashboard.
8. Appointment table.
9. Filters.
10. Change history.
11. Responsive layouts.

### Phase 6 — AI chatbot

1. Configure LLM provider.
2. Create assistant instructions.
3. Define supported intents.
4. Implement structured output.
5. Validate AI responses.
6. Implement tool calling.
7. Connect appointment functions.
8. Implement conversation context.
9. Implement relative date handling.
10. Implement Roman Urdu support.
11. Implement emergency handling.
12. Implement AI failure handling.
13. Test complete booking workflows.

### Phase 7 — Voice receptionist

1. Create Vapi account.
2. Configure assistant.
3. Configure voice and language.
4. Define shared tools.
5. Implement secure webhook integration.
6. Implement caller identity verification.
7. Implement voice booking.
8. Implement voice rescheduling.
9. Implement voice cancellation.
10. Implement explicit spoken confirmation.
11. Implement call summaries.
12. Test actual calls.

### Phase 8 — RAG and notifications

1. Create knowledge base.
2. Enable pgvector.
3. Configure embeddings.
4. Implement document chunking.
5. Implement semantic retrieval.
6. Integrate clinic FAQ answers.
7. Configure email delivery.
8. Implement appointment notifications.

### Phase 9 — Quality and deployment

1. Test every mandatory judge scenario.
2. Test patient data isolation.
3. Test concurrent bookings.
4. Test failed AI requests.
5. Test failed Vapi requests.
6. Test database persistence.
7. Test reset functionality.
8. Configure production environment variables.
9. Deploy on Vercel.
10. Test production demo credentials.
11. Test on mobile data.
12. Prepare the demo.

# 23. Development Rules for Claude Code / Cursor

Follow these rules throughout development.

1. Inspect the existing repository before modifying files.
2. Never assume that a feature is implemented just because its UI exists.
3. Never create duplicate business logic for chat and voice.
4. Keep business logic separate from presentation.
5. Use TypeScript strictly.
6. Use Zod for runtime input validation.
7. Use reusable components.
8. Keep database access in appropriate server-side modules.
9. Never expose service-role keys.
10. Never bypass RLS for convenience.
11. Never trust AI-generated patient IDs.
12. Never execute appointment mutations without explicit confirmation.
13. Never use fake availability or hardcoded AI responses.
14. Use actual database records for all booking operations.
15. Write tests for critical booking logic.
16. Update `doc/context.md` whenever a task is completed.
17. Update `doc/context.md` whenever an architectural decision changes.
18. Do not mark incomplete functionality as completed.
19. Work phase by phase.
20. Do not rewrite working modules unnecessarily.
21. Before introducing a dependency, check whether an existing package already handles the requirement.
22. Keep the application deployable throughout development.

# 24. Definition of Done

The MVP is considered complete when:

- All mandatory accounts work.
- Seed data is correct.
- The fixed clinic date is correct.
- Patient data is isolated.
- Chat can book appointments.
- Chat can reschedule appointments.
- Chat can cancel appointments.
- Booking confirmation is enforced.
- Double bookings are impossible.
- Reception sees all changes.
- Reset works.
- Emergency requests are handled safely.
- The live Vercel deployment works.

The voice-enhanced product is complete when the Vapi agent can perform those same appointment operations through a verified telephone interaction using the same backend.

**Final product principle: One clinic, one appointment engine, one source of truth, two communication channels.**
