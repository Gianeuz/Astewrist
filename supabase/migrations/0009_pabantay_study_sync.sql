-- Apply after 0008. Only the account's revision is sent through Realtime.
begin;

create table public.pabantay_study_versions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0)
);
alter table public.pabantay_study_versions enable row level security;
revoke all on public.pabantay_study_versions from public, anon, authenticated;
grant select on public.pabantay_study_versions to authenticated;
create policy pabantay_owner on public.pabantay_study_versions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy pabantay_cvsu_only on public.pabantay_study_versions
  as restrictive for select to authenticated using ((select public.pabantay_verified_student()));
alter publication supabase_realtime add table public.pabantay_study_versions;

-- Match student sign-in, including when an older token outlives an account change.
create or replace function public.pabantay_verified_student() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and lower(u.email) = lower(auth.jwt()->>'email')
      and length(split_part(u.email, '@', 1)) <= 64
      and u.email ~* '^[a-z0-9_+''-]+([.][a-z0-9_+''-]+)*@cvsu[.]edu[.]ph$'
      and u.email_confirmed_at is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
      and (u.raw_app_meta_data @> '{"pabantay_admin":true}') is not true
  );
$$;

-- RLS continues to protect reads. All writes must participate in the same
-- snapshot comparison and revision bump, including removals and completions.
revoke insert, update, delete on public.pabantay_study_marks,
  public.pabantay_study_bookmarks, public.pabantay_study_resume from authenticated;

create or replace function public.pabantay_study_snapshot(owner_id uuid) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if owner_id is distinct from auth.uid() or not public.pabantay_verified_student() then
    raise insufficient_privilege;
  end if;
  return jsonb_build_object(
    'revision', coalesce((select revision from public.pabantay_study_versions where user_id = owner_id), 0),
    'marks', coalesce((select jsonb_agg(m order by card_key)
      from public.pabantay_study_marks m where user_id = owner_id), '[]'),
    'stars', coalesce((select jsonb_agg(b order by target_key)
      from public.pabantay_study_bookmarks b where user_id = owner_id), '[]'),
    'slots', coalesce((select jsonb_agg(r order by slot)
      from public.pabantay_study_resume r where user_id = owner_id), '[]')
  );
end;
$$;

-- Imported decks have negative IDs. Grouped questions can lose their source
-- but retain course. The app checks specific keys against its bundled catalog.
create function public.pabantay_study_valid_resume(kind text, payload jsonb) returns boolean
language plpgsql immutable strict security invoker set search_path = '' as $$
declare
  items jsonb;
  n integer;
