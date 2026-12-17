begin;

-- Scope lookups to the same directory returned to this authenticated admin.
create function public.pabantay_admin_account(account_email text)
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
          union all select a.requested_at, 'request', null where a.requested_at is not null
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
