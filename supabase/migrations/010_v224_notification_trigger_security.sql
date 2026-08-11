-- OPC V2.2.4: trusted notification trigger execution without client forgery.
-- Run after 009_v22_collaboration_loop.sql. Do not edit migrations 001-009.

begin;

-- Automatic notifications are database-owned. Clients keep recipient-scoped
-- read/update access, but lose generic INSERT access added by migration 008.
drop policy if exists notifications_insert on public.notifications;
drop policy if exists notification_outbox_insert on public.notification_outbox;
revoke insert on table public.notifications from public, anon, authenticated;
revoke insert on table public.notification_outbox from public, anon, authenticated;

create or replace function public.enqueue_notification_outbox() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
begin
  if tg_op <> 'INSERT' or tg_table_schema <> 'public' or tg_table_name <> 'notifications' then
    raise exception 'notification outbox function is trigger-only';
  end if;
  if not exists (
    select 1
    from public.notifications notification
    join public.workspace_members member
      on member.workspace_id = notification.workspace_id
     and member.user_id = notification.user_id
    where notification.id = new.id
      and notification.workspace_id = new.workspace_id
      and notification.user_id = new.user_id
  ) then
    raise exception 'outbox notification recipient must belong to workspace';
  end if;
  insert into public.notification_outbox (notification_id, channel)
  values (new.id, 'feishu')
  on conflict (notification_id, channel) do nothing;
  return new;
end $$;

create or replace function public.notify_task_assignment() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
begin
  if tg_table_schema <> 'public' or tg_table_name <> 'tasks' or tg_op not in ('INSERT', 'UPDATE') then
    raise exception 'task assignment notification function is trigger-only';
  end if;
  if tg_op = 'UPDATE' and new.assignee_id is not distinct from old.assignee_id then
    return new;
  end if;
  if new.assignee_id is null then
    return new;
  end if;
  if not exists (
    select 1
    from public.tasks task
    join public.workspace_members member
      on member.workspace_id = task.workspace_id
     and member.user_id = task.assignee_id
    where task.id = new.id
      and task.workspace_id = new.workspace_id
      and task.assignee_id = new.assignee_id
  ) then
    raise exception 'task assignee must belong to task workspace';
  end if;
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id, new.assignee_id, 'assignment', '你被指派了任务', new.title,
    'task', new.id, 'assignment:' || new.id || ':' || new.assignee_id
  ) on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;

create or replace function public.notify_task_collaborator_added() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
declare task_title text;
begin
  if tg_op <> 'INSERT' or tg_table_schema <> 'public' or tg_table_name <> 'task_collaborators' then
    raise exception 'collaborator notification function is trigger-only';
  end if;
  select task.title into task_title
  from public.tasks task
  join public.workspace_members member
    on member.workspace_id = task.workspace_id
   and member.user_id = new.user_id
  where task.id = new.task_id
    and task.workspace_id = new.workspace_id;
  if not found then
    raise exception 'collaborator and task must belong to workspace';
  end if;
  if new.user_id = auth.uid() then
    return new;
  end if;
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id, new.user_id, 'collaboration', '你被加入协作任务', task_title,
    'task', new.task_id,
    'collaboration:' || new.task_id || ':' || new.user_id || ':' || extract(epoch from new.created_at)::bigint
  ) on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;

create or replace function public.notify_task_waiting_on_user() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
begin
  if tg_table_schema <> 'public' or tg_table_name <> 'tasks' or tg_op not in ('INSERT', 'UPDATE') then
    raise exception 'waiting notification function is trigger-only';
  end if;
  if tg_op = 'UPDATE' and new.waiting_on_user_id is not distinct from old.waiting_on_user_id then
    return new;
  end if;
  if new.waiting_on_user_id is null then
    return new;
  end if;
  if not exists (
    select 1
    from public.tasks task
    join public.workspace_members member
      on member.workspace_id = task.workspace_id
     and member.user_id = task.waiting_on_user_id
    where task.id = new.id
      and task.workspace_id = new.workspace_id
      and task.waiting_on_user_id = new.waiting_on_user_id
  ) then
    raise exception 'waiting target must belong to task workspace';
  end if;
  if new.waiting_on_user_id = auth.uid() then
    return new;
  end if;
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id, new.waiting_on_user_id, 'waiting_on_you',
    '有一项工作正在等待你', new.title, 'task', new.id,
    'waiting_on:' || new.id || ':' || new.waiting_on_user_id || ':' || extract(epoch from clock_timestamp())::bigint
  ) on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;

create or replace function public.notify_comment_mention() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
declare comment_row public.comments%rowtype; author_name text;
begin
  if tg_op <> 'INSERT' or tg_table_schema <> 'public' or tg_table_name <> 'comment_mentions' then
    raise exception 'mention notification function is trigger-only';
  end if;
  select * into comment_row
  from public.comments comment
  where comment.id = new.comment_id;
  if comment_row.id is null
     or not exists (
       select 1 from public.workspace_members member
       where member.workspace_id = comment_row.workspace_id and member.user_id = new.user_id
     )
     or not exists (
       select 1 from public.workspace_members member
       where member.workspace_id = comment_row.workspace_id and member.user_id = comment_row.author_id
     ) then
    raise exception 'comment author and mentioned user must belong to workspace';
  end if;
  select coalesce(nullif(profile.display_name, ''), '成员') into author_name
  from public.profiles profile
  where profile.id = comment_row.author_id;
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    comment_row.workspace_id, new.user_id, 'mention', coalesce(author_name, '成员') || ' @了你',
    '请在 OPC 查看评论', comment_row.target_type, comment_row.target_id,
    'mention:' || new.comment_id || ':' || new.user_id
  ) on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;

create or replace function public.notify_codex_status() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp as $$
declare recipient uuid; task_title text;
begin
  if tg_table_schema <> 'public' or tg_table_name <> 'assistant_runs' or tg_op not in ('INSERT', 'UPDATE') then
    raise exception 'Codex status notification function is trigger-only';
  end if;
  if new.status not in ('proposed', 'completed', 'failed') then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;
  select coalesce(task.assignee_id, project.owner_id), task.title into recipient, task_title
  from public.tasks task
  join public.projects project
    on project.id = task.project_id
   and project.workspace_id = task.workspace_id
  where task.id = new.task_id
    and task.workspace_id = new.workspace_id;
  if recipient is null then
    return new;
  end if;
  if not exists (
    select 1 from public.workspace_members member
    where member.workspace_id = new.workspace_id and member.user_id = recipient
  ) then
    raise exception 'Codex notification recipient must belong to run workspace';
  end if;
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id, recipient,
    case when new.status = 'failed' then 'codex_failed' else 'codex_completed' end,
    case when new.status = 'failed' then 'Codex 执行失败' else 'Codex 候选产物已完成' end,
    coalesce(task_title, ''), 'run', new.id, 'run:' || new.id || ':' || new.status
  ) on conflict (workspace_id, dedupe_key) do nothing;
  return new;
end $$;

-- Trigger execution does not require API roles to have EXECUTE on these
-- trigger-only functions. Remove the default PUBLIC grant explicitly.
revoke all on function public.enqueue_notification_outbox() from public, anon, authenticated, service_role;
revoke all on function public.notify_task_assignment() from public, anon, authenticated, service_role;
revoke all on function public.notify_task_collaborator_added() from public, anon, authenticated, service_role;
revoke all on function public.notify_task_waiting_on_user() from public, anon, authenticated, service_role;
revoke all on function public.notify_comment_mention() from public, anon, authenticated, service_role;
revoke all on function public.notify_codex_status() from public, anon, authenticated, service_role;

commit;
