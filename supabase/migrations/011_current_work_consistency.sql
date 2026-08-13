-- OPC V2.3.1: current-work consistency for due notifications.
-- Run after 010_v224_notification_trigger_security.sql. Do not edit 001-010.

begin;

-- Retire unsent reminders that belong to work no longer in the current pool.
update public.notification_outbox outbox
set status = 'failed',
    error = 'current work item is no longer active',
    updated_at = now()
from public.notifications notification
join public.tasks task
  on task.id = notification.target_id
 and task.workspace_id = notification.workspace_id
left join public.projects project
  on project.id = task.project_id
 and project.workspace_id = task.workspace_id
where outbox.notification_id = notification.id
  and outbox.status in ('pending', 'processing')
  and notification.type in ('due', 'overdue')
  and notification.target_type = 'task'
  and not (
    task.status <> 'done'
    and (
      (task.project_id is null and task.work_type in ('routine', 'adhoc'))
      or project.status in ('active', 'waiting')
    )
  );

-- Keep notification history, but remove invalid reminders from unread surfaces.
update public.notifications notification
set read_at = coalesce(notification.read_at, now())
from public.tasks task
left join public.projects project
  on project.id = task.project_id
 and project.workspace_id = task.workspace_id
where notification.target_id = task.id
  and notification.workspace_id = task.workspace_id
  and notification.read_at is null
  and notification.type in ('due', 'overdue')
  and notification.target_type = 'task'
  and not (
    task.status <> 'done'
    and (
      (task.project_id is null and task.work_type in ('routine', 'adhoc'))
      or project.status in ('active', 'waiting')
    )
  );

create or replace function public.enqueue_due_notifications(today_key date) returns integer
language plpgsql
security definer
set search_path = public, pg_temp as $$
declare inserted_count integer;
begin
  insert into public.notifications (
    workspace_id, user_id, type, title, body,
    target_type, target_id, dedupe_key
  )
  select
    task.workspace_id,
    coalesce(task.assignee_id, workspace.owner_id),
    case when task.end_date < today_key then 'overdue' else 'due' end,
    case when task.end_date < today_key then '任务已逾期' else '任务今天到期' end,
    task.title,
    'task',
    task.id,
    (case when task.end_date < today_key then 'overdue:' else 'due:' end) || task.id || ':' || today_key
  from public.tasks task
  join public.workspaces workspace on workspace.id = task.workspace_id
  left join public.projects project
    on project.id = task.project_id
   and project.workspace_id = task.workspace_id
  where task.status <> 'done'
    and task.end_date is not null
    and task.end_date <= today_key
    and (
      (task.project_id is null and task.work_type in ('routine', 'adhoc'))
      or project.status in ('active', 'waiting')
    )
  on conflict (workspace_id, dedupe_key) do nothing;
  get diagnostics inserted_count = row_count;
  return inserted_count;
end $$;

revoke all on function public.enqueue_due_notifications(date) from public, anon, authenticated;
grant execute on function public.enqueue_due_notifications(date) to service_role;

commit;
