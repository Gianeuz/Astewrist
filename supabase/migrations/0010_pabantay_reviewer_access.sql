begin;

-- Independent decisions. Never infer Reviewer approval from legacy PDF access.
create table public.pabantay_reviewer_access (
  user_id uuid primary key references public.pabantay_profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','denied','revoked')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null
);
alter table public.pabantay_reviewer_access enable row level security;
revoke all on public.pabantay_reviewer_access from public, anon, authenticated;

-- Share the verified student and live-session checks from 0005.
create function public.pabantay_verified_reviewer_student()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
begin
  if not exists (
    select 1 from public.pabantay_profiles p
    join auth.users u on u.id = p.id
    join auth.sessions s on s.user_id = u.id
    where p.id = student and u.email_confirmed_at is not null
      and u.email ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$'
      and lower(u.email) = lower(auth.jwt()->>'email')
      and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now())
      and s.id::text = auth.jwt()->>'session_id'
      and (s.not_after is null or s.not_after > now())
  ) then
    raise insufficient_privilege using message = 'Verified student required';
  end if;
  return student;
end;
$$;

create function public.pabantay_reviewer_status(request_access boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare
  student uuid := public.pabantay_verified_reviewer_student();
begin
  if request_access then
    insert into public.pabantay_reviewer_access(user_id) values (student)
    on conflict (user_id) do nothing;
  end if;
  return coalesce((select status from public.pabantay_reviewer_access where user_id = student), 'none');
end;
$$;

create function public.pabantay_reviewer_reader()
returns uuid language sql security definer set search_path = '' as $$
  select case when public.pabantay_reviewer_status(false) = 'approved' then auth.uid() end;
$$;

-- Both the legacy request RPC and the PDF reader call this function.
create or replace function public.pabantay_pdf_status(request_access boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare
  student uuid := public.pabantay_reviewer_reader();
begin
  if student is null then
    raise insufficient_privilege using message = 'Reviewer approval required';
  end if;
  if request_access then
    insert into public.pabantay_pdf_access(user_id) values (student)
    on conflict (user_id) do nothing;
  end if;
  return coalesce((select status from public.pabantay_pdf_access where user_id = student), 'none');
end;
$$;

-- Recheck both decisions just before delivering a watermarked document.
create or replace function public.pabantay_record_pdf_link(reader uuid, filename text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.pabantay_pdf_access p
    join public.pabantay_reviewer_access r using (user_id)
    where p.user_id = reader and p.status = 'approved' and r.status = 'approved' for update;
  if not found then raise insufficient_privilege using message = 'Both approvals required'; end if;
  insert into public.pabantay_pdf_links(user_id, filename) values (reader, filename);
end;
$$;

create function public.pabantay_reviewer_decide(student uuid, decision text, expected text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pabantay_admin_summary();
  update public.pabantay_reviewer_access
  set status = decision, decided_at = now(), decided_by = auth.uid()
  where user_id = student and status = expected and (
    (decision = 'approved' and status in ('pending','denied','revoked'))
    or (decision = 'denied' and status = 'pending')
    or (decision = 'revoked' and status = 'approved')
  );
  if not found then raise exception 'Invalid or stale Reviewer decision'; end if;
end;
$$;

-- Keep the existing guarded dashboard and PDF audit history intact.
alter function public.pabantay_admin_dashboard() rename to pabantay_admin_pdf_dashboard;
create function public.pabantay_admin_dashboard()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  summary jsonb := public.pabantay_admin_pdf_dashboard();
begin
  return summary || jsonb_build_object('reviewerRequests', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.user_id, 'email', u.email, 'status', a.status, 'requested', a.requested_at
    ) order by (a.status = 'pending') desc, a.requested_at desc), '[]'::jsonb)
    from public.pabantay_reviewer_access a join auth.users u on u.id = a.user_id
    where u.deleted_at is null
  ));
end;
$$;

revoke all on function public.pabantay_verified_reviewer_student(),
  public.pabantay_admin_pdf_dashboard(), public.pabantay_admin_dashboard(),
  public.pabantay_reviewer_status(boolean), public.pabantay_reviewer_reader(),
  public.pabantay_reviewer_decide(uuid,text,text) from public, anon, authenticated;
grant execute on function public.pabantay_admin_dashboard(),
  public.pabantay_reviewer_status(boolean), public.pabantay_reviewer_reader(),
  public.pabantay_reviewer_decide(uuid,text,text) to authenticated;

commit;
