-- ShifaCare initial schema.
-- Apply with the Supabase SQL editor or the CLI. Do not mark the database
-- phase complete until this migration has been applied and the seed verified.

create extension if not exists pgcrypto;
create extension if not exists vector;

create type public.user_role as enum ('patient', 'reception', 'doctor');
create type public.appointment_status as enum ('BOOKED', 'CANCELLED');
create type public.booking_channel as enum ('chat', 'voice', 'call', 'reception');
create type public.proposal_action as enum ('BOOK', 'RESCHEDULE', 'CANCEL');
create type public.proposal_status as enum ('PENDING', 'CONFIRMED', 'REJECTED', 'EXPIRED', 'FAILED');
create type public.conversation_channel as enum ('chat', 'voice');
create type public.conversation_status as enum ('active', 'closed');
create type public.message_sender as enum ('patient', 'assistant', 'system');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role public.user_role not null default 'patient',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  specialty text not null,
  email text unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.doctor_schedules (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_duration_minutes smallint not null default 30 check (slot_duration_minutes > 0),
  is_active boolean not null default true,
  check (end_time > start_time)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid references public.profiles (id),
  channel public.conversation_channel not null,
  status public.conversation_status not null default 'active',
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id),
  doctor_id uuid not null references public.doctors (id),
  appointment_start timestamptz not null,
  appointment_end timestamptz not null,
  status public.appointment_status not null default 'BOOKED',
  reason text,
  booking_channel public.booking_channel not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (appointment_end > appointment_start)
);

create unique index appointments_no_double_booking
  on public.appointments (doctor_id, appointment_start)
  where status = 'BOOKED';

create index appointments_patient_start_idx
  on public.appointments (patient_id, appointment_start);

create table public.appointment_proposals (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id),
  conversation_id uuid references public.conversations (id),
  action_type public.proposal_action not null,
  appointment_id uuid references public.appointments (id),
  proposed_doctor_id uuid references public.doctors (id),
  proposed_start timestamptz,
  proposed_end timestamptz,
  reason text,
  channel public.booking_channel not null default 'chat',
  status public.proposal_status not null default 'PENDING',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index appointment_proposals_patient_status_idx
  on public.appointment_proposals (patient_id, status);

create table public.appointment_change_logs (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id),
  action text not null,
  old_start timestamptz,
  new_start timestamptz,
  changed_by uuid references public.profiles (id),
  actor_role text not null default 'patient',
  channel public.booking_channel not null,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender public.message_sender not null,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

create table public.call_logs (
  id uuid primary key default gen_random_uuid(),
  vapi_call_id text unique,
  call_type text,
  patient_id uuid references public.profiles (id),
  caller_phone text,
  verification_status text not null default 'unverified',
  status text not null,
  started_at timestamptz,
  ended_at timestamptz,
  transcript text,
  summary text,
  appointment_outcome text,
  ended_reason text,
  created_at timestamptz not null default now()
);

create table public.clinic_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.clinic_document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.clinic_documents (id) on delete cascade,
  content text not null,
  embedding vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index clinic_document_chunks_embedding_idx
  on public.clinic_document_chunks
  using hnsw (embedding vector_cosine_ops);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Patients cannot change their role';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_profile_role_change();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_reception()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'reception'
  );
$$;

alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.doctor_schedules enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_proposals enable row level security;
alter table public.appointment_change_logs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.call_logs enable row level security;
alter table public.clinic_documents enable row level security;
alter table public.clinic_document_chunks enable row level security;

create policy profiles_select_own_or_reception
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_reception());

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy doctors_public_read
  on public.doctors for select to anon, authenticated
  using (true);

create policy doctor_schedules_public_read
  on public.doctor_schedules for select to anon, authenticated
  using (true);

create policy appointments_select_own_or_reception
  on public.appointments for select to authenticated
  using (patient_id = auth.uid() or public.is_reception());

create policy proposals_select_own_or_reception
  on public.appointment_proposals for select to authenticated
  using (patient_id = auth.uid() or public.is_reception());

create policy change_logs_select_own_or_reception
  on public.appointment_change_logs for select to authenticated
  using (
    public.is_reception()
    or exists (
      select 1
      from public.appointments
      where appointments.id = appointment_change_logs.appointment_id
        and appointments.patient_id = auth.uid()
    )
  );

create policy conversations_select_own_or_reception
  on public.conversations for select to authenticated
  using (patient_id = auth.uid() or public.is_reception());

create policy messages_select_own_or_reception
  on public.messages for select to authenticated
  using (
    exists (
      select 1
      from public.conversations
      where conversations.id = messages.conversation_id
        and (conversations.patient_id = auth.uid() or public.is_reception())
    )
  );

