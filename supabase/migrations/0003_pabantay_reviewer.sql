-- The private pabantay_reviewer bucket is provisioned with the Storage API.
-- Confirmed CvSU sessions only. Pabantay profile RLS also checks user ownership.
create policy pabantay_reviewer_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'pabantay_reviewer'
    and (storage.foldername(name))[1] = 'third-year-second-sem'
    and (select auth.jwt() ->> 'email') ~* '^[^@[:space:]]+@cvsu[.]edu[.]ph$'
    and exists (
      select 1 from public.pabantay_profiles
      where id = (select auth.uid())
    )
  );
