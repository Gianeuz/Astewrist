begin;

alter table public.pabantay_pdf_access add column requested_file text
  check (requested_file ~ '^[a-z0-9-]{1,100}[.]pdf$');

create table public.pabantay_pdf_links (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.pabantay_pdf_access(user_id) on delete cascade,
  filename text not null check (filename ~ '^[a-z0-9-]{1,100}[.]pdf$'),
  issued_at timestamptz not null default now()
);
create index pabantay_pdf_links_recent on public.pabantay_pdf_links(user_id, issued_at desc);
alter table public.pabantay_pdf_links enable row level security;
revoke all on public.pabantay_pdf_links from public, anon, authenticated;

-- Preserve the original request and the library-wide decision on retries.
create function public.pabantay_request_pdf(filename text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if public.pabantay_pdf_status(false) = 'none' then
    if filename is null or not exists (
      select from storage.objects where bucket_id = 'pabantay_reviewer'
        and name = 'third-year-second-sem/' || filename
    ) then
      raise exception 'Unknown PDF';
    end if;
    insert into public.pabantay_pdf_access(user_id, requested_file) values (auth.uid(), filename)
      on conflict (user_id) do nothing;
  end if;
  return public.pabantay_pdf_status(false);
end;
$$;

-- The signer gets the identity from the validated session, never from the request body.
create function public.pabantay_pdf_reader()
returns uuid language sql security definer set search_path = '' as $$
  select case when public.pabantay_pdf_status(false) = 'approved' then auth.uid() end;
$$;

create function public.pabantay_record_pdf_link(reader uuid, filename text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.pabantay_pdf_access where user_id = reader and status = 'approved' for update;
  if not found then raise insufficient_privilege using message = 'Approval required'; end if;
  insert into public.pabantay_pdf_links(user_id, filename) values (reader, filename);
end;
$$;

revoke all on function public.pabantay_request_pdf(text), public.pabantay_pdf_reader(),
  public.pabantay_record_pdf_link(uuid,text) from public, anon, authenticated;
grant execute on function public.pabantay_request_pdf(text), public.pabantay_pdf_reader() to authenticated;
grant execute on function public.pabantay_record_pdf_link(uuid,text) to service_role;

create or replace function public.pabantay_admin_dashboard()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  summary jsonb := public.pabantay_admin_summary();
begin
  return summary || jsonb_build_object('pdfRequests', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.user_id, 'email', u.email, 'status', a.status, 'requested', a.requested_at,
      'requestedFile', a.requested_file,
      'links', (select coalesce(jsonb_agg(jsonb_build_object(
        'file', l.filename, 'at', l.issued_at
      ) order by l.issued_at desc), '[]'::jsonb) from (
        select filename, issued_at from public.pabantay_pdf_links
        where user_id = a.user_id order by issued_at desc limit 5
      ) l)
    ) order by (a.status = 'pending') desc, a.requested_at desc), '[]'::jsonb)
    from public.pabantay_pdf_access a join auth.users u on u.id = a.user_id
    where u.deleted_at is null
  ));
end;
$$;


-- Scope lookups to the same directory returned to this authenticated admin.
create or replace function public.pabantay_admin_account(account_email text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  directory jsonb := public.pabantay_admin_summary()->'accounts';
  target uuid;
begin
  if not exists (
    select from jsonb_array_elements(directory) as entry
    where entry->>'email' = account_email
  ) then
    raise insufficient_privilege using message = 'Account unavailable';
  end if;

  select id into strict target from auth.users where email = account_email and deleted_at is null;

  return (
    select jsonb_build_object(
      'role', case when u.id = auth.uid() then 'admin' else 'student' end,
      'course', left(p.student_course, 100),
      'created', u.created_at,
      'confirmed', u.email_confirmed_at,
      'profileCreated', p.created_at,
      'pdf', a.status,
      'sessions', (select count(*) from public.pabantay_sessions where user_id = target),
      'devices', (select count(*) from public.pabantay_devices where user_id = target),
      'jobs', (select count(*) from public.pabantay_jobs where user_id = target),
      'alerts', (select count(*) from public.pabantay_alerts where user_id = target),
      'events', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'at', e.at_time, 'kind', e.kind, 'detail', e.detail
        ) order by e.at_time desc, e.kind), '[]'::jsonb)
        from (
          -- Never return command lines, raw metadata, device IDs or location subtitles.
          (select created_at as at_time, category as kind,
            case when category = 'jobs' then split_part(left(title, 100), ':', 1)
                 else left(title, 140) end as detail
            from public.pabantay_activity_logs where user_id = target
            order by created_at desc limit 50)
          union all select started_at, 'start', left(title, 100)
            from public.pabantay_sessions where user_id = target
          union all select created_at, 'paired', kind
            from public.pabantay_devices where user_id = target
          union all select triggered_at, 'alert', replace(lower(pattern_id), '_', ' ')
            from public.pabantay_alerts where user_id = target
          union all select coalesce(ended_at, started_at), 'job', replace(status, '_', ' ')
            from public.pabantay_jobs where user_id = target
          union all (select issued_at, 'pdfLink', filename from public.pabantay_pdf_links
            where user_id = target order by issued_at desc limit 50)
          union all select a.requested_at, 'request', a.requested_file where a.requested_at is not null
          union all select a.decided_at, 'pdf', a.status where a.decided_at is not null
          union all select u.last_sign_in_at, 'last', null where u.last_sign_in_at is not null
          union all select p.created_at, 'profile', null where p.created_at is not null
          union all select u.created_at, 'created', null
          order by at_time desc, kind limit 50
        ) e
      )
    ) from auth.users u
    left join public.pabantay_profiles p on p.id = u.id
    left join public.pabantay_pdf_access a on a.user_id = u.id
    where u.id = target
  );
end;
$$;
revoke all on function public.pabantay_admin_account(text) from public, anon, authenticated;
grant execute on function public.pabantay_admin_account(text) to authenticated;
commit;
