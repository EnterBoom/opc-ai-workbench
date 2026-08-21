-- 珠峰 AI Work OS 公司试点：飞书组织、报告、项目模块与跃迁交付。
-- 历史迁移保持不可变；本迁移只做向后兼容扩展。

alter table public.workspace_members add column if not exists active boolean not null default true;
alter table public.workspace_members add column if not exists source text not null default 'manual' check (source in ('manual', 'feishu'));
alter table public.departments add column if not exists feishu_department_id text;
alter table public.departments add column if not exists source text not null default 'manual' check (source in ('manual', 'feishu'));
alter table public.departments add column if not exists synced_at timestamptz;
create unique index if not exists departments_workspace_feishu_id_key
  on public.departments(workspace_id, feishu_department_id);

create or replace function public.is_workspace_member(target uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.workspace_members
    where workspace_id = target and user_id = auth.uid() and active = true
  )
$$;

create or replace function public.has_workspace_role(target uuid, allowed public.workspace_role[]) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.workspace_members
    where workspace_id = target and user_id = auth.uid() and active = true and role = any(allowed)
  )
$$;

drop policy if exists profiles_workspace_peers on public.profiles;
create policy profiles_workspace_peers on public.profiles for select using (
  exists(
    select 1 from public.workspace_members mine
    join public.workspace_members peer on peer.workspace_id = mine.workspace_id
    where mine.user_id = auth.uid() and mine.active = true
      and peer.user_id = profiles.id and peer.active = true
  )
);

create table if not exists public.feishu_directory_users (
  workspace_id uuid not null references public.workspaces on delete cascade,
  feishu_user_id text not null,
  union_id text not null default '',
  open_id text not null default '',
  user_id uuid references public.profiles on delete set null,
  display_name text not null,
  mobile text not null default '',
  email text not null default '',
  department_ids jsonb not null default '[]'::jsonb,
  leader_feishu_user_id text not null default '',
  position_title text not null default '',
  active boolean not null default true,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (workspace_id, feishu_user_id),
  unique (workspace_id, open_id),
  unique (workspace_id, user_id)
);
create index if not exists feishu_directory_users_union_idx on public.feishu_directory_users(workspace_id, union_id);

create table if not exists public.project_modules (
  workspace_id uuid not null references public.workspaces on delete cascade,
  project_id uuid not null,
  module_key text not null check (module_key in ('delivery')),
  enabled_by uuid references public.profiles,
  enabled_at timestamptz not null default now(),
  primary key (project_id, module_key),
  foreign key (workspace_id, project_id) references public.projects(workspace_id, id) on delete cascade
);

create table if not exists public.report_policies (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  name text not null,
  report_type text not null check (report_type in ('daily_plan', 'weekly', 'biweekly')),
  due_weekday smallint check (due_weekday between 1 and 7),
  due_time time not null default '11:00',
  timezone text not null default 'Asia/Shanghai',
  reminder_minutes integer not null default 60 check (reminder_minutes between 0 and 10080),
  visibility text not null default 'workspace' check (visibility in ('workspace', 'restricted')),
  enabled boolean not null default true,
  created_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists report_policies_workspace_name_key on public.report_policies(workspace_id, name);

create table if not exists public.report_policy_members (
  policy_id uuid not null references public.report_policies on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (policy_id, user_id)
);

create table if not exists public.report_policy_viewers (
  policy_id uuid not null references public.report_policies on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (policy_id, user_id)
);

create table if not exists public.work_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  policy_id uuid not null references public.report_policies on delete restrict,
  user_id uuid not null references public.profiles on delete cascade,
  report_type text not null check (report_type in ('daily_plan', 'weekly', 'biweekly')),
  period_start date not null,
  period_end date not null,
  due_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'late')),
  content text not null default '',
  evidence_refs jsonb not null default '[]'::jsonb,
  generated_by text not null default 'rules',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id, report_type, period_start, period_end)
);
create index if not exists work_reports_workspace_period_idx on public.work_reports(workspace_id, period_end desc, report_type);

create table if not exists public.workspace_ai_settings (
  workspace_id uuid primary key references public.workspaces on delete cascade,
  provider_id text not null default 'deepseek',
  model text not null default '',
  updated_by uuid references public.profiles,
  updated_at timestamptz not null default now()
);

