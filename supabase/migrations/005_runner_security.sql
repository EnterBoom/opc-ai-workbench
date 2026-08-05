-- Auditable local Runner lifecycle. Run after 002_team_backend.sql.

-- 002 used one trigger record across multiple table shapes. Keep its checks, but
-- branch by table before reading table-specific fields.
create or replace function public.validate_workspace_reference() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'projects' then
    if new.owner_id is not null and not exists (
      select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id
    ) then raise exception 'project owner must belong to workspace'; end if;
  elsif tg_table_name = 'tasks' then
    if new.assignee_id is not null and not exists (
      select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.assignee_id
    ) then raise exception 'task assignee must belong to workspace'; end if;
  elsif tg_table_name = 'comments' then
    if not (
      (new.target_type = 'project' and exists (select 1 from public.projects where id = new.target_id and workspace_id = new.workspace_id))
      or (new.target_type = 'task' and exists (select 1 from public.tasks where id = new.target_id and workspace_id = new.workspace_id))
      or (new.target_type = 'run' and exists (select 1 from public.assistant_runs where id = new.target_id and workspace_id = new.workspace_id))
    ) then raise exception 'comment target must belong to workspace'; end if;
  elsif tg_table_name = 'assistant_runs' then
    if new.task_id is not null and not exists (
      select 1 from public.tasks where id = new.task_id and workspace_id = new.workspace_id
    ) then raise exception 'run task must belong to workspace'; end if;
  elsif tg_table_name = 'notifications' then
    if not exists (
      select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.user_id
    ) then raise exception 'notification user must belong to workspace'; end if;
  elsif tg_table_name = 'knowledge_items' then
    if not exists (
      select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id
    ) then raise exception 'knowledge owner must belong to workspace'; end if;
  end if;
  return new;
end $$;

alter table public.assistant_runs
  add constraint assistant_runs_status_check
  check (status in ('running', 'proposed', 'failed', 'accepted'));

alter table public.runner_jobs
  add column if not exists run_id uuid unique references public.assistant_runs on delete cascade,
  add column if not exists max_attempts integer not null default 3 check (max_attempts between 1 and 10),
  add column if not exists next_attempt_at timestamptz not null default now(),
  add column if not exists lease_token_hash text,
  add column if not exists last_completion_key text,
  add column if not exists last_completion_response jsonb,
  add column if not exists completed_at timestamptz;

alter table public.runner_jobs
  add constraint runner_jobs_status_check
  check (status in ('queued', 'leased', 'completed', 'failed'));

create table public.runner_job_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces on delete cascade,
  job_id uuid not null references public.runner_jobs on delete cascade,
  runner_id uuid references public.workspace_runners on delete set null,
  event text not null check (event in ('queued', 'claimed', 'renewed', 'lease_expired', 'attempt_failed', 'completed', 'failed', 'runner_revoked', 'accepted')),
  attempt integer not null default 0,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index runner_jobs_claimable_idx
  on public.runner_jobs (workspace_id, next_attempt_at, created_at)
  where status in ('queued', 'leased');
create index runner_job_events_job_idx on public.runner_job_events (job_id, created_at);

alter table public.runner_job_events enable row level security;
create policy runner_job_events_read on public.runner_job_events for select
using (public.is_workspace_member(workspace_id));

