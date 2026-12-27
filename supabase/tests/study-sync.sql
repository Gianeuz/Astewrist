-- Run with study-sync.sh only. Model the Supabase roles, claims and publication.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  email_confirmed_at timestamptz,
  raw_app_meta_data jsonb default '{}',
  raw_user_meta_data jsonb default '{}',
  deleted_at timestamptz,
  banned_until timestamptz,
  last_sign_in_at timestamptz,
  created_at timestamptz default now()
);
create table auth.sessions (id uuid, user_id uuid, not_after timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$
  select current_setting('request.jwt.claims', true)::jsonb
$$;
create function auth.uid() returns uuid language sql stable as $$
  select (auth.jwt()->>'sub')::uuid
$$;
grant usage on schema auth to authenticated, anon;
-- Minimal Storage fixtures for the reviewer policy in migrations 0003 and 0005.
create schema storage;
create table storage.objects (bucket_id text, name text);
create function storage.foldername(text) returns text[] language sql immutable as $$
  select string_to_array(regexp_replace($1, '(^|/)[^/]*$', ''), '/')
$$;
create publication supabase_realtime;
set client_min_messages = warning;
\ir ../migrations/0001_pabantay_schema.sql
\ir ../migrations/0002_pabantay_cvsu_access.sql
\ir ../migrations/0003_pabantay_reviewer.sql
\ir ../migrations/0004_pabantay_admin_dashboard.sql

insert into auth.users(id, email, email_confirmed_at, raw_app_meta_data) values
('00000000-0000-0000-0000-000000000001', 'alice@cvsu.edu.ph', now(), '{}'),
('00000000-0000-0000-0000-000000000002', 'bob@cvsu.edu.ph', now(), '{}'),
('00000000-0000-0000-0000-000000000003', 'pending@cvsu.edu.ph', null, '{}'),
('00000000-0000-0000-0000-000000000004', 'someone@example.com', now(), '{}'),
('00000000-0000-0000-0000-000000000005', 'faculty@cvsu.edu.ph', now(), '{"pabantay_admin":true}');

-- Even a verified, admin-marked password session requires explicit provisioning.
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000005","session_id":"00000000-0000-0000-0000-000000000006","amr":[{"method":"password"}]}';
insert into auth.sessions (id,user_id) values ((auth.jwt()->>'session_id')::uuid, auth.uid());
create function pg_temp.pabantay_expect_admin_denial() returns void language plpgsql as $$
begin
  perform public.pabantay_admin_dashboard();
  raise exception 'Admin access accepted without provisioning';
exception when insufficient_privilege then
  if sqlerrm <> 'Admin access required' then raise; end if;
end $$;
set role authenticated;
select pg_temp.pabantay_expect_admin_denial();
reset role;
\ir ../migrations/0005_pabantay_pdf_access.sql
\ir ../migrations/0006_pabantay_admin_account.sql
\ir ../migrations/0007_pabantay_pdf_files.sql
set role authenticated;
select pg_temp.pabantay_expect_admin_denial();
reset role;
\ir ../migrations/0008_pabantay_hardening.sql
set role authenticated;
select pg_temp.pabantay_expect_admin_denial();
reset role;
insert into public.pabantay_admins values (auth.uid());
set role authenticated;
do $$ begin
  assert public.pabantay_admin_dashboard() ? 'accounts';
  assert not has_function_privilege(current_user, 'public.pabantay_admin_summary()', 'execute');
end $$;
reset role;

-- A pending deployment may already hold study rows. Retain them at revision 0.
insert into public.pabantay_study_bookmarks (user_id, target_key, target_type, updated_at)
values ('00000000-0000-0000-0000-000000000001', 'lesson:0', 'lesson', 'epoch');
\ir ../migrations/0009_pabantay_study_sync.sql

do $$
begin
  assert (select array_agg(tablename::text) = array['pabantay_study_versions']
    from pg_publication_tables where pubname = 'supabase_realtime' and tablename like 'pabantay_study_%');
  assert (select array_agg(column_name::text order by ordinal_position) = array['user_id', 'revision']
    from information_schema.columns where table_schema = 'public' and table_name = 'pabantay_study_versions');
end $$;

set role anon;
do $$
begin
  assert not has_function_privilege(current_user, 'public.pabantay_study_snapshot(uuid)', 'execute');
  assert not has_function_privilege(current_user, 'public.pabantay_study_apply(uuid,jsonb,jsonb)', 'execute');
  assert not has_table_privilege(current_user, 'public.pabantay_study_versions', 'select');
end $$;

set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","email":"alice@cvsu.edu.ph"}';
do $$
declare
  me uuid := auth.uid();
  other uuid := '00000000-0000-0000-0000-000000000002';
  base jsonb := public.pabantay_study_snapshot(me);
  empty_batch jsonb := '{"marks":[],"stars":[],"slots":[]}';
  stamp text := '2026-12-26T08:00:00.123Z';
  delta jsonb;
  version_one jsonb;
  invalid jsonb;
  t text;
begin
  foreach t in array array['pabantay_study_versions','pabantay_study_marks','pabantay_study_bookmarks','pabantay_study_resume'] loop
    assert has_table_privilege(current_user, 'public.' || t, 'select');
    assert not has_table_privilege(current_user, 'public.' || t, 'insert,update,delete,truncate');
  end loop;
  assert base->>'revision' = '0' and base#>>'{stars,0,target_key}' = 'lesson:0';
  assert public.pabantay_study_apply(me, base, empty_batch);
  assert not exists (select 1 from public.pabantay_study_versions);

  delta := jsonb_build_object(
    'marks', jsonb_build_array(jsonb_build_object(
      'user_id',me, 'card_key','0|Test', 'tries',2, 'right_count',1, 'level','Hard',
      'interval_days',0, 'last_correct',false, 'due_at',stamp, 'client_id','a',
      'updated_at',stamp, 'ack','{"a":[2,1]}'::jsonb
    )),
    'stars', jsonb_build_array(jsonb_build_object(
      'user_id',me, 'target_key','lesson:0', 'target_type','lesson', 'deleted_at',stamp, 'updated_at',stamp
    )),
    'slots', jsonb_build_array(
      jsonb_build_object('user_id',me, 'slot','study', 'device_label','a', 'updated_at',stamp,
        'payload_json','{"title":"Practice","params":{"page":"daily"},"ids":["0|Test"],"index":0,"missed":[]}'::jsonb),
      jsonb_build_object('user_id',me, 'slot','exam', 'device_label','a', 'updated_at',stamp,
        'payload_json','{"index":0,"paper":{"name":"Practice exam","items":[{"course":"My questions","kind":"recall","prompt":"Test","answers":["Answer"],"wrong":[],"clues":[],"why":""}],"minutes":0,"target":75,"instant":true,"shuffle":false},"responses":[[]],"options":[[]],"flags":[false],"grades":[null],"checked":[false],"submitted":false}'::jsonb)
    )
  );
  assert public.pabantay_study_apply(me, base, delta);
  version_one := public.pabantay_study_snapshot(me);
  assert version_one->>'revision' = '1' and jsonb_array_length(version_one->'slots') = 2;
  assert version_one#>'{marks,0,ack,a}' = '[2,1]'::jsonb;
  assert version_one#>>'{stars,0,deleted_at}' is not null;
  assert not public.pabantay_study_apply(me, base, delta), 'Stale snapshot must lose compare-and-swap';
  assert not public.pabantay_study_apply(me, jsonb_set(version_one,'{revision}','0'), delta);

  foreach t in array array['marks','stars','slots'] loop
    begin
      perform public.pabantay_study_apply(me, version_one, jsonb_set(delta, array[t,'0','user_id'], to_jsonb(other)));
      raise exception 'Mixed-owner batch accepted';
    exception when insufficient_privilege then null; end;
  end loop;
  foreach invalid in array array[
    delta - 'stars',
    jsonb_set(delta, '{marks,0,ack}', '{"a":[1,0]}'),
    jsonb_set(delta, '{marks,0,ack}', '{"a":[2,1],"b":[-1,0]}'),
    jsonb_set(delta, '{marks,0,card_key}', '"-1|Imported"'),
    jsonb_set(delta, '{stars,0}', (delta#>'{stars,0}') || '{"target_type":"card","target_key":"-1|Removed import"}'),
    jsonb_set(delta, '{slots,0,payload_json,ids,0}', '"-1|Imported"'),
    jsonb_set(delta, '{slots,0,payload_json}', 'null'),
    jsonb_set(delta, '{slots,1,payload_json,paper,items,0,course}', '"My notes"'),
    jsonb_set(delta, '{slots,1,payload_json,options}', '[]')
  ] loop
    begin
      perform public.pabantay_study_apply(me, version_one, invalid);
      raise exception 'Malformed batch accepted';
    exception when invalid_parameter_value then null; end;
  end loop;
  assert public.pabantay_study_snapshot(me) = version_one, 'Rejected batches must be atomic';

  delta := jsonb_set(delta, '{slots,0,payload_json}', 'null');
  delta := jsonb_set(delta, '{slots,0,cleared_at}', to_jsonb(stamp));
  delta := jsonb_set(delta, '{marks,0,ack}', '{"a":[2,1],"b":[1,0]}');
  delta := jsonb_set(delta, '{marks,0,tries}', '3');
  assert public.pabantay_study_apply(me, version_one, delta);
  assert (select revision = 2 from public.pabantay_study_versions);
  assert (select payload_json is null and cleared_at is not null from public.pabantay_study_resume where slot = 'study');
end $$;

-- Another student cannot read the first user's rows or version notices.
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002","email":"bob@cvsu.edu.ph"}';
do $$
declare a uuid := '00000000-0000-0000-0000-000000000001';
begin
  assert public.pabantay_study_snapshot(auth.uid()) = '{"revision":0,"marks":[],"slots":[],"stars":[]}'::jsonb;
  assert not exists (select 1 from public.pabantay_study_versions);
  assert not exists (select 1 from public.pabantay_study_marks);
  assert not exists (select 1 from public.pabantay_study_bookmarks);
  assert not exists (select 1 from public.pabantay_study_resume);
  begin
    perform public.pabantay_study_snapshot(a);
    raise exception 'Cross-account snapshot accepted';
  exception when insufficient_privilege then null; end;
  begin
    perform public.pabantay_study_apply(a, '{}', '{}');
    raise exception 'Cross-account apply accepted';
  exception when insufficient_privilege then null; end;
end $$;

-- Unconfirmed, other-domain, admin and mismatched-token identities fail closed.
do $$
declare
  claims jsonb;
begin
  foreach claims in array array[
    '{"sub":"00000000-0000-0000-0000-000000000003","email":"pending@cvsu.edu.ph"}'::jsonb,
    '{"sub":"00000000-0000-0000-0000-000000000004","email":"someone@example.com"}'::jsonb,
    '{"sub":"00000000-0000-0000-0000-000000000005","email":"faculty@cvsu.edu.ph"}'::jsonb,
    '{"sub":"00000000-0000-0000-0000-000000000001","email":"bob@cvsu.edu.ph"}'::jsonb
  ] loop
    perform set_config('request.jwt.claims', claims::text, true);
    assert not exists (select 1 from public.pabantay_study_versions);
    begin
      perform public.pabantay_study_snapshot(auth.uid());
      raise exception 'Ineligible snapshot accepted';
    exception when insufficient_privilege then null; end;
    begin
      perform public.pabantay_study_apply(auth.uid(), '{}', '{}');
      raise exception 'Ineligible apply accepted';
    exception when insufficient_privilege then null; end;
  end loop;
end $$;