create policy call_logs_select_own_or_reception
  on public.call_logs for select to authenticated
  using (public.is_reception() or patient_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.doctors, public.doctor_schedules to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.appointments to authenticated;
grant select on public.appointment_proposals to authenticated;
grant select on public.appointment_change_logs to authenticated;
grant select on public.conversations to authenticated;
grant select on public.messages to authenticated;
grant select on public.call_logs to authenticated;

-- Clinic documents and chunks stay server-only. RLS is on and there is no client policy.
-- Appointment writes go through server-side checks. There are no client insert policies.
-- Demo rows are loaded by scripts/seed.ts with the service role.

-- Commits one confirmed proposal in a single transaction.
-- The partial unique index appointments_no_double_booking is the final authority:
-- if two patients confirm the same slot at the same moment, one insert/update fails
-- with unique_violation and that proposal is marked FAILED with code SLOT_TAKEN.
-- Working-day, hours, slot alignment and past-date rules are checked by the
-- application before this runs, and again here for the slot being free.
create or replace function public.confirm_appointment_proposal(
  p_proposal_id uuid,
  p_patient_id uuid,
  p_actor_role text default 'patient'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.appointment_proposals%rowtype;
  v_appointment public.appointments%rowtype;
  v_old_start timestamptz;
  v_appointment_id uuid;
begin
  select * into v_proposal
  from public.appointment_proposals
  where id = p_proposal_id
  for update;

  if not found or v_proposal.patient_id <> p_patient_id then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND');
  end if;

  if v_proposal.status <> 'PENDING' then
    return jsonb_build_object('ok', false, 'code', 'NOT_PENDING', 'status', v_proposal.status);
  end if;

  if v_proposal.expires_at < now() then
    update public.appointment_proposals set status = 'EXPIRED' where id = p_proposal_id;
    return jsonb_build_object('ok', false, 'code', 'EXPIRED');
  end if;

  begin
    if v_proposal.action_type = 'BOOK' then
      insert into public.appointments (
        patient_id, doctor_id, appointment_start, appointment_end, status, reason, booking_channel
      ) values (
        v_proposal.patient_id, v_proposal.proposed_doctor_id, v_proposal.proposed_start,
        v_proposal.proposed_end, 'BOOKED', v_proposal.reason, v_proposal.channel
      )
      returning id into v_appointment_id;

      insert into public.appointment_change_logs (appointment_id, action, old_start, new_start, changed_by, actor_role, channel)
      values (v_appointment_id, 'BOOKED', null, v_proposal.proposed_start, p_patient_id, p_actor_role, v_proposal.channel);

    elsif v_proposal.action_type = 'RESCHEDULE' then
      select * into v_appointment
      from public.appointments
      where id = v_proposal.appointment_id and patient_id = p_patient_id
      for update;

      if not found or v_appointment.status <> 'BOOKED' then
        update public.appointment_proposals set status = 'FAILED' where id = p_proposal_id;
        return jsonb_build_object('ok', false, 'code', 'APPOINTMENT_NOT_ACTIVE');
      end if;

      v_old_start := v_appointment.appointment_start;
      update public.appointments
      set appointment_start = v_proposal.proposed_start,
          appointment_end = v_proposal.proposed_end,
          doctor_id = coalesce(v_proposal.proposed_doctor_id, doctor_id)
      where id = v_appointment.id;
      v_appointment_id := v_appointment.id;

      insert into public.appointment_change_logs (appointment_id, action, old_start, new_start, changed_by, actor_role, channel)
      values (v_appointment_id, 'RESCHEDULED', v_old_start, v_proposal.proposed_start, p_patient_id, p_actor_role, v_proposal.channel);

    else
      select * into v_appointment
      from public.appointments
      where id = v_proposal.appointment_id and patient_id = p_patient_id
      for update;

      if not found or v_appointment.status <> 'BOOKED' then
        update public.appointment_proposals set status = 'FAILED' where id = p_proposal_id;
        return jsonb_build_object('ok', false, 'code', 'APPOINTMENT_NOT_ACTIVE');
      end if;

      update public.appointments set status = 'CANCELLED' where id = v_appointment.id;
      v_appointment_id := v_appointment.id;

      insert into public.appointment_change_logs (appointment_id, action, old_start, new_start, changed_by, actor_role, channel)
      values (v_appointment_id, 'CANCELLED', v_appointment.appointment_start, null, p_patient_id, p_actor_role, v_proposal.channel);
    end if;
  exception when unique_violation then
    update public.appointment_proposals set status = 'FAILED' where id = p_proposal_id;
    return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN');
  end;

  update public.appointment_proposals set status = 'CONFIRMED' where id = p_proposal_id;
  return jsonb_build_object('ok', true, 'appointment_id', v_appointment_id, 'action', v_proposal.action_type);
end;
$$;

-- Reception cancels a visit directly from the desk. Same transaction and log rules.
create or replace function public.reception_cancel_appointment(
  p_appointment_id uuid,
  p_reception_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appointment public.appointments%rowtype;
begin
  select * into v_appointment from public.appointments where id = p_appointment_id for update;
  if not found or v_appointment.status <> 'BOOKED' then
    return jsonb_build_object('ok', false, 'code', 'APPOINTMENT_NOT_ACTIVE');
  end if;
  update public.appointments set status = 'CANCELLED' where id = p_appointment_id;
  insert into public.appointment_change_logs (appointment_id, action, old_start, new_start, changed_by, actor_role, channel)
  values (p_appointment_id, 'CANCELLED', v_appointment.appointment_start, null, p_reception_id, 'reception', 'reception');
  return jsonb_build_object('ok', true, 'appointment_id', p_appointment_id);
end;
$$;

revoke execute on function public.confirm_appointment_proposal(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.reception_cancel_appointment(uuid, uuid) from public, anon, authenticated;
grant execute on function public.confirm_appointment_proposal(uuid, uuid, text) to service_role;
grant execute on function public.reception_cancel_appointment(uuid, uuid) to service_role;