drop policy if exists assistant_runs_member_access on public.assistant_runs;
create policy assistant_runs_read on public.assistant_runs for select
using (public.is_workspace_member(workspace_id));
drop policy if exists runners_manage on public.workspace_runners;
create policy runners_admin_read on public.workspace_runners for select
using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create or replace function public.register_workspace_runner(p_workspace_id uuid, p_name text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare raw_token text; created public.workspace_runners%rowtype;
begin
  if not public.has_workspace_role(p_workspace_id, array['owner','admin']::public.workspace_role[]) then
    raise exception 'workspace admin required';
  end if;
  if nullif(btrim(p_name), '') is null then raise exception 'runner name required'; end if;
  raw_token := encode(gen_random_bytes(32), 'hex');
  insert into public.workspace_runners (workspace_id, name, token_hash)
  values (p_workspace_id, left(btrim(p_name), 120), encode(digest(raw_token, 'sha256'), 'hex'))
  returning * into created;
  return jsonb_build_object('id', created.id, 'workspaceId', created.workspace_id, 'name', created.name, 'token', raw_token, 'createdAt', created.created_at);
end $$;

create or replace function public.revoke_workspace_runner(p_workspace_id uuid, p_runner_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_workspace_role(p_workspace_id, array['owner','admin']::public.workspace_role[]) then
    raise exception 'workspace admin required';
  end if;
  update public.workspace_runners set revoked_at = coalesce(revoked_at, now())
  where id = p_runner_id and workspace_id = p_workspace_id;
  if not found then raise exception 'runner not found'; end if;

  with released as (
    update public.runner_jobs
    set status = 'queued', runner_id = null, lease_until = null, lease_token_hash = null,
        attempts = greatest(0, attempts - 1), next_attempt_at = now(), updated_at = now()
    where workspace_id = p_workspace_id and runner_id = p_runner_id and status = 'leased'
    returning id, attempts
  )
  insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt)
  select p_workspace_id, id, p_runner_id, 'runner_revoked', attempts from released;
end $$;

create or replace function public.enqueue_runner_job(
  p_workspace_id uuid,
  p_task_id uuid,
  p_action text,
  p_idempotency_key text,
  p_knowledge_refs text[] default '{}'::text[],
  p_max_attempts integer default 3
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare task_row public.tasks%rowtype; project_row public.projects%rowtype; run_uuid uuid; job_row public.runner_jobs%rowtype;
begin
  if not public.is_workspace_member(p_workspace_id) then raise exception 'workspace member required'; end if;
  if p_action not in ('task_artifact', 'content_draft') then raise exception 'runner action invalid'; end if;
  if p_idempotency_key !~ '^[A-Za-z0-9][A-Za-z0-9:_-]{7,127}$' then raise exception 'idempotency key invalid'; end if;
  if p_max_attempts not between 1 and 10 then raise exception 'max attempts invalid'; end if;
  if cardinality(coalesce(p_knowledge_refs, '{}'::text[])) > 10
    or exists (select 1 from unnest(coalesce(p_knowledge_refs, '{}'::text[])) ref where ref !~ '^kbref:[A-Za-z0-9_-]{22,128}$')
    or cardinality(coalesce(p_knowledge_refs, '{}'::text[])) <> (select count(distinct ref) from unnest(coalesce(p_knowledge_refs, '{}'::text[])) ref)
  then raise exception 'knowledge reference invalid'; end if;

  select * into task_row from public.tasks where id = p_task_id and workspace_id = p_workspace_id;
  if task_row.id is null then raise exception 'task must belong to workspace'; end if;
  select * into project_row from public.projects where id = task_row.project_id and workspace_id = p_workspace_id;
  if project_row.id is null then raise exception 'project must belong to workspace'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_workspace_id::text || ':' || p_idempotency_key, 0));
  select * into job_row from public.runner_jobs where workspace_id = p_workspace_id and idempotency_key = p_idempotency_key;
  if job_row.id is not null then
    return jsonb_build_object('id', job_row.id, 'runId', job_row.run_id, 'status', job_row.status, 'idempotencyKey', job_row.idempotency_key);
  end if;

  run_uuid := gen_random_uuid();
  insert into public.assistant_runs (id, workspace_id, task_id, status)
  values (run_uuid, p_workspace_id, p_task_id, 'running');
  insert into public.runner_jobs (workspace_id, run_id, idempotency_key, status, max_attempts, payload)
  values (
    p_workspace_id,
    run_uuid,
    p_idempotency_key,
    'queued',
    p_max_attempts,
    jsonb_build_object(
      'version', 1,
      'workspaceId', p_workspace_id,
      'action', p_action,
      'project', jsonb_build_object('id', project_row.id, 'name', project_row.name, 'goal', project_row.goal, 'currentStage', project_row.current_stage, 'nextAction', project_row.next_action),
      'task', jsonb_build_object(
        'id', task_row.id, 'title', task_row.title, 'summary', task_row.summary, 'kind', task_row.kind, 'status', task_row.status,
        'metrics', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'operator', operator, 'targetValue', target_value, 'actualValue', actual_value, 'unit', unit) order by id) from public.task_metrics where workspace_id = p_workspace_id and task_id = p_task_id), '[]'::jsonb),
        'checklist', coalesce((select jsonb_agg(jsonb_build_object('title', title, 'done', done) order by id) from public.task_checklist where workspace_id = p_workspace_id and task_id = p_task_id), '[]'::jsonb)
      ),
      'knowledgeRefs', to_jsonb(coalesce(p_knowledge_refs, '{}'::text[]))
    )
  ) returning * into job_row;
  insert into public.runner_job_events (workspace_id, job_id, event) values (p_workspace_id, job_row.id, 'queued');
  return jsonb_build_object('id', job_row.id, 'runId', run_uuid, 'status', job_row.status, 'idempotencyKey', job_row.idempotency_key);