begin
  if jsonb_typeof(payload->'index') is distinct from 'number'
     or payload->>'index' !~ '^[0-9]+$' then return false; end if;
  if kind = 'study' then
    return jsonb_typeof(payload->'title') = 'string'
      and jsonb_typeof(payload->'params') = 'object'
      and (payload#>>'{params,page}') is distinct from 'custom'
      and jsonb_array_length(payload->'ids') > (payload->>'index')::int
      and jsonb_typeof(payload->'missed') = 'array'
      and (not (payload ? 'matched') or jsonb_typeof(payload->'matched') = 'array')
      and not exists (
        select 1 from jsonb_array_elements(
          (payload->'ids') || (payload->'missed') || coalesce(payload->'matched', '[]')
        ) as id where (id #>> '{}') !~ '^[0-9]+[|].+' or jsonb_typeof(id) <> 'string'
      );
  end if;
  items := payload#>'{paper,items}';
  n := jsonb_array_length(items);
  return kind = 'exam'
    and n > (payload->>'index')::int
    and jsonb_typeof(payload#>'{paper,name}') = 'string'
    and jsonb_typeof(payload->'submitted') = 'boolean'
    and jsonb_array_length(payload->'responses') = n
    and jsonb_array_length(payload->'options') = n
    and jsonb_array_length(payload->'checked') = n
    and jsonb_array_length(payload->'flags') = n
    and jsonb_array_length(payload->'grades') = n
    and not exists (
      select 1 from jsonb_array_elements(items) as item
      where jsonb_typeof(item->'course') is distinct from 'string'
         or item->>'course' = 'My notes'
         or (item ? 'source' and (item->>'source' ~ '^[0-9]+[|].+') is not true)
    );
end;
$$;
revoke all on function public.pabantay_study_valid_resume(text, jsonb) from public, anon, authenticated;

create or replace function public.pabantay_study_apply(owner_id uuid, expected jsonb, changes jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  batch jsonb;
begin
  if owner_id is distinct from auth.uid() or not public.pabantay_verified_student() then
    raise insufficient_privilege;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('pabantay_study:' || owner_id::text, 0));
  if expected is distinct from public.pabantay_study_snapshot(owner_id) then return false; end if;

  -- A definer function can bypass RLS. Check every row and bind all three
  -- inserts to the authenticated owner, never the supplied row's user_id.
  if jsonb_typeof(changes->'marks') is distinct from 'array'
     or jsonb_typeof(changes->'stars') is distinct from 'array'
     or jsonb_typeof(changes->'slots') is distinct from 'array' then
    raise invalid_parameter_value using message = 'Invalid study batch';
  end if;
  batch := (changes->'marks') || (changes->'stars') || (changes->'slots');
  if jsonb_array_length(batch) = 0 then return true; end if;
  if exists (select 1 from jsonb_array_elements(batch) as row_data
             where row_data->>'user_id' is distinct from owner_id::text) then
    raise insufficient_privilege;
  end if;

  -- Per-device acknowledgements prevent a retry from crediting attempts twice.
  if exists (
    select 1 from jsonb_populate_recordset(null::public.pabantay_study_marks, changes->'marks') m
    left join public.pabantay_study_marks old on old.user_id = owner_id and old.card_key = m.card_key
    where m.card_key !~ '^[0-9]+[|].+' or m.client_id = ''
       or not isfinite(m.due_at) or not isfinite(m.updated_at)
       or m.tries < old.tries or m.right_count < old.right_count
       or jsonb_typeof(m.ack) is distinct from 'object'
       or exists (
         select 1 from jsonb_each(m.ack) a
         where a.key = '' or jsonb_array_length(a.value) <> 2
            or jsonb_typeof(a.value->0) <> 'number' or jsonb_typeof(a.value->1) <> 'number'
            or a.value->>0 !~ '^[0-9]+$' or a.value->>1 !~ '^[0-9]+$'
            or (a.value->>0)::int > m.tries or (a.value->>1)::int > m.right_count
            or (a.value->>1)::int > (a.value->>0)::int
       )
       or exists (
         select 1 from jsonb_each(old.ack) a
         where not (m.ack ? a.key) or m.ack->a.key->0 < a.value->0 or m.ack->a.key->1 < a.value->1
       )
  ) then raise invalid_parameter_value using message = 'Invalid study mark'; end if;

  if exists (
    select 1 from jsonb_populate_recordset(null::public.pabantay_study_bookmarks, changes->'stars') b
    where (b.target_type = 'lesson' and b.target_key !~ '^lesson:[0-9]+$')
       or (b.target_type = 'card' and b.target_key !~ '^[0-9]+[|].+')
       or not isfinite(b.updated_at) or not isfinite(b.deleted_at)
  ) then raise invalid_parameter_value using message = 'Invalid study bookmark'; end if;

  if exists (
    select 1 from jsonb_populate_recordset(null::public.pabantay_study_resume, changes->'slots') r
    where (r.payload_json is null) <> (r.cleared_at is not null)
       or not isfinite(r.updated_at) or not isfinite(r.cleared_at) or r.device_label = ''
       or (r.payload_json is not null and public.pabantay_study_valid_resume(r.slot, r.payload_json) is not true)
  ) then raise invalid_parameter_value using message = 'Invalid study resume'; end if;

  insert into public.pabantay_study_marks
    (user_id, card_key, tries, right_count, last_correct, due_at, interval_days, level, updated_at, ack, client_id)
  select owner_id, card_key, tries, right_count, last_correct, due_at, interval_days, level, updated_at, ack, client_id
  from jsonb_populate_recordset(null::public.pabantay_study_marks, changes->'marks')
  on conflict (user_id, card_key) do update set
    tries = excluded.tries, right_count = excluded.right_count, last_correct = excluded.last_correct,
    due_at = excluded.due_at, interval_days = excluded.interval_days, level = excluded.level,
    updated_at = excluded.updated_at, client_id = excluded.client_id, ack = excluded.ack;

  insert into public.pabantay_study_bookmarks (user_id, target_key, target_type, deleted_at, updated_at)
  select owner_id, target_key, target_type, deleted_at, updated_at
  from jsonb_populate_recordset(null::public.pabantay_study_bookmarks, changes->'stars')
  on conflict (user_id, target_key) do update set
    updated_at = excluded.updated_at, deleted_at = excluded.deleted_at;

  insert into public.pabantay_study_resume (user_id, slot, payload_json, device_label, updated_at, cleared_at)
  select owner_id, slot, payload_json, device_label, updated_at, cleared_at
  from jsonb_populate_recordset(null::public.pabantay_study_resume, changes->'slots')
  on conflict (user_id, slot) do update set
    updated_at = excluded.updated_at, cleared_at = excluded.cleared_at,
    payload_json = excluded.payload_json, device_label = excluded.device_label;

  insert into public.pabantay_study_versions as v (user_id, revision) values (owner_id, 1)
  on conflict (user_id) do update set revision = v.revision + 1;
  return true;
end;
$$;
revoke all on function public.pabantay_study_snapshot(uuid),
  public.pabantay_study_apply(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.pabantay_study_snapshot(uuid),
  public.pabantay_study_apply(uuid, jsonb, jsonb) to authenticated;

commit;
