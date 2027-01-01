-- Run after study-sync.sql in its disposable database. Preserve a legacy PDF approval.
\set alice '00000000-0000-0000-0000-000000000001'
\set student '{"sub":"00000000-0000-0000-0000-000000000001","email":"alice@cvsu.edu.ph","session_id":"00000000-0000-0000-0000-000000000007"}'
\set admin '{"sub":"00000000-0000-0000-0000-000000000005","session_id":"00000000-0000-0000-0000-000000000006","amr":[{"method":"password"}]}'
insert into public.pabantay_profiles(id) values (:'alice') on conflict do nothing;
insert into auth.sessions(id,user_id) values ('00000000-0000-0000-0000-000000000007', :'alice');
insert into public.pabantay_pdf_access(user_id,status) values (:'alice','approved');
insert into storage.objects values ('pabantay_reviewer','third-year-second-sem/test.pdf');
\ir ../migrations/0010_pabantay_reviewer_access.sql

set role authenticated;
set request.jwt.claims = :'student';
do $$ begin
  assert not has_table_privilege(current_user, 'public.pabantay_reviewer_access', 'insert');
  assert not has_function_privilege('anon','public.pabantay_reviewer_status(boolean)','execute');
  assert public.pabantay_reviewer_reader() is null;
  begin
    perform public.pabantay_pdf_reader();
    raise exception 'PDF-only approval bypassed Reviewer lock';
  exception when insufficient_privilege then null; end;
  assert public.pabantay_reviewer_status(true) = 'pending';
  assert public.pabantay_reviewer_status(true) = 'pending';
  begin
    perform public.pabantay_reviewer_decide(auth.uid(),'approved','pending');
    raise exception 'Student approved own request';
  exception when insufficient_privilege then null; end;
end $$;

set request.jwt.claims = :'admin';
do $$ declare dashboard jsonb := public.pabantay_admin_dashboard();
begin
  assert dashboard #>> '{reviewerRequests,0,status}' = 'pending';
  assert dashboard #>> '{pdfRequests,0,status}' = 'approved';
end $$;
select public.pabantay_reviewer_decide(:'alice','approved','pending');
set request.jwt.claims = :'student';
do $$ begin
  assert public.pabantay_pdf_reader() = auth.uid();
  assert public.pabantay_reviewer_reader() = auth.uid();
end $$;

-- Model a fresh PDF request after Reviewer approval.
reset role;
delete from public.pabantay_pdf_access where user_id = :'alice';
set role authenticated;
do $$ begin
  assert public.pabantay_pdf_reader() is null;
  assert public.pabantay_pdf_status(false) = 'none';
  assert public.pabantay_pdf_status(true) = 'pending';
  assert public.pabantay_pdf_status(true) = 'pending';
  assert public.pabantay_request_pdf('test.pdf') = 'pending';
  assert public.pabantay_reviewer_reader() = auth.uid();
  assert public.pabantay_pdf_reader() is null;
end $$;
set request.jwt.claims = :'admin';
do $$ declare dashboard jsonb := public.pabantay_admin_dashboard();
begin
  assert dashboard #>> '{reviewerRequests,0,status}' = 'approved';
  assert dashboard #>> '{pdfRequests,0,status}' = 'pending';
  assert jsonb_array_length(dashboard->'pdfRequests') = 1;
end $$;
select public.pabantay_pdf_decide(:'alice','approved','pending');
select public.pabantay_pdf_decide(:'alice','revoked','approved');
set request.jwt.claims = :'student';
do $$ begin
  assert public.pabantay_reviewer_reader() = auth.uid();
  assert public.pabantay_pdf_reader() is null;
end $$;
set request.jwt.claims = :'admin';
select public.pabantay_pdf_decide(:'alice','approved','revoked');
set role service_role;
select public.pabantay_record_pdf_link(:'alice','test.pdf');
set role authenticated;
select public.pabantay_reviewer_decide(:'alice','revoked','approved');
set role service_role;
do $$ begin
  perform public.pabantay_record_pdf_link('00000000-0000-0000-0000-000000000001','test.pdf');
  raise exception 'PDF delivered after Reviewer revocation';
exception when insufficient_privilege then
  if sqlerrm <> 'Both approvals required' then raise; end if;
end $$;
\echo 'Reviewer and PDF access checks passed.'
