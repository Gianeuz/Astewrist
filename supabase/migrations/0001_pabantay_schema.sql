-- Pabantay Schema (isolated pabantay_* tables, Postgres 17 + RLS + Realtime)

-- 1. Trigger helper with fixed search_path for Supabase Security Advisor compliance
create or replace function public.pabantay_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 2. Profiles & Preferences
create table if not exists public.pabantay_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'CS Student',
  student_course text not null default 'BS Computer Science',
  locale text not null default 'en' check (locale in ('en', 'fil')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  vibration_strength integer not null default 75 check (vibration_strength between 25 and 100),
  phone_fallback_enabled boolean not null default true,
  protection_enabled boolean not null default true,
  demo_mode_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. Devices (Pabantay Band + BLE Gear Tags)
create table if not exists public.pabantay_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('band', 'tag')),
  preset text not null default 'custom' check (preset in ('band', 'laptop', 'charger', 'usb_ssd', 'bag', 'id_keys', 'custom')),
  name text not null,
  icon text not null default 'laptop',
  mac_or_sim_id text not null,
  guard_mode text not null default 'leave_behind' check (guard_mode in ('leave_behind', 'nap_away')),
  proximity_state text not null default 'near' check (proximity_state in ('near', 'drifting', 'too_far', 'disconnected')),
  rssi_dbm integer not null default -55,
  battery_pct integer not null default 100 check (battery_pct between 0 and 100),
  last_seen_label text not null default 'CS Lab Room 304',
  last_seen_at timestamptz not null default timezone('utc', now()),
  is_guarded boolean not null default true,
  sensitivity_offset_dbm integer not null default 0 check (sensitivity_offset_dbm between -10 and 10),
  grace_period_sec integer not null default 10 check (grace_period_sec between 0 and 60),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, mac_or_sim_id)
);

-- 4. Coding / Lab / Hackathon / ML Sessions
create table if not exists public.pabantay_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('deep_work', 'lab_exam', 'hackathon_overnight', 'build_ml_watch')),
  title text not null,
  status text not null default 'active' check (status in ('active', 'paused', 'alerting', 'completed', 'ended_early')),
  config_json jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default timezone('utc', now()),
  target_end_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. Tracked CLI / ML / Build Jobs (`pabantay run <cmd>`)
create table if not exists public.pabantay_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.pabantay_sessions(id) on delete set null,
  external_job_id text not null,
  command text not null,
  label text not null,
  host_name text not null default 'dev-laptop',
  status text not null default 'running' check (status in ('running', 'finishing', 'completed', 'crashed', 'heartbeat_lost', 'cancelled')),
  progress_pct integer not null default 0 check (progress_pct between 0 and 100),
  eta_seconds integer check (eta_seconds is null or eta_seconds >= 0),
  exit_code integer,
  laptop_battery_pct integer check (laptop_battery_pct is null or laptop_battery_pct between 0 and 100),
  error_summary text,
  started_at timestamptz not null default timezone('utc', now()),
  last_heartbeat_at timestamptz not null default timezone('utc', now()),
  ended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, external_job_id)
);

-- 6. Escalating Alerts & Acknowledgments
create table if not exists public.pabantay_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.pabantay_sessions(id) on delete set null,
  device_id uuid references public.pabantay_devices(id) on delete set null,
  job_id uuid references public.pabantay_jobs(id) on delete set null,
  pattern_id text not null check (pattern_id in (
    'WELLNESS_NUDGE',
    'TIMER_JOB_WAKEUP',
    'JOB_CRASH_ERROR',
    'GEAR_GUARD_ALARM',
    'LOW_BATTERY',
    'CONNECTION_LOST'
  )),
  title text not null,
  subtitle text not null,
  confirm_label text not null default 'Confirm',
  escalation_stage integer not null default 1 check (escalation_stage in (1, 2, 3)),
  status text not null default 'active' check (status in ('active', 'acknowledged', 'resolved', 'escalated_phone')),
  ack_source text check (ack_source is null or ack_source in ('wristband_tap', 'phone_ui', 'auto')),
  triggered_at timestamptz not null default timezone('utc', now()),
  acknowledged_at timestamptz
);

