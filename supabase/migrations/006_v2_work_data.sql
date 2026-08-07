-- OPC V2-R1: 工作数据底座纠偏
-- 目标：任务允许脱离 Project、记录 append-only 工作事件、保存工作结果、补最小组织关系。
-- 所有既有表只做向后兼容扩展，不破坏 001-005 已交付能力。

-- 1. tasks：project_id 允许为空，新增 work_type 与结果字段
alter table public.tasks drop constraint if exists tasks_project_id_fkey;
alter table public.tasks alter column project_id drop not null;
alter table public.tasks add column if not exists work_type text not null default 'project' check (work_type in ('project', 'routine', 'adhoc'));
alter table public.tasks add column if not exists planned_date date;
alter table public.tasks add column if not exists completed_at timestamptz;
alter table public.tasks add column if not exists result_status text not null default 'pending';

-- 2. departments：最小组织单位
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  name text not null,
  leader_id uuid references public.profiles,
  parent_id uuid references public.departments on delete set null,
  created_at timestamptz not null default now()
);

-- 3. workspace_members：组织字段（系统角色 owner/admin/member 保持不变）
alter table public.workspace_members add column if not exists department_id uuid references public.departments on delete set null;
alter table public.workspace_members add column if not exists manager_id uuid references public.profiles on delete set null;
alter table public.workspace_members add column if not exists position_title text not null default '';

-- 4. project_members：项目参与人（不只用 owner + assignee 推断）
create table if not exists public.project_members (
  project_id uuid not null references public.projects on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  project_role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- 5. work_events：append-only 工作过程日志
create table if not exists public.work_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  user_id uuid references public.profiles,
  work_item_id uuid references public.tasks on delete cascade,
  project_id uuid references public.projects on delete set null,
  event_type text not null,
  from_state text not null default '',
  to_state text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 6. work_results：员工提交的真实工作结果
create table if not exists public.work_results (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references public.tasks on delete cascade,
  user_id uuid not null references public.profiles,
  summary text not null,
  result_status text not null default 'submitted',
  metric_snapshot jsonb not null default '[]'::jsonb,
  artifact_refs jsonb not null default '[]'::jsonb,
  issues text not null default '',
  next_action text not null default '',
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 7. RLS 与权限
alter table public.departments enable row level security;
alter table public.project_members enable row level security;
alter table public.work_events enable row level security;
alter table public.work_results enable row level security;

create policy departments_read on public.departments for select using (public.is_workspace_member(workspace_id));
create policy departments_manage on public.departments for all
using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy project_members_read on public.project_members for select using (
  exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id))
);
create policy project_members_manage on public.project_members for all
using (exists (select 1 from public.projects project where project.id = project_id and public.has_workspace_role(project.workspace_id, array['owner','admin']::public.workspace_role[])))
with check (exists (select 1 from public.projects project where project.id = project_id and public.has_workspace_role(project.workspace_id, array['owner','admin']::public.workspace_role[])));

-- work_events：只允许追加，不开放 update/delete 策略
create policy work_events_read on public.work_events for select using (public.is_workspace_member(workspace_id));
create policy work_events_insert on public.work_events for insert with check (
  public.is_workspace_member(workspace_id) and (user_id = auth.uid() or user_id is null)
);

create policy work_results_read on public.work_results for select using (
  exists (select 1 from public.tasks task where task.id = work_item_id and public.is_workspace_member(task.workspace_id))
);
create policy work_results_insert on public.work_results for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.tasks task where task.id = work_item_id and public.is_workspace_member(task.workspace_id))
);
create policy work_results_review on public.work_results for update
using (exists (select 1 from public.tasks task where task.id = work_item_id and public.has_workspace_role(task.workspace_id, array['owner','admin']::public.workspace_role[])))
with check (exists (select 1 from public.tasks task where task.id = work_item_id and public.has_workspace_role(task.workspace_id, array['owner','admin']::public.workspace_role[])));

-- 8. 工作事件触发器：任务创建/状态/负责人/优先级/截止变化自动落事件（append-only）
create or replace function public.log_task_work_event() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id, 'task_created', '', new.status,
      jsonb_build_object('title', new.title, 'work_type', new.work_type));
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id, 'status_changed', old.status, new.status, jsonb_build_object('title', new.title));
  end if;
  if new.blocker is distinct from old.blocker then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id,
      case when coalesce(new.blocker, '') = '' then 'blocker_cleared' else 'blocker_added' end,
      coalesce(old.blocker, ''), coalesce(new.blocker, ''), jsonb_build_object('title', new.title));
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id, 'assignee_changed', coalesce(old.assignee_id::text, ''), coalesce(new.assignee_id::text, ''), jsonb_build_object('title', new.title));
  end if;
  if new.priority is distinct from old.priority then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id, 'priority_changed', old.priority, new.priority, jsonb_build_object('title', new.title));
  end if;
  if new.end_date is distinct from old.end_date then
    insert into public.work_events (workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload)
    values (new.workspace_id, auth.uid(), new.id, new.project_id, 'due_date_changed', coalesce(old.end_date::text, ''), coalesce(new.end_date::text, ''), jsonb_build_object('title', new.title));
  end if;
  return new;
end $$;

drop trigger if exists tasks_work_event_logger on public.tasks;
create trigger tasks_work_event_logger after insert or update on public.tasks
for each row execute function public.log_task_work_event();