create or replace function public.can_access_project(target_project uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(
    select 1 from public.projects project
    where project.id = target_project and public.is_workspace_member(project.workspace_id)
      and (
        project.owner_id = auth.uid()
        or public.has_workspace_role(project.workspace_id, array['owner','admin']::public.workspace_role[])
        or exists(select 1 from public.project_members member where member.project_id = project.id and member.user_id = auth.uid())
      )
  )
$$;

create table if not exists public.delivery_cohorts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  project_id uuid not null,
  name text not null,
  pre_start_date date not null,
  offline_start_date date not null,
  post_start_date date not null,
  status text not null default 'active' check (status in ('active', 'archived')),
  archived_at timestamptz,
  archived_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, project_id) references public.projects(workspace_id, id) on delete cascade
);
create table if not exists public.delivery_groups (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.delivery_cohorts on delete cascade,
  name text not null,
  coach_user_id uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cohort_id, name)
);
create table if not exists public.delivery_learners (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.delivery_groups on delete cascade,
  name text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, name)
);
create table if not exists public.delivery_day_plans (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.delivery_cohorts on delete cascade,
  phase text not null check (phase in ('pre_online', 'offline_camp', 'post_online')),
  day_number integer not null,
  label text not null,
  title text not null,
  coach_action text not null default '',
  group_announcement text not null default '',
  materials text not null default '',
  learner_instructions text not null default '',
  reminder text not null default '',
  goal text not null default '',
  deliverable text not null default '',
  acceptance text not null default '',
  due_date date not null,
  sort_order integer not null,
  configured boolean not null default false,
  has_unpublished_changes boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cohort_id, phase, day_number),
  unique (cohort_id, sort_order)
);
create table if not exists public.delivery_day_plan_publications (
  day_plan_id uuid primary key references public.delivery_day_plans on delete cascade,
  snapshot jsonb not null,
  published_by uuid references public.profiles,
  published_at timestamptz not null default now()
);
create table if not exists public.delivery_progress (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.delivery_learners on delete cascade,
  day_plan_id uuid not null references public.delivery_day_plans on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'needs_revision', 'passed')),
  evidence_url text not null default '',
  evidence_note text not null default '',
  updated_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (learner_id, day_plan_id)
);
create table if not exists public.delivery_exceptions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid references public.delivery_learners on delete set null,
  group_id uuid not null references public.delivery_groups on delete cascade,
  day_plan_id uuid references public.delivery_day_plans on delete set null,
  created_by uuid not null references public.profiles,
  problem text not null,
  request text not null,
  status text not null default 'open' check (status in ('open', 'handling', 'resolved')),
  resolution text not null default '',
  handled_by uuid references public.profiles,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.delivery_exception_events (
  id uuid primary key default gen_random_uuid(),
  exception_id uuid not null references public.delivery_exceptions on delete cascade,
  actor_id uuid not null references public.profiles,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

do $$ declare table_name text; begin
  foreach table_name in array array[
    'feishu_directory_users','project_modules','report_policies','report_policy_members',
    'report_policy_viewers','work_reports','workspace_ai_settings','delivery_cohorts',
    'delivery_groups','delivery_learners','delivery_day_plans','delivery_day_plan_publications',
    'delivery_progress','delivery_exceptions','delivery_exception_events'
  ] loop execute format('alter table public.%I enable row level security', table_name); end loop;
end $$;

create policy feishu_directory_read on public.feishu_directory_users for select using (
  user_id = auth.uid() or public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
);
create policy project_modules_read on public.project_modules for select using (public.is_workspace_member(workspace_id));
create policy project_modules_manage on public.project_modules for all
  using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy report_policies_read on public.report_policies for select using (public.is_workspace_member(workspace_id));
create policy report_policies_manage on public.report_policies for all
  using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));
create policy report_policy_members_read on public.report_policy_members for select using (
  exists(select 1 from public.report_policies policy where policy.id = policy_id and public.is_workspace_member(policy.workspace_id))
);
create policy report_policy_members_manage on public.report_policy_members for all
  using (exists(select 1 from public.report_policies policy where policy.id = policy_id and public.has_workspace_role(policy.workspace_id, array['owner','admin']::public.workspace_role[])))
  with check (exists(select 1 from public.report_policies policy where policy.id = policy_id and public.has_workspace_role(policy.workspace_id, array['owner','admin']::public.workspace_role[])));
create policy report_policy_viewers_read on public.report_policy_viewers for select using (
  user_id = auth.uid() or exists(select 1 from public.report_policies policy where policy.id = policy_id and public.has_workspace_role(policy.workspace_id, array['owner','admin']::public.workspace_role[]))
);
create policy report_policy_viewers_manage on public.report_policy_viewers for all
  using (exists(select 1 from public.report_policies policy where policy.id = policy_id and public.has_workspace_role(policy.workspace_id, array['owner','admin']::public.workspace_role[])))
  with check (exists(select 1 from public.report_policies policy where policy.id = policy_id and public.has_workspace_role(policy.workspace_id, array['owner','admin']::public.workspace_role[])));
