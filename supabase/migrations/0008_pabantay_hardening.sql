begin;
alter table public.pabantay_alerts drop constraint pabantay_alerts_pattern_id_check,
 add constraint pabantay_alerts_pattern_id_check check (pattern_id in
 ('WELLNESS_NUDGE','TIMER_JOB_WAKEUP','JOB_CRASH_ERROR','GEAR_GUARD_ALARM',
 'LOW_BATTERY','CONNECTION_LOST','FIND_WRISTBAND'));

-- Preserve legacy tag fields and defaults for old clients and historical rows.
create table public.pabantay_admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.pabantay_admins enable row level security;
revoke all on public.pabantay_admins from public,anon,authenticated;
grant select,insert,update,delete on public.pabantay_admins to service_role;
-- Provision reviewed memberships separately. No automatic promotion based on metadata.
create or replace function public.pabantay_admin_summary()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from auth.users u
    join auth.sessions s on s.user_id = u.id
    where u.id = auth.uid()
      and exists (select 1 from public.pabantay_admins a where a.user_id=u.id)
      and u.email_confirmed_at is not null
      and u.raw_app_meta_data @> '{"pabantay_admin":true}'
      and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and s.id::text = auth.jwt()->>'session_id'
      and (s.not_after is null or s.not_after > now())
      and auth.jwt()->'amr' @> '[{"method":"password"}]'
  ) then
    raise insufficient_privilege using message = 'Admin access required';
  end if;

  return jsonb_build_object(
    'updated', now(),
    'accounts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', case when u.id = auth.uid() then 'Admin' else left(p.display_name, 100) end,
        'email', u.email,
        'lastSignIn', u.last_sign_in_at,
        'status', case
          when u.banned_until > now() then 'suspended'
          when u.email_confirmed_at is null then 'pending'
          when u.id <> auth.uid() and u.email !~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$' then 'restricted'
          else 'verified'
        end
      ) order by u.created_at desc, u.id), '[]'::jsonb)
      from auth.users u
      left join public.pabantay_profiles p on p.id = u.id
      where u.deleted_at is null and (
        p.id is not null or u.id = auth.uid()
        -- Signup attribution only. User metadata never grants access.
        or (u.raw_user_meta_data @> '{"pabantay_signup":true}'
            and u.email ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$')
      )
    ),
    'profiles', (select count(*) from public.pabantay_profiles),
    'devices', (select count(*) from public.pabantay_devices),
    'sessions', (select count(*) from public.pabantay_sessions),
    'completed', (select count(*) from public.pabantay_sessions where status = 'completed'),
    'running', (select count(*) from public.pabantay_jobs where status in ('running','finishing')),
    'alerts', (select count(*) from public.pabantay_alerts where status in ('active','escalated_phone'))
  );
end;
$$;


create table public.pabantay_request_limits(
 bucket text primary key, expires_at timestamptz not null, hits integer not null);
alter table public.pabantay_request_limits enable row level security;
revoke all on public.pabantay_request_limits from public,anon,authenticated;
create index pabantay_request_expiry on public.pabantay_request_limits(expires_at);
create function public.pabantay_take_request(bucket text, ceiling integer, window_seconds integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare allowed boolean;
begin
 delete from public.pabantay_request_limits where expires_at <= now();
 insert into public.pabantay_request_limits as r values ($1,now()+make_interval(secs=>$3),1)
 on conflict on constraint pabantay_request_limits_pkey do update set hits=r.hits+1
 returning hits <= $2 into allowed;
 return allowed;
end;
$$;
revoke all on function public.pabantay_take_request(text,integer,integer) from public,anon,authenticated;
grant execute on function public.pabantay_take_request(text,integer,integer) to service_role;
CREATE TABLE public.pabantay_study_marks (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_key     text        NOT NULL,
  tries        integer     NOT NULL DEFAULT 0 CHECK (tries >= 0),
  right_count  integer     NOT NULL DEFAULT 0 CHECK (right_count >= 0 AND right_count <= tries),
  last_correct boolean     NOT NULL,
  due_at       timestamptz NOT NULL,
  interval_days integer    NOT NULL DEFAULT 0 CHECK (interval_days >= 0 AND interval_days <= 365),
  level        text        NOT NULL CHECK (level IN ('Hard', 'Medium', 'Easy')),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  ack jsonb not null default '{}',
  client_id    text        NOT NULL,
  PRIMARY KEY (user_id, card_key)
);

CREATE INDEX pabantay_idx_study_marks_user_updated
  ON public.pabantay_study_marks (user_id, updated_at DESC);

CREATE TABLE public.pabantay_study_bookmarks (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_key   text        NOT NULL,
  target_type  text        NOT NULL CHECK (target_type IN ('card', 'lesson')),
  deleted_at   timestamptz NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_key)
);

