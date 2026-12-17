-- Restrictive policies add a domain condition to the existing owner policies.
-- Only Pabantay tables are in scope. Supabase Auth requires email confirmation.
do $$
declare
  target text;
begin
  foreach target in array array[
    'pabantay_profiles', 'pabantay_devices', 'pabantay_sessions', 'pabantay_jobs',
    'pabantay_alerts', 'pabantay_activity_logs', 'pabantay_cli_pairing_codes', 'pabantay_cli_tokens'
  ] loop
    execute format($policy$
      create policy pabantay_cvsu_only on public.%I
      as restrictive for all to authenticated
      using ((select auth.jwt() ->> 'email') ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$')
    $policy$, target);
  end loop;
end $$;
