#!/usr/bin/env bash
# Run as an unprivileged user with PostgreSQL server binaries installed.
# Optionally set PG_BINDIR to choose a specific PostgreSQL version.
set -euo pipefail

cd "$(dirname "$0")"
bin="${PG_BINDIR:-$(pg_config --bindir)}"
work="$(mktemp -d /tmp/pabantay-sync.XXXXXXXX)"
cleanup() {
  if [[ -e "$work/data/postmaster.pid" ]]; then
    "$bin/pg_ctl" -D "$work/data" -m immediate -w stop >/dev/null
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT

# Never use a linked Supabase project, an existing database or a TCP listener.
unset PGHOSTADDR PGSERVICE PGOPTIONS
"$bin/initdb" -D "$work/data" -U postgres --auth=trust --no-locale --encoding=UTF8 >/dev/null
"$bin/pg_ctl" -D "$work/data" -l "$work/log" -o "-k $work -h '' -c wal_level=logical" -w start >/dev/null
run_study_sql() {
  "$bin/psql" -X -qAt -v ON_ERROR_STOP=1 -h "$work" -U postgres -d postgres "$@"
}
run_study_sql -f study-sync.sql
run_study_sql -f reviewer-access.sql

# Race two offline clients with the same starting revision. Hold the transaction
# open briefly to exercise the advisory lock even on a fast local database.
race_study_write() {
  run_study_sql -v lesson="$1" <<'SQL'
begin;
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002","email":"bob@cvsu.edu.ph"}';
select public.pabantay_study_apply(auth.uid(), '{"revision":0,"marks":[],"stars":[],"slots":[]}',
  jsonb_build_object('marks','[]'::jsonb, 'slots','[]'::jsonb, 'stars',
    jsonb_build_array(jsonb_build_object('user_id',auth.uid(), 'target_type','lesson',
      'target_key',:'lesson', 'updated_at',now()))));
do $$ begin perform pg_sleep(0.1); end $$;
commit;
SQL
}
race_study_write lesson:1 > "$work/one" &
one=$!
race_study_write lesson:2 > "$work/two" &
two=$!
wait "$one"
wait "$two"
[[ "$(sort "$work/one" "$work/two")" == $'f\nt' ]] || {
  echo 'Two clients racing the same revision must yield one success and one retry.' >&2
  exit 1
}
"$bin/psql" --version
echo 'Study sync SQL checks passed in a disposable PostgreSQL cluster.'
