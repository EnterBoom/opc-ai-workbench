-- OPC V2.2: collaboration loop hardening
-- Run after 008_v21_today_collaboration.sql.
-- Do not edit historical migrations 001-008.

-- 1) Database-level collaboration reference validation.
create or replace function public.validate_task_collaboration_reference() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare task_workspace uuid;
begin
  if tg_table_name = 'tasks' then
    if new.waiting_on_user_id is not null and not exists (
      select 1 from public.workspace_members
      where workspace_id = new.workspace_id and user_id = new.waiting_on_user_id
    ) then
      raise exception 'waiting-on user must belong to workspace';
    end if;
    return new;
  end if;

  if tg_table_name = 'task_collaborators' then
    select workspace_id into task_workspace from public.tasks where id = new.task_id;
    if task_workspace is null or task_workspace is distinct from new.workspace_id then
      raise exception 'collaboration task must belong to workspace';
    end if;
    if not exists (
      select 1 from public.workspace_members
      where workspace_id = new.workspace_id and user_id = new.user_id
    ) then
      raise exception 'collaborator must belong to workspace';
    end if;
    return new;
  end if;

  return new;
end $$;

drop trigger if exists tasks_waiting_on_workspace_guard on public.tasks;
create trigger tasks_waiting_on_workspace_guard
before insert or update of waiting_on_user_id on public.tasks
for each row execute function public.validate_task_collaboration_reference();

drop trigger if exists task_collaborators_workspace_guard on public.task_collaborators;
create trigger task_collaborators_workspace_guard
before insert or update on public.task_collaborators
for each row execute function public.validate_task_collaboration_reference();

-- 2) Replace V2.1 event function with TG_OP-safe implementation.
create or replace function public.log_task_collaboration_event() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare current_workspace uuid;
declare current_task uuid;
-- Compatibility: `current_user` is a PostgreSQL reserved/session identifier.
declare collaborator_user uuid;
declare current_project uuid;
begin
  if tg_table_name = 'tasks' then
    if tg_op = 'INSERT' then
      if new.waiting_on_user_id is not null then
        insert into public.work_events (
          workspace_id, user_id, work_item_id, project_id,
          event_type, from_state, to_state, payload
        ) values (
          new.workspace_id, auth.uid(), new.id, new.project_id,
          'waiting_on_changed', '', new.waiting_on_user_id::text,
          jsonb_build_object('title', new.title, 'waitingOnUserId', new.waiting_on_user_id)
        );
      end if;
      return new;
    end if;

    if tg_op = 'UPDATE' then
      if new.waiting_on_user_id is distinct from old.waiting_on_user_id then
        insert into public.work_events (
          workspace_id, user_id, work_item_id, project_id,
          event_type, from_state, to_state, payload
        ) values (
          new.workspace_id, auth.uid(), new.id, new.project_id,
          'waiting_on_changed',
          coalesce(old.waiting_on_user_id::text, ''),
          coalesce(new.waiting_on_user_id::text, ''),
          jsonb_build_object('title', new.title, 'waitingOnUserId', new.waiting_on_user_id)
        );
      end if;
      return new;
    end if;
  end if;

  if tg_table_name = 'task_collaborators' then
    if tg_op = 'INSERT' then
      current_workspace := new.workspace_id;
      current_task := new.task_id;
      collaborator_user := new.user_id;
    elsif tg_op = 'DELETE' then
      current_workspace := old.workspace_id;
      current_task := old.task_id;
      collaborator_user := old.user_id;
    else
      return coalesce(new, old);
    end if;

    select project_id into current_project from public.tasks where id = current_task;

    insert into public.work_events (
      workspace_id, user_id, work_item_id, project_id,
      event_type, from_state, to_state, payload
    ) values (
      current_workspace, auth.uid(), current_task, current_project,
      case when tg_op = 'INSERT' then 'collaborator_added' else 'collaborator_removed' end,
      case when tg_op = 'DELETE' then collaborator_user::text else '' end,
      case when tg_op = 'INSERT' then collaborator_user::text else '' end,
      jsonb_build_object('userId', collaborator_user)
    );

    return coalesce(new, old);
  end if;

  return coalesce(new, old);
end $$;

drop trigger if exists tasks_waiting_on_event on public.tasks;
create trigger tasks_waiting_on_event
after insert or update of waiting_on_user_id on public.tasks
for each row execute function public.log_task_collaboration_event();

drop trigger if exists task_collaborators_event on public.task_collaborators;
create trigger task_collaborators_event
after insert or delete on public.task_collaborators
for each row execute function public.log_task_collaboration_event();

-- 3) Collaboration notifications. Reuse existing notifications -> outbox -> Feishu path.
create or replace function public.notify_task_collaborator_added() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare task_title text;
begin
  select title into task_title from public.tasks
  where id = new.task_id and workspace_id = new.workspace_id;

  if new.user_id = auth.uid() then
    return new;
  end if;

  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id,
    new.user_id,
    'collaboration',
    '你被加入协作任务',
    coalesce(task_title, '协作任务'),
    'task',
    new.task_id,
    'collaboration:' || new.task_id || ':' || new.user_id || ':' || extract(epoch from new.created_at)::bigint
  ) on conflict (workspace_id, dedupe_key) do nothing;

  return new;
end $$;

drop trigger if exists task_collaborators_notification on public.task_collaborators;
create trigger task_collaborators_notification
after insert on public.task_collaborators
for each row execute function public.notify_task_collaborator_added();

create or replace function public.notify_task_waiting_on_user() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.waiting_on_user_id is null then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.waiting_on_user_id is not distinct from old.waiting_on_user_id then
    return new;
  end if;

  if new.waiting_on_user_id = auth.uid() then
    return new;
  end if;

  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  ) values (
    new.workspace_id,
    new.waiting_on_user_id,
    'waiting_on_you',
    '有一项工作正在等待你',
    new.title,
    'task',
    new.id,
    'waiting_on:' || new.id || ':' || new.waiting_on_user_id || ':' || extract(epoch from clock_timestamp())::bigint
  ) on conflict (workspace_id, dedupe_key) do nothing;

  return new;
end $$;

drop trigger if exists tasks_waiting_on_notification on public.tasks;
create trigger tasks_waiting_on_notification
after insert or update of waiting_on_user_id on public.tasks
for each row execute function public.notify_task_waiting_on_user();

-- 4) Helpful indexes for V2.2 work-pool queries.
create index if not exists task_collaborators_user_workspace_idx
  on public.task_collaborators (user_id, workspace_id, task_id);

create index if not exists tasks_waiting_workspace_user_status_idx
  on public.tasks (workspace_id, waiting_on_user_id, status);

create index if not exists tasks_workspace_assignee_planned_idx
  on public.tasks (workspace_id, assignee_id, planned_date, status);

-- 5) Grant execution on functions that are trigger-only is not required.
-- Existing RLS remains in force; this migration only strengthens references,
-- events, notifications and query support.
