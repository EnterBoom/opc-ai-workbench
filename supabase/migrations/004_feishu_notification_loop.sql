-- OPC V1 Feishu member binding and notification delivery. Run after 002_team_backend.sql.

alter table public.feishu_user_bindings drop column if exists access_token_ciphertext;
alter table public.feishu_user_bindings add column if not exists workspace_id uuid references public.workspaces on delete cascade;
alter table public.feishu_user_bindings add column if not exists chat_id text;
alter table public.feishu_user_bindings add column if not exists updated_at timestamptz not null default now();
create unique index if not exists feishu_user_bindings_workspace_open_id on public.feishu_user_bindings (workspace_id, open_id);
alter table public.tasks add column if not exists blocker text not null default '';

create table if not exists public.feishu_binding_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  workspace_id uuid not null references public.workspaces on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.feishu_events (
  message_id text primary key,
  open_id text not null,
  command_type text not null,
  status text not null check (status in ('processing', 'succeeded', 'failed')),
  attempts integer not null default 1,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_outbox add column if not exists updated_at timestamptz not null default now();
alter table public.notification_outbox add column if not exists sent_at timestamptz;
alter table public.notification_outbox drop constraint if exists notification_outbox_status_check;
alter table public.notification_outbox add constraint notification_outbox_status_check check (status in ('pending', 'processing', 'sent', 'failed'));

-- 002 used one boolean chain across heterogeneous NEW records. PostgreSQL may
-- evaluate a field before its table-name guard, so branch by table first.
create or replace function public.validate_workspace_reference() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'projects' then
    if new.owner_id is not null and not exists (select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id) then raise exception 'project owner must belong to workspace'; end if;
  elsif tg_table_name = 'tasks' then
    if new.assignee_id is not null and not exists (select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.assignee_id) then raise exception 'task assignee must belong to workspace'; end if;
  elsif tg_table_name = 'comments' then
    if not (
      (new.target_type = 'project' and exists (select 1 from public.projects where id = new.target_id and workspace_id = new.workspace_id))
      or (new.target_type = 'task' and exists (select 1 from public.tasks where id = new.target_id and workspace_id = new.workspace_id))
      or (new.target_type = 'run' and exists (select 1 from public.assistant_runs where id = new.target_id and workspace_id = new.workspace_id))
    ) then raise exception 'comment target must belong to workspace'; end if;
  elsif tg_table_name = 'assistant_runs' then
    if new.task_id is not null and not exists (select 1 from public.tasks where id = new.task_id and workspace_id = new.workspace_id) then raise exception 'run task must belong to workspace'; end if;
  elsif tg_table_name = 'notifications' then
    if not exists (select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.user_id) then raise exception 'notification user must belong to workspace'; end if;
  elsif tg_table_name = 'knowledge_items' then
    if not exists (select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id) then raise exception 'knowledge owner must belong to workspace'; end if;
  end if;
  return new;
end $$;

alter table public.feishu_binding_codes enable row level security;
alter table public.feishu_events enable row level security;
create policy feishu_binding_codes_self on public.feishu_binding_codes for select using (user_id = auth.uid());
create policy feishu_binding_codes_create_self on public.feishu_binding_codes for insert with check (user_id = auth.uid() and public.is_workspace_member(workspace_id));
create policy feishu_binding_codes_delete_self on public.feishu_binding_codes for delete using (user_id = auth.uid());

create or replace function public.create_feishu_binding_code(target_workspace uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare raw_code text; expires timestamptz := now() + interval '10 minutes';
begin
  if auth.uid() is null or not public.is_workspace_member(target_workspace) then raise exception 'workspace membership required'; end if;
  delete from public.feishu_binding_codes where user_id = auth.uid() and workspace_id = target_workspace and used_at is null;
  raw_code := encode(gen_random_bytes(6), 'hex');
  insert into public.feishu_binding_codes (user_id, workspace_id, code_hash, expires_at)
  values (auth.uid(), target_workspace, encode(digest(raw_code, 'sha256'), 'hex'), expires);
  return jsonb_build_object('code', raw_code, 'expiresAt', expires);
end $$;

create or replace function public.redeem_feishu_binding_code(raw_code text, sender_open_id text, sender_chat_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare binding_code public.feishu_binding_codes%rowtype; workspace_name text;
begin
  if sender_open_id = '' or sender_chat_id = '' then raise exception 'feishu identity missing'; end if;
  select * into binding_code from public.feishu_binding_codes
  where code_hash = encode(digest(lower(btrim(raw_code)), 'sha256'), 'hex')
  for update;
  if binding_code.id is null or binding_code.expires_at <= now() then raise exception 'binding code is invalid or expired'; end if;
  if binding_code.used_at is null then
    insert into public.feishu_user_bindings (user_id, workspace_id, open_id, chat_id, updated_at)
    values (binding_code.user_id, binding_code.workspace_id, sender_open_id, sender_chat_id, now())
    on conflict (user_id) do update set workspace_id = excluded.workspace_id, open_id = excluded.open_id, chat_id = excluded.chat_id, updated_at = now();
    update public.feishu_binding_codes set used_at = now() where id = binding_code.id;
  elsif not exists (
    select 1 from public.feishu_user_bindings
    where user_id = binding_code.user_id and workspace_id = binding_code.workspace_id and open_id = sender_open_id and chat_id = sender_chat_id
  ) then raise exception 'binding code was already used';
  end if;
  select name into workspace_name from public.workspaces where id = binding_code.workspace_id;
  return jsonb_build_object('user_id', binding_code.user_id, 'workspace_id', binding_code.workspace_id, 'open_id', sender_open_id, 'chat_id', sender_chat_id, 'workspace_name', workspace_name);
end $$;

create or replace function public.claim_feishu_event(event_message_id text, sender_open_id text, command_name text) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.feishu_events (message_id, open_id, command_type, status)
  values (left(event_message_id, 180), left(sender_open_id, 180), left(command_name, 40), 'processing')
  on conflict do nothing;
  if found then return true; end if;
  update public.feishu_events set status = 'processing', attempts = attempts + 1, error = null, updated_at = now()
  where message_id = event_message_id and (status = 'failed' or (status = 'processing' and updated_at < now() - interval '5 minutes'));
  return found;
end $$;

create or replace function public.finish_feishu_event(event_message_id text, result_status text, error_message text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if result_status not in ('succeeded', 'failed') then raise exception 'invalid event status'; end if;
  update public.feishu_events set status = result_status, error = nullif(left(error_message, 500), ''), updated_at = now()
  where message_id = event_message_id;
end $$;

create or replace function public.feishu_complete_task(sender_open_id text, target_task uuid, event_message_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare binding public.feishu_user_bindings%rowtype; task_row public.tasks%rowtype; project_closing boolean := false;
begin
  select * into binding from public.feishu_user_bindings where open_id = sender_open_id;
  select * into task_row from public.tasks where id = target_task and workspace_id = binding.workspace_id and assignee_id = binding.user_id;
  if binding.user_id is null or task_row.id is null then raise exception 'assigned task not found'; end if;
  update public.task_checklist set done = true, completed_at = coalesce(completed_at, now()) where workspace_id = binding.workspace_id and task_id = task_row.id;
  update public.tasks set status = 'done', blocker = '', updated_at = now() where id = task_row.id and workspace_id = binding.workspace_id;
  if not exists (select 1 from public.tasks where workspace_id = binding.workspace_id and project_id = task_row.project_id and status <> 'done') then
    update public.projects set status = 'closing', updated_at = now() where id = task_row.project_id and workspace_id = binding.workspace_id and status in ('active', 'waiting');
    project_closing := found;
  end if;
  return jsonb_build_object('id', task_row.id, 'title', task_row.title, 'project_closing', project_closing, 'event_id', event_message_id);
end $$;

create or replace function public.feishu_wait_task(sender_open_id text, target_task uuid, blocker_text text, event_message_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare binding public.feishu_user_bindings%rowtype; task_row public.tasks%rowtype;
begin
  if nullif(btrim(blocker_text), '') is null then raise exception 'waiting reason required'; end if;
  select * into binding from public.feishu_user_bindings where open_id = sender_open_id;
  select * into task_row from public.tasks where id = target_task and workspace_id = binding.workspace_id and assignee_id = binding.user_id;
  if binding.user_id is null or task_row.id is null then raise exception 'assigned task not found'; end if;
  if task_row.status = 'done' then raise exception 'completed task cannot be moved to waiting'; end if;
  update public.tasks set status = 'waiting', blocker = left(btrim(blocker_text), 600), updated_at = now() where id = task_row.id and workspace_id = binding.workspace_id;
  return jsonb_build_object('id', task_row.id, 'title', task_row.title, 'event_id', event_message_id);
end $$;

create or replace function public.enqueue_notification_outbox() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  insert into public.notification_outbox (notification_id, channel) values (new.id, 'feishu') on conflict do nothing;
  return new;
end $$;
create trigger notifications_feishu_outbox after insert on public.notifications for each row execute function public.enqueue_notification_outbox();

create or replace function public.notify_task_assignment() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.assignee_id is not null and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    insert into public.notifications (workspace_id, user_id, type, title, body, target_type, target_id, dedupe_key)
    values (new.workspace_id, new.assignee_id, 'assignment', '你被指派了任务', new.title, 'task', new.id, 'assignment:' || new.id || ':' || new.assignee_id)
    on conflict (workspace_id, dedupe_key) do nothing;
  end if;
  return new;
end $$;
create trigger tasks_assignment_notification after insert or update of assignee_id on public.tasks for each row execute function public.notify_task_assignment();

create or replace function public.notify_comment_mention() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare comment_row public.comments%rowtype; author_name text;
begin
  select * into comment_row from public.comments where id = new.comment_id;
  select coalesce(nullif(display_name, ''), '成员') into author_name from public.profiles where id = comment_row.author_id;
  insert into public.notifications (workspace_id, user_id, type, title, body, target_type, target_id, dedupe_key)
  values (comment_row.workspace_id, new.user_id, 'mention', author_name || ' @了你', '请在 OPC 查看评论', comment_row.target_type, comment_row.target_id, 'mention:' || new.comment_id || ':' || new.user_id)
  on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;
create trigger comment_mentions_notification after insert on public.comment_mentions for each row execute function public.notify_comment_mention();

create or replace function public.notify_codex_status() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare recipient uuid; task_title text;
begin
  if new.status not in ('proposed', 'completed', 'failed') or (tg_op = 'UPDATE' and new.status is not distinct from old.status) then return new; end if;
  select coalesce(task.assignee_id, project.owner_id), task.title into recipient, task_title
  from public.tasks task join public.projects project on project.id = task.project_id and project.workspace_id = task.workspace_id
  where task.id = new.task_id and task.workspace_id = new.workspace_id;
  if recipient is not null then
    insert into public.notifications (workspace_id, user_id, type, title, body, target_type, target_id, dedupe_key)
    values (new.workspace_id, recipient, case when new.status = 'failed' then 'codex_failed' else 'codex_completed' end, case when new.status = 'failed' then 'Codex 执行失败' else 'Codex 候选产物已完成' end, coalesce(task_title, ''), 'run', new.id, 'run:' || new.id || ':' || new.status)
    on conflict (workspace_id, dedupe_key) do nothing;
  end if;
  return new;
end $$;
create trigger assistant_runs_status_notification after insert or update of status on public.assistant_runs for each row execute function public.notify_codex_status();

create or replace function public.enqueue_due_notifications(today_key date) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare inserted_count integer;
begin
  insert into public.notifications (workspace_id, user_id, type, title, body, target_type, target_id, dedupe_key)
  select task.workspace_id, coalesce(task.assignee_id, workspace.owner_id), case when task.end_date < today_key then 'overdue' else 'due' end,
    case when task.end_date < today_key then '任务已逾期' else '任务今天到期' end, task.title, 'task', task.id,
    (case when task.end_date < today_key then 'overdue:' else 'due:' end) || task.id || ':' || today_key
  from public.tasks task join public.workspaces workspace on workspace.id = task.workspace_id
  where task.status <> 'done' and task.end_date is not null and task.end_date <= today_key
  on conflict (workspace_id, dedupe_key) do nothing;
  get diagnostics inserted_count = row_count;
  return inserted_count;
end $$;

create or replace function public.claim_feishu_outbox(batch_size integer default 20)
returns table(id uuid, chat_id text, title text, body text)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return query
  with claimed as (
    select outbox.id from public.notification_outbox outbox
    join public.notifications notification on notification.id = outbox.notification_id
    join public.feishu_user_bindings binding on binding.user_id = notification.user_id and binding.workspace_id = notification.workspace_id
    where (outbox.status = 'pending' and outbox.next_attempt_at <= now()) or (outbox.status = 'processing' and outbox.updated_at < now() - interval '5 minutes')
    order by outbox.created_at
    for update of outbox skip locked
    limit greatest(1, least(batch_size, 100))
  ), updated as (
    update public.notification_outbox outbox set status = 'processing', attempts = attempts + 1, updated_at = now()
    from claimed where outbox.id = claimed.id returning outbox.id, outbox.notification_id
  )
  select updated.id, binding.chat_id, notification.title, notification.body
  from updated join public.notifications notification on notification.id = updated.notification_id
  join public.feishu_user_bindings binding on binding.user_id = notification.user_id and binding.workspace_id = notification.workspace_id;
end $$;

create or replace function public.finish_feishu_outbox(outbox_id uuid, delivered boolean, error_message text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare current_attempts integer;
begin
  select attempts into current_attempts from public.notification_outbox where id = outbox_id for update;
  if current_attempts is null then raise exception 'outbox item not found'; end if;
  if delivered then
    update public.notification_outbox set status = 'sent', error = null, sent_at = now(), updated_at = now() where id = outbox_id;
  else
    update public.notification_outbox set status = case when current_attempts >= 5 then 'failed' else 'pending' end,
      error = nullif(left(error_message, 500), ''), next_attempt_at = now() + interval '1 minute' * power(2, least(current_attempts, 6)), updated_at = now()
    where id = outbox_id;
  end if;
end $$;

revoke all on function public.create_feishu_binding_code(uuid) from public;
revoke all on function public.redeem_feishu_binding_code(text, text, text) from public;
revoke all on function public.claim_feishu_event(text, text, text) from public;
revoke all on function public.finish_feishu_event(text, text, text) from public;
revoke all on function public.feishu_complete_task(text, uuid, text) from public;
revoke all on function public.feishu_wait_task(text, uuid, text, text) from public;
revoke all on function public.enqueue_due_notifications(date) from public;
revoke all on function public.claim_feishu_outbox(integer) from public;
revoke all on function public.finish_feishu_outbox(uuid, boolean, text) from public;
grant execute on function public.create_feishu_binding_code(uuid) to authenticated;
grant execute on function public.redeem_feishu_binding_code(text, text, text) to service_role;
grant execute on function public.claim_feishu_event(text, text, text) to service_role;
grant execute on function public.finish_feishu_event(text, text, text) to service_role;
grant execute on function public.feishu_complete_task(text, uuid, text) to service_role;
grant execute on function public.feishu_wait_task(text, uuid, text, text) to service_role;
grant execute on function public.enqueue_due_notifications(date) to service_role;
grant execute on function public.claim_feishu_outbox(integer) to service_role;
grant execute on function public.finish_feishu_outbox(uuid, boolean, text) to service_role;
