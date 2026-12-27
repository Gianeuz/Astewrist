begin;

-- No direct client reads or writes. Students can only request for themselves.
create table public.pabantay_pdf_access (
  user_id uuid primary key references public.pabantay_profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','denied','revoked')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null
);
alter table public.pabantay_pdf_access enable row level security;
revoke all on public.pabantay_pdf_access from public, anon, authenticated;

create function public.pabantay_pdf_status(request_access boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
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
  if request_access then
    insert into public.pabantay_pdf_access(user_id) values (student)
    on conflict (user_id) do nothing;
  end if;
  return coalesce((select status from public.pabantay_pdf_access where user_id = student), 'none');
end;
$$;

-- Keep admin authorization in one place. Fresh installs remain closed until 0008.
alter function public.pabantay_admin_dashboard() rename to pabantay_admin_summary;
revoke all on function public.pabantay_admin_summary() from public, anon, authenticated;

create function public.pabantay_admin_dashboard()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  summary jsonb := public.pabantay_admin_summary();
begin
  return summary || jsonb_build_object('pdfRequests', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.user_id, 'email', u.email, 'status', a.status, 'requested', a.requested_at
    ) order by (a.status = 'pending') desc, a.requested_at desc), '[]'::jsonb)
    from public.pabantay_pdf_access a join auth.users u on u.id = a.user_id
    where u.deleted_at is null
  ));
end;
$$;

create function public.pabantay_pdf_decide(student uuid, decision text, expected text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pabantay_admin_summary();
  update public.pabantay_pdf_access
  set status = decision, decided_at = now(), decided_by = auth.uid()
  where user_id = student and status = expected and (
    (decision = 'approved' and status in ('pending','denied','revoked'))
    or (decision = 'denied' and status = 'pending')
    or (decision = 'revoked' and status = 'approved')
  );
  if not found then raise exception 'Invalid or stale PDF decision'; end if;
end;
$$;

revoke all on function public.pabantay_pdf_status(boolean), public.pabantay_pdf_decide(uuid,text,text),
  public.pabantay_admin_dashboard() from public, anon, authenticated;
grant execute on function public.pabantay_pdf_status(boolean), public.pabantay_pdf_decide(uuid,text,text),
  public.pabantay_admin_dashboard() to authenticated;

-- Only the Edge Function can issue links, with a fixed expiry after checking approval.
drop policy pabantay_reviewer_read on storage.objects;
commit;
