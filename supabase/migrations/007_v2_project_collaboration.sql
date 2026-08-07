-- OPC V2-R3: Project 协同升级
-- 目标：管理者 30 秒内判断项目在哪、下一节点、谁负责、哪里卡住、是否需要介入。
-- 新增里程碑 / 风险 / 决策三个项目级对象，全部向后兼容。

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'done')),
  created_at timestamptz not null default now()
);

create table if not exists public.project_risks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'mitigated', 'closed')),
  owner_id uuid references public.profiles,
  created_at timestamptz not null default now()
);

create table if not exists public.project_decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects on delete cascade,
  title text not null,
  decision text not null,
  decided_by uuid references public.profiles,
  created_at timestamptz not null default now()
);

alter table public.project_milestones enable row level security;
alter table public.project_risks enable row level security;
alter table public.project_decisions enable row level security;

create policy project_milestones_read on public.project_milestones for select using (
  exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id))
);
create policy project_milestones_manage on public.project_milestones for all
using (exists (select 1 from public.projects project where project.id = project_id and public.has_workspace_role(project.workspace_id, array['owner','admin']::public.workspace_role[])))
with check (exists (select 1 from public.projects project where project.id = project_id and public.has_workspace_role(project.workspace_id, array['owner','admin']::public.workspace_role[])));

create policy project_risks_read on public.project_risks for select using (
  exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id))
);
create policy project_risks_manage on public.project_risks for all
using (exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id)))
with check (exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id)));

create policy project_decisions_read on public.project_decisions for select using (
  exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id))
);
create policy project_decisions_manage on public.project_decisions for all
using (exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id)))
with check (exists (select 1 from public.projects project where project.id = project_id and public.is_workspace_member(project.workspace_id)));