end $$;

create or replace function public.claim_runner_job(p_token text, p_lease_seconds integer default 120) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare runner_row public.workspace_runners%rowtype; job_row public.runner_jobs%rowtype; expired_row public.runner_jobs%rowtype; raw_lease text;
begin
  select * into runner_row from public.workspace_runners
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') for update;
  if runner_row.id is null or runner_row.revoked_at is not null then raise exception 'runner token invalid or revoked'; end if;
  p_lease_seconds := least(900, greatest(15, coalesce(p_lease_seconds, 120)));

  for expired_row in
    select * from public.runner_jobs
    where workspace_id = runner_row.workspace_id and status = 'leased' and lease_until <= now()
    for update skip locked
  loop
    insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt)
    values (expired_row.workspace_id, expired_row.id, expired_row.runner_id, 'lease_expired', expired_row.attempts);
    if expired_row.attempts >= expired_row.max_attempts then
      update public.runner_jobs set status = 'failed', error = 'Runner 租约超时且已达到最大尝试次数', runner_id = null,
        lease_until = null, lease_token_hash = null, completed_at = now(), updated_at = now() where id = expired_row.id;
      update public.assistant_runs set status = 'failed', summary = 'Runner 租约超时且已达到最大尝试次数', completed_at = now() where id = expired_row.run_id and status = 'running';
      insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt)
      values (expired_row.workspace_id, expired_row.id, expired_row.runner_id, 'failed', expired_row.attempts);
    else
      update public.runner_jobs set status = 'queued', runner_id = null, lease_until = null, lease_token_hash = null,
        next_attempt_at = now(), updated_at = now() where id = expired_row.id;
    end if;
  end loop;

  select * into job_row from public.runner_jobs
  where workspace_id = runner_row.workspace_id and status = 'queued' and attempts < max_attempts and next_attempt_at <= now()
  order by next_attempt_at, created_at
  for update skip locked limit 1;
  if job_row.id is null then
    update public.workspace_runners set last_seen_at = now() where id = runner_row.id;
    return null;
  end if;

  raw_lease := encode(gen_random_bytes(32), 'hex');
  update public.runner_jobs set status = 'leased', runner_id = runner_row.id, attempts = attempts + 1,
    lease_until = now() + make_interval(secs => p_lease_seconds), lease_token_hash = encode(digest(raw_lease, 'sha256'), 'hex'),
    last_completion_key = null, last_completion_response = null, updated_at = now()
  where id = job_row.id returning * into job_row;
  update public.workspace_runners set last_seen_at = now() where id = runner_row.id;
  insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt, detail)
  values (job_row.workspace_id, job_row.id, runner_row.id, 'claimed', job_row.attempts, jsonb_build_object('leaseUntil', job_row.lease_until));
  return jsonb_build_object('id', job_row.id, 'workspaceId', job_row.workspace_id, 'runId', job_row.run_id,
    'idempotencyKey', job_row.idempotency_key, 'attempt', job_row.attempts, 'leaseToken', raw_lease,
    'leaseUntil', job_row.lease_until, 'payload', job_row.payload);
end $$;