create policy work_reports_read on public.work_reports for select using (
  user_id = auth.uid() or exists(
    select 1 from public.report_policies policy
    where policy.id = policy_id and policy.workspace_id = workspace_id and (
      (policy.visibility = 'workspace' and public.is_workspace_member(workspace_id))
      or exists(select 1 from public.report_policy_viewers viewer where viewer.policy_id = policy.id and viewer.user_id = auth.uid())
    )
  )
);
create policy work_reports_insert on public.work_reports for insert with check (
  user_id = auth.uid() and public.is_workspace_member(workspace_id)
  and exists(select 1 from public.report_policy_members member join public.report_policies policy on policy.id = member.policy_id where member.policy_id = policy_id and member.user_id = auth.uid() and policy.workspace_id = workspace_id and policy.report_type = report_type)
);
create policy work_reports_update on public.work_reports for update
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_workspace_member(workspace_id));
create policy workspace_ai_settings_read on public.workspace_ai_settings for select using (public.is_workspace_member(workspace_id));
create policy workspace_ai_settings_manage on public.workspace_ai_settings for all
  using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

create policy delivery_cohorts_access on public.delivery_cohorts for all
  using (public.can_access_project(project_id)) with check (public.can_access_project(project_id));
create policy delivery_groups_access on public.delivery_groups for all using (
  exists(select 1 from public.delivery_cohorts cohort where cohort.id = cohort_id and public.can_access_project(cohort.project_id))
) with check (exists(select 1 from public.delivery_cohorts cohort where cohort.id = cohort_id and public.can_access_project(cohort.project_id)));
create policy delivery_learners_access on public.delivery_learners for all using (
  exists(select 1 from public.delivery_groups g join public.delivery_cohorts c on c.id = g.cohort_id where g.id = group_id and public.can_access_project(c.project_id))
) with check (exists(select 1 from public.delivery_groups g join public.delivery_cohorts c on c.id = g.cohort_id where g.id = group_id and public.can_access_project(c.project_id)));
create policy delivery_day_plans_access on public.delivery_day_plans for all using (
  exists(select 1 from public.delivery_cohorts cohort where cohort.id = cohort_id and public.can_access_project(cohort.project_id))
) with check (exists(select 1 from public.delivery_cohorts cohort where cohort.id = cohort_id and public.can_access_project(cohort.project_id)));
create policy delivery_publications_access on public.delivery_day_plan_publications for all using (
  exists(select 1 from public.delivery_day_plans plan join public.delivery_cohorts cohort on cohort.id = plan.cohort_id where plan.id = day_plan_id and public.can_access_project(cohort.project_id))
) with check (exists(select 1 from public.delivery_day_plans plan join public.delivery_cohorts cohort on cohort.id = plan.cohort_id where plan.id = day_plan_id and public.can_access_project(cohort.project_id)));
create policy delivery_progress_access on public.delivery_progress for all using (
  exists(select 1 from public.delivery_day_plans plan join public.delivery_cohorts cohort on cohort.id = plan.cohort_id where plan.id = day_plan_id and public.can_access_project(cohort.project_id))
) with check (exists(select 1 from public.delivery_day_plans plan join public.delivery_cohorts cohort on cohort.id = plan.cohort_id where plan.id = day_plan_id and public.can_access_project(cohort.project_id)));
create policy delivery_exceptions_access on public.delivery_exceptions for all using (
  exists(select 1 from public.delivery_groups g join public.delivery_cohorts c on c.id = g.cohort_id where g.id = group_id and public.can_access_project(c.project_id))
) with check (exists(select 1 from public.delivery_groups g join public.delivery_cohorts c on c.id = g.cohort_id where g.id = group_id and public.can_access_project(c.project_id)));
create policy delivery_exception_events_access on public.delivery_exception_events for all using (
  exists(select 1 from public.delivery_exceptions e join public.delivery_groups g on g.id = e.group_id join public.delivery_cohorts c on c.id = g.cohort_id where e.id = exception_id and public.can_access_project(c.project_id))
) with check (exists(select 1 from public.delivery_exceptions e join public.delivery_groups g on g.id = e.group_id join public.delivery_cohorts c on c.id = g.cohort_id where e.id = exception_id and public.can_access_project(c.project_id)));

insert into public.report_policies (workspace_id, name, report_type, due_time, reminder_minutes, visibility)
select id, '默认今日计划', 'daily_plan', '11:00', 60, 'workspace'
from public.workspaces where kind = 'team'
on conflict (workspace_id, name) do nothing;
insert into public.report_policy_members (policy_id, user_id)
select policy.id, member.user_id
from public.report_policies policy
join public.workspace_members member on member.workspace_id = policy.workspace_id and member.active = true
where policy.name = '默认今日计划'
on conflict do nothing;