-- 7. Chronological Activity Log (All, Sessions, Jobs, Alerts, Devices)
create table if not exists public.pabantay_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('sessions', 'jobs', 'alerts', 'devices')),
  title text not null,
  subtitle text not null,
  severity text not null default 'info' check (severity in ('info', 'success', 'warning', 'critical')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 8. Short-Lived 6-Digit CLI Pairing Codes
create table if not exists public.pabantay_cli_pairing_codes (
  code text primary key check (char_length(code) = 6),
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- 9. Scoped Hashed CLI Bearer Tokens (`pbt_...`)
create table if not exists public.pabantay_cli_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  token_hash text not null unique,
  token_prefix text not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- Indexes for query performance & FK coverage
create index if not exists idx_pabantay_devices_user_id on public.pabantay_devices(user_id);
create index if not exists idx_pabantay_sessions_user_status on public.pabantay_sessions(user_id, status, started_at desc);
create index if not exists idx_pabantay_jobs_user_status on public.pabantay_jobs(user_id, status, last_heartbeat_at desc);
create index if not exists idx_pabantay_jobs_session_id on public.pabantay_jobs(session_id);
create index if not exists idx_pabantay_jobs_active_heartbeat on public.pabantay_jobs(status, last_heartbeat_at) where status in ('running', 'finishing');
create index if not exists idx_pabantay_alerts_user_status on public.pabantay_alerts(user_id, status, triggered_at desc);
create index if not exists idx_pabantay_alerts_session_id on public.pabantay_alerts(session_id);
create index if not exists idx_pabantay_alerts_device_id on public.pabantay_alerts(device_id);
create index if not exists idx_pabantay_alerts_job_id on public.pabantay_alerts(job_id);
create index if not exists idx_pabantay_logs_user_created on public.pabantay_activity_logs(user_id, created_at desc);
create index if not exists idx_pabantay_logs_user_cat on public.pabantay_activity_logs(user_id, category, created_at desc);
create index if not exists idx_pabantay_pairing_user on public.pabantay_cli_pairing_codes(user_id);
create index if not exists idx_pabantay_tokens_user on public.pabantay_cli_tokens(user_id);

-- Updated-at triggers
drop trigger if exists trg_pabantay_profiles_updated on public.pabantay_profiles;
create trigger trg_pabantay_profiles_updated
  before update on public.pabantay_profiles
  for each row execute function public.pabantay_set_updated_at();

drop trigger if exists trg_pabantay_devices_updated on public.pabantay_devices;
create trigger trg_pabantay_devices_updated
  before update on public.pabantay_devices
  for each row execute function public.pabantay_set_updated_at();

drop trigger if exists trg_pabantay_sessions_updated on public.pabantay_sessions;
create trigger trg_pabantay_sessions_updated
  before update on public.pabantay_sessions
  for each row execute function public.pabantay_set_updated_at();

drop trigger if exists trg_pabantay_jobs_updated on public.pabantay_jobs;
create trigger trg_pabantay_jobs_updated
  before update on public.pabantay_jobs
  for each row execute function public.pabantay_set_updated_at();

-- Enable Row Level Security on every Pabantay table
alter table public.pabantay_profiles enable row level security;
alter table public.pabantay_devices enable row level security;
alter table public.pabantay_sessions enable row level security;
alter table public.pabantay_jobs enable row level security;
alter table public.pabantay_alerts enable row level security;
alter table public.pabantay_activity_logs enable row level security;
alter table public.pabantay_cli_pairing_codes enable row level security;
alter table public.pabantay_cli_tokens enable row level security;

-- RLS Policies (using (select auth.uid()) for single initPlan evaluation)
create policy "pabantay_profiles_select_own" on public.pabantay_profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "pabantay_profiles_insert_own" on public.pabantay_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "pabantay_profiles_update_own" on public.pabantay_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "pabantay_devices_all_own" on public.pabantay_devices
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pabantay_sessions_all_own" on public.pabantay_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pabantay_jobs_all_own" on public.pabantay_jobs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pabantay_alerts_all_own" on public.pabantay_alerts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pabantay_logs_all_own" on public.pabantay_activity_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "pabantay_pairing_select_own" on public.pabantay_cli_pairing_codes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "pabantay_pairing_insert_own" on public.pabantay_cli_pairing_codes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "pabantay_pairing_delete_own" on public.pabantay_cli_pairing_codes
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "pabantay_tokens_select_own" on public.pabantay_cli_tokens
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "pabantay_tokens_update_own" on public.pabantay_cli_tokens
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Publish live tables to Supabase Realtime (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pabantay_jobs'
  ) then
    alter publication supabase_realtime add table public.pabantay_jobs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pabantay_alerts'
  ) then
    alter publication supabase_realtime add table public.pabantay_alerts;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pabantay_activity_logs'
  ) then
    alter publication supabase_realtime add table public.pabantay_activity_logs;
  end if;
end $$;