create or replace function public.renew_runner_job(p_token text, p_job_id uuid, p_lease_token text, p_lease_seconds integer default 120) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare runner_row public.workspace_runners%rowtype; job_row public.runner_jobs%rowtype;
begin
  select * into runner_row from public.workspace_runners where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if runner_row.id is null or runner_row.revoked_at is not null then raise exception 'runner token invalid or revoked'; end if;
  p_lease_seconds := least(900, greatest(15, coalesce(p_lease_seconds, 120)));
  update public.runner_jobs set lease_until = now() + make_interval(secs => p_lease_seconds), updated_at = now()
  where id = p_job_id and workspace_id = runner_row.workspace_id and runner_id = runner_row.id and status = 'leased'
    and lease_until > now() and lease_token_hash = encode(digest(coalesce(p_lease_token, ''), 'sha256'), 'hex')
  returning * into job_row;
  if job_row.id is null then raise exception 'runner lease invalid or expired'; end if;
  update public.workspace_runners set last_seen_at = now() where id = runner_row.id;
  insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt, detail)
  values (job_row.workspace_id, job_row.id, runner_row.id, 'renewed', job_row.attempts, jsonb_build_object('leaseUntil', job_row.lease_until));
  return jsonb_build_object('id', job_row.id, 'leaseUntil', job_row.lease_until);
end $$;

create or replace function public.complete_runner_job(
  p_token text,
  p_job_id uuid,
  p_lease_token text,
  p_completion_key text,
  p_status text,
  p_result jsonb default '{}'::jsonb,
  p_error text default ''
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare runner_row public.workspace_runners%rowtype; job_row public.runner_jobs%rowtype; response jsonb; retry_seconds integer; refs jsonb;
begin
  select * into runner_row from public.workspace_runners where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if runner_row.id is null or runner_row.revoked_at is not null then raise exception 'runner token invalid or revoked'; end if;
  if p_completion_key !~ '^[A-Za-z0-9][A-Za-z0-9:_-]{7,191}$' then raise exception 'completion key invalid'; end if;
  select * into job_row from public.runner_jobs where id = p_job_id and workspace_id = runner_row.workspace_id for update;
  if job_row.id is null then raise exception 'runner job not found'; end if;
  if job_row.last_completion_key = p_completion_key then return job_row.last_completion_response; end if;
  if job_row.status in ('completed', 'failed') then raise exception 'runner job already terminal'; end if;
  if job_row.status <> 'leased' or job_row.runner_id <> runner_row.id or job_row.lease_until <= now()
    or job_row.lease_token_hash <> encode(digest(coalesce(p_lease_token, ''), 'sha256'), 'hex')
  then raise exception 'runner lease invalid or expired'; end if;

  if p_status = 'proposed' then
    if jsonb_typeof(p_result) <> 'object'
      or exists (select 1 from jsonb_object_keys(p_result) key where key not in ('summary','artifact','citations','knowledgeGap','message','suggestedTaskStatus'))
      or nullif(btrim(p_result ->> 'summary'), '') is null or length(p_result ->> 'summary') > 3000
      or nullif(btrim(p_result ->> 'artifact'), '') is null or length(p_result ->> 'artifact') > 100000
      or coalesce(p_result ->> 'suggestedTaskStatus', 'review') not in ('in_progress', 'review', 'done')
      or (p_result ? 'citations' and jsonb_typeof(p_result -> 'citations') <> 'array')
      or p_result::text ~ '(/Users/|/home/|/Volumes/|file://|[A-Za-z]:[/\\])'
    then raise exception 'runner result invalid'; end if;
    refs := coalesce(job_row.payload -> 'knowledgeRefs', '[]'::jsonb);
    if exists (select 1 from jsonb_array_elements_text(coalesce(p_result -> 'citations', '[]'::jsonb)) citation where not refs ? citation) then
      raise exception 'runner citation outside allowed references';
    end if;
    response := jsonb_build_object('id', job_row.id, 'runId', job_row.run_id, 'status', 'completed');
    update public.runner_jobs set status = 'completed', result = p_result, error = null, completed_at = now(),
      lease_until = null, lease_token_hash = null, last_completion_key = p_completion_key,
      last_completion_response = response, updated_at = now() where id = job_row.id;
    update public.assistant_runs set status = 'proposed', summary = left(p_result ->> 'summary', 3000), artifact = p_result, completed_at = now()
    where id = job_row.run_id and status = 'running';
    if not found then raise exception 'assistant run state invalid'; end if;
    insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt)
    values (job_row.workspace_id, job_row.id, runner_row.id, 'completed', job_row.attempts);
    return response;
  elsif p_status = 'failed' then
    if coalesce(p_error, '') ~ '(/Users/|/home/|/Volumes/|file://|[A-Za-z]:[/\\])' then raise exception 'runner error contains local path'; end if;
    insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt, detail)
    values (job_row.workspace_id, job_row.id, runner_row.id, 'attempt_failed', job_row.attempts, jsonb_build_object('error', left(coalesce(p_error, 'Runner 执行失败'), 500)));
    if job_row.attempts < job_row.max_attempts then
      retry_seconds := least(60, power(2, greatest(0, job_row.attempts - 1))::integer);
      response := jsonb_build_object('id', job_row.id, 'runId', job_row.run_id, 'status', 'queued', 'retryAfterSeconds', retry_seconds);
      update public.runner_jobs set status = 'queued', runner_id = null, lease_until = null, lease_token_hash = null,
        error = left(coalesce(nullif(p_error, ''), 'Runner 执行失败'), 3000), next_attempt_at = now() + make_interval(secs => retry_seconds),
        last_completion_key = p_completion_key, last_completion_response = response, updated_at = now() where id = job_row.id;
    else
      response := jsonb_build_object('id', job_row.id, 'runId', job_row.run_id, 'status', 'failed');
      update public.runner_jobs set status = 'failed', runner_id = null, lease_until = null, lease_token_hash = null,
        error = left(coalesce(nullif(p_error, ''), 'Runner 执行失败'), 3000), completed_at = now(),
        last_completion_key = p_completion_key, last_completion_response = response, updated_at = now() where id = job_row.id;
      update public.assistant_runs set status = 'failed', summary = left(coalesce(nullif(p_error, ''), 'Runner 执行失败'), 3000), completed_at = now()
      where id = job_row.run_id and status = 'running';
      if not found then raise exception 'assistant run state invalid'; end if;
      insert into public.runner_job_events (workspace_id, job_id, runner_id, event, attempt)
      values (job_row.workspace_id, job_row.id, runner_row.id, 'failed', job_row.attempts);
    end if;
    return response;
  end if;
  raise exception 'runner completion status invalid';
