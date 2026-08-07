-- OPC V2.1: Today & Collaboration Hotfix
-- 目标：Today 真正可用（planned_date 过滤、快速新增、停留 Today）；
--       协同关系可见可配置（发起人/主责/协作人/等待谁/组织关系）。
-- 只做向后兼容扩展，不改写 001-007。

-- 1. tasks：发起人与当前等待谁
alter table public.tasks add column if not exists created_by uuid references public.profiles on delete set null;
alter table public.tasks add column if not exists waiting_on_user_id uuid references public.profiles on delete set null;

create index if not exists tasks_planned_date_idx on public.tasks (planned_date);
create index if not exists tasks_waiting_on_user_idx on public.tasks (waiting_on_user_id);

-- 2. task_collaborators：任务的协作人
create table if not exists public.task_collaborators (
  workspace_id uuid not null references public.workspaces on delete cascade,
  task_id uuid not null references public.tasks on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, user_id)
);

create index if not exists task_collaborators_workspace_idx on public.task_collaborators (workspace_id);

alter table public.task_collaborators enable row level security;

create policy task_collaborators_read on public.task_collaborators for select using (public.is_workspace_member(workspace_id));
create policy task_collaborators_manage on public.task_collaborators for all
using (public.is_workspace_member(workspace_id))
with check (public.is_workspace_member(workspace_id));

-- 4. notifications 缺少 insert 策略：任务/评论/Codex 状态触发器需要写入通知
create policy notifications_insert on public.notifications for insert
with check (public.is_workspace_member(workspace_id));

-- notification_outbox 同样缺少 insert 策略：通知入队触发器需要写入
create policy notification_outbox_insert on public.notification_outbox for insert
with check (
  exists (select 1 from public.notifications notification
          where notification.id = notification_id and public.is_workspace_member(notification.workspace_id))
);

-- 5. work_event 触发器：等待关系变化与协作人增删
create or replace function public.log_task_collaboration_event() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'tasks' then
    if new.waiting_on_user_id is distinct from old.waiting_on_user_id then
      insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
      values (new.workspace_id, auth.uid(), new.id, new.project_id, 'waiting_on_changed',
        coalesce(old.waiting_on_user_id::text, ''), coalesce(new.waiting_on_user_id::text, ''),
        jsonb_build_object('title', new.title, 'waitingOnUserId', new.waiting_on_user_id));
    end if;
    return new;
  end if;
  if tg_table_name = 'task_collaborators' then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.task_id,
      (select project_id from public.tasks where id = new.task_id),
      case when tg_op = 'INSERT' then 'collaborator_added' else 'collaborator_removed' end,
      '', new.user_id::text, jsonb_build_object('userId', new.user_id));
    return new;
  end if;
  return new;
end $$;

drop trigger if exists tasks_waiting_on_event on public.tasks;
create trigger tasks_waiting_on_event after insert or update of waiting_on_user_id on public.tasks
for each row execute function public.log_task_collaboration_event();

drop trigger if exists task_collaborators_event on public.task_collaborators;
create trigger task_collaborators_event after insert or delete on public.task_collaborators
for each row execute function public.log_task_collaboration_event();

-- 6. 组织关系配置 RPC：仅 owner/admin，部门必须属于当前 Workspace，上级必须是当前成员
create or replace function public.update_workspace_member_org(
  target_workspace uuid,
  target_user uuid,
  target_department uuid default null,
  target_manager uuid default null,
  target_position_title text default ''
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_workspace_role(target_workspace, array['owner','admin']::public.workspace_role[]) then
    raise exception 'workspace admin required';
  end if;
  if not exists (select 1 from public.workspace_members where workspace_id = target_workspace and user_id = target_user) then
    raise exception 'member not found';
  end if;
  if target_department is not null and not exists (
    select 1 from public.departments where id = target_department and workspace_id = target_workspace
  ) then raise exception 'department must belong to workspace'; end if;
  if target_manager is not null and not exists (
    select 1 from public.workspace_members where workspace_id = target_workspace and user_id = target_manager
  ) then raise exception 'manager must be a workspace member'; end if;
  update public.workspace_members
  set department_id = target_department,
      manager_id = target_manager,
      position_title = left(coalesce(nullif(target_position_title, ''), ''), 120)
  where workspace_id = target_workspace and user_id = target_user;
end $$;

revoke all on function public.update_workspace_member_org(uuid, uuid, uuid, uuid, text) from public;
grant execute on function public.update_workspace_member_org(uuid, uuid, uuid, uuid, text) to authenticated;
