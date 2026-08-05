begin;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
\ir ../supabase/migrations/001_opc_v1.sql
\ir ../supabase/migrations/002_team_backend.sql
\ir ../supabase/migrations/005_runner_security.sql

select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', false);
insert into auth.users (id, email, raw_user_meta_data)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'runner-test@example.com', '{"display_name":"Runner Test"}');

do $$
declare
  ws uuid;
  runner_a jsonb;
  runner_b jsonb;
  token_a text;
  token_b text;
  queued jsonb;
  duplicate jsonb;
  claim_a jsonb;
  claim_b jsonb;
  first_response jsonb;
  second_response jsonb;
  rejected boolean;
begin
  select id into ws from public.workspaces where owner_id = auth.uid() and kind = 'personal';
  insert into public.projects (id, workspace_id, name, goal, status, owner_id)
  values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', ws, 'Runner 项目', '验证 Runner', 'active', auth.uid());
  insert into public.tasks (id, workspace_id, project_id, title, summary, status, assignee_id)
  values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', ws, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'Runner 任务', '保持真实任务不变', 'planned', auth.uid());
  insert into public.task_metrics (id, workspace_id, task_id, name, operator, target_value, unit)
  values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '候选产物', 'gte', 1, '份');
  insert into public.task_checklist (id, workspace_id, task_id, title)
  values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '人工确认结果');
  runner_a := public.register_workspace_runner(ws, 'Runner A');
  runner_b := public.register_workspace_runner(ws, 'Runner B');
  token_a := runner_a ->> 'token';
  token_b := runner_b ->> 'token';

  queued := public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:competition', '{}'::text[], 3);
  duplicate := public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:competition', '{}'::text[], 3);
  if queued ->> 'id' <> duplicate ->> 'id' or (select count(*) from public.runner_jobs where idempotency_key = 'request:competition') <> 1 then
    raise exception 'duplicate enqueue created another job';
  end if;
  claim_a := public.claim_runner_job(token_a, 60);
  claim_b := public.claim_runner_job(token_b, 60);
  if claim_a is null or claim_b is not null then raise exception 'claim competition failed'; end if;
  first_response := public.complete_runner_job(token_a, (claim_a ->> 'id')::uuid, claim_a ->> 'leaseToken', 'request:competition:1', 'proposed',
    '{"summary":"候选","artifact":"# 候选","citations":[],"knowledgeGap":true,"message":"待人工确认","suggestedTaskStatus":"done"}'::jsonb, '');
  second_response := public.complete_runner_job(token_a, (claim_a ->> 'id')::uuid, claim_a ->> 'leaseToken', 'request:competition:1', 'proposed',
    '{"summary":"候选","artifact":"# 候选","citations":[],"knowledgeGap":true,"message":"待人工确认","suggestedTaskStatus":"done"}'::jsonb, '');
  if first_response <> second_response then raise exception 'duplicate completion was not idempotent'; end if;
  perform public.accept_assistant_run(ws, (queued ->> 'runId')::uuid);
  if (select status from public.tasks where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc') <> 'planned'
    or (select done from public.task_checklist where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee') then
    raise exception 'Runner changed real task state';
  end if;

  queued := public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:retry-test', '{}'::text[], 2);
  claim_a := public.claim_runner_job(token_a, 60);
  first_response := public.complete_runner_job(token_a, (claim_a ->> 'id')::uuid, claim_a ->> 'leaseToken', 'request:retry-test:1', 'failed', '{}'::jsonb, 'controlled failure');
  if first_response ->> 'status' <> 'queued' then raise exception 'failed attempt did not requeue'; end if;
  update public.runner_jobs set next_attempt_at = now() where id = (claim_a ->> 'id')::uuid;
  claim_b := public.claim_runner_job(token_b, 60);
  second_response := public.complete_runner_job(token_b, (claim_b ->> 'id')::uuid, claim_b ->> 'leaseToken', 'request:retry-test:2', 'failed', '{}'::jsonb, 'controlled failure');
  if second_response ->> 'status' <> 'failed' or (select status from public.assistant_runs where id = (queued ->> 'runId')::uuid) <> 'failed' then
    raise exception 'retry exhaustion did not fail run';
  end if;

  perform public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:lease-test', '{}'::text[], 2);
  claim_a := public.claim_runner_job(token_a, 60);
  update public.runner_jobs set lease_until = now() - interval '1 second' where id = (claim_a ->> 'id')::uuid;
  claim_b := public.claim_runner_job(token_b, 60);
  if claim_b ->> 'id' <> claim_a ->> 'id' or (claim_b ->> 'attempt')::integer <> 2 then raise exception 'expired lease was not safely reclaimed'; end if;

  perform public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:revoke-test', '{}'::text[], 3);
  claim_a := public.claim_runner_job(token_a, 60);
  perform public.revoke_workspace_runner(ws, (runner_a ->> 'id')::uuid);
  if (select status from public.runner_jobs where id = (claim_a ->> 'id')::uuid) <> 'queued' then raise exception 'revocation did not release lease'; end if;
  rejected := false;
  begin perform public.claim_runner_job(token_a, 60); exception when others then rejected := true; end;
  if not rejected then raise exception 'revoked token still works'; end if;

  rejected := false;
  begin perform public.enqueue_runner_job(gen_random_uuid(), 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:bad-workspace', '{}'::text[], 2); exception when others then rejected := true; end;
  if not rejected then raise exception 'illegal workspace accepted'; end if;
  rejected := false;
  begin perform public.enqueue_runner_job(ws, 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'task_artifact', 'request:bad-ref', array['/Users/private.md'], 2); exception when others then rejected := true; end;
  if not rejected then raise exception 'illegal knowledge reference accepted'; end if;
  if (select count(*) from public.runner_job_events) < 12 then raise exception 'audit events missing'; end if;
end $$;

select 'runner_lifecycle_ok';
rollback;