end $$;

create or replace function public.accept_assistant_run(p_workspace_id uuid, p_run_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare run_row public.assistant_runs%rowtype; job_row public.runner_jobs%rowtype;
begin
  if not public.is_workspace_member(p_workspace_id) then raise exception 'workspace member required'; end if;
  update public.assistant_runs set status = 'accepted'
  where id = p_run_id and workspace_id = p_workspace_id and status = 'proposed' returning * into run_row;
  if run_row.id is null then raise exception 'assistant run is not proposed'; end if;
  select * into job_row from public.runner_jobs where run_id = run_row.id;
  if job_row.id is not null then
    insert into public.runner_job_events (workspace_id, job_id, event, attempt)
    values (p_workspace_id, job_row.id, 'accepted', job_row.attempts);
  end if;
  return jsonb_build_object('id', run_row.id, 'status', run_row.status);
end $$;

revoke all on function public.register_workspace_runner(uuid, text) from public;
revoke all on function public.revoke_workspace_runner(uuid, uuid) from public;
revoke all on function public.enqueue_runner_job(uuid, uuid, text, text, text[], integer) from public;
revoke all on function public.claim_runner_job(text, integer) from public;
revoke all on function public.renew_runner_job(text, uuid, text, integer) from public;
revoke all on function public.complete_runner_job(text, uuid, text, text, text, jsonb, text) from public;
revoke all on function public.accept_assistant_run(uuid, uuid) from public;
grant execute on function public.register_workspace_runner(uuid, text) to authenticated;
grant execute on function public.revoke_workspace_runner(uuid, uuid) to authenticated;
grant execute on function public.enqueue_runner_job(uuid, uuid, text, text, text[], integer) to authenticated;
grant execute on function public.accept_assistant_run(uuid, uuid) to authenticated;
grant execute on function public.claim_runner_job(text, integer) to anon, authenticated;
grant execute on function public.renew_runner_job(text, uuid, text, integer) to anon, authenticated;
grant execute on function public.complete_runner_job(text, uuid, text, text, text, jsonb, text) to anon, authenticated;