CREATE INDEX pabantay_idx_study_bookmarks_user_updated
  ON public.pabantay_study_bookmarks (user_id, updated_at DESC);

CREATE TABLE public.pabantay_study_resume (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot         text        NOT NULL CHECK (slot IN ('study', 'exam')),
  payload_json jsonb       NULL,
  device_label text        NOT NULL DEFAULT '',
  updated_at   timestamptz NOT NULL DEFAULT now(),
  cleared_at   timestamptz NULL,
  PRIMARY KEY (user_id, slot)
);

create function public.pabantay_verified_student() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users u where u.id=(select auth.uid())
 and lower(u.email)=lower(auth.jwt()->>'email')
 and u.email ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$'
 and u.email_confirmed_at is not null and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<=now()));
$$;
revoke all on function public.pabantay_verified_student() from public, anon;
grant execute on function public.pabantay_verified_student() to authenticated;

do $$
declare t text;
begin
 foreach t in array array['pabantay_study_marks','pabantay_study_bookmarks','pabantay_study_resume'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy pabantay_owner on public.%I for all to authenticated
 using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)',t);
 execute format('create policy pabantay_cvsu_only on public.%I as restrictive for all to authenticated
 using ((select public.pabantay_verified_student()))',t);
 end loop;
end $$;

-- Compare-and-swap one account snapshot. Retry a concurrent edit on the next pull.
create function public.pabantay_study_snapshot(owner_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'marks',coalesce((select jsonb_agg(m order by card_key) from public.pabantay_study_marks m where user_id=owner_id),'[]'),
 'stars',coalesce((select jsonb_agg(b order by target_key) from public.pabantay_study_bookmarks b where user_id=owner_id),'[]'),
 'slots',coalesce((select jsonb_agg(r order by slot) from public.pabantay_study_resume r where user_id=owner_id),'[]'));
$$;
create function public.pabantay_study_apply(owner_id uuid, expected jsonb, changes jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if owner_id is distinct from auth.uid() then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtextextended('pabantay_study:'||owner_id::text,0));
 if expected is distinct from public.pabantay_study_snapshot(owner_id) then return false; end if;
 insert into public.pabantay_study_marks
 select * from jsonb_populate_recordset(null::public.pabantay_study_marks,changes->'marks')
 on conflict(user_id,card_key) do update set tries=excluded.tries,right_count=excluded.right_count,
 last_correct=excluded.last_correct,due_at=excluded.due_at,interval_days=excluded.interval_days,
 level=excluded.level,updated_at=excluded.updated_at,client_id=excluded.client_id,ack=excluded.ack;
 insert into public.pabantay_study_bookmarks
 select * from jsonb_populate_recordset(null::public.pabantay_study_bookmarks,changes->'stars')
 on conflict(user_id,target_key) do update set updated_at=excluded.updated_at,deleted_at=excluded.deleted_at;
 insert into public.pabantay_study_resume
 select * from jsonb_populate_recordset(null::public.pabantay_study_resume,changes->'slots')
 on conflict(user_id,slot) do update set updated_at=excluded.updated_at,cleared_at=excluded.cleared_at,
 payload_json=excluded.payload_json,device_label=excluded.device_label;
 return true;
end $$;
revoke all on function public.pabantay_study_snapshot(uuid),public.pabantay_study_apply(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.pabantay_study_snapshot(uuid),public.pabantay_study_apply(uuid,jsonb,jsonb) to authenticated;
commit;
