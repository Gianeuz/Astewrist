begin;

-- Return aggregate counts and a limited Astewrist directory. Student RLS policies remain unchanged.
create or replace function public.pabantay_admin_dashboard()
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
      and u.id = 'caf1ce30-5766-45b4-b7c1-b33da3eba886'
      and lower(u.email) = 'gianticaya@gmail.com'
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

revoke all on function public.pabantay_admin_dashboard() from public, anon, authenticated;
grant execute on function public.pabantay_admin_dashboard() to authenticated;
commit;
