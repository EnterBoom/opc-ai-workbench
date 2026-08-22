-- OPC role work loop and business-role boundary.
-- Additive only: historical migrations remain immutable and the previous app
-- can safely ignore every field introduced here.

alter table public.workspace_members
  add column if not exists business_role text not null default 'employee'
  check (business_role in ('employee', 'boss'));

create index if not exists workspace_members_manager_idx
  on public.workspace_members (workspace_id, manager_id)
  where active = true;
create index if not exists workspace_members_business_role_idx
  on public.workspace_members (workspace_id, business_role)
  where active = true;

alter table public.projects
  add column if not exists department_id uuid references public.departments on delete set null;
create index if not exists projects_department_idx
  on public.projects (workspace_id, department_id);

create or replace function public.validate_project_department() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.department_id is not null and not exists (
    select 1 from public.departments department
    where department.id = new.department_id
      and department.workspace_id = new.workspace_id
  ) then
    raise exception 'project department must belong to workspace';
  end if;
  return new;
end $$;

drop trigger if exists projects_department_guard on public.projects;
create trigger projects_department_guard
before insert or update of workspace_id, department_id on public.projects
for each row execute function public.validate_project_department();

alter table public.report_policies
  add column if not exists active_weekdays smallint[] not null
    default array[1,2,3,4,5,6,7]::smallint[],
  add column if not exists prompt_time time not null default '10:20',
  add column if not exists followup_time time not null default '10:40';

alter table public.report_policies
  drop constraint if exists report_policies_active_weekdays_check,
  add constraint report_policies_active_weekdays_check check (
    cardinality(active_weekdays) > 0
    and active_weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
  ),
  drop constraint if exists report_policies_morning_times_check,
  add constraint report_policies_morning_times_check check (
    report_type <> 'daily_plan'
    or (prompt_time < followup_time and followup_time < due_time)
  );

alter table public.work_reports
  add column if not exists workflow_state jsonb not null default '{}'::jsonb;
alter table public.work_reports
  drop constraint if exists work_reports_workflow_state_check,
  add constraint work_reports_workflow_state_check
    check (jsonb_typeof(workflow_state) = 'object');

alter table public.assistant_runs
  add column if not exists run_type text not null default 'task',
  add column if not exists subject_user_id uuid references public.profiles on delete cascade;
alter table public.assistant_runs
  drop constraint if exists assistant_runs_run_type_check,
  add constraint assistant_runs_run_type_check check (run_type in ('task', 'growth')),
  drop constraint if exists assistant_runs_growth_subject_check,
  add constraint assistant_runs_growth_subject_check check (
    run_type <> 'growth' or subject_user_id is not null
  );
create index if not exists assistant_runs_growth_subject_idx
  on public.assistant_runs (workspace_id, subject_user_id, created_at desc)
  where run_type = 'growth';

create or replace function public.validate_run_subject() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.subject_user_id is not null and not exists (
    select 1 from public.workspace_members member
    where member.workspace_id = new.workspace_id
      and member.user_id = new.subject_user_id
      and member.active = true
  ) then
    raise exception 'run subject must be an active workspace member';
  end if;
  return new;
end $$;

drop trigger if exists assistant_runs_subject_guard on public.assistant_runs;
create trigger assistant_runs_subject_guard
before insert or update of workspace_id, subject_user_id on public.assistant_runs
for each row execute function public.validate_run_subject();

create or replace function public.is_business_boss(
  target_workspace uuid,
  target_user uuid default auth.uid()
) returns boolean
language sql stable security definer set search_path = '' as $$
  select target_user is not null and exists (
    select 1 from public.workspace_members member
    where member.workspace_id = target_workspace
      and member.user_id = target_user
      and member.active = true
      and member.business_role = 'boss'
  )
$$;

create or replace function public.can_manage_workspace_member(
  target_workspace uuid,
  target_user uuid
) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    target_user = auth.uid()
    or public.has_workspace_role(
      target_workspace,
      array['owner','admin']::public.workspace_role[]
    )
    or public.is_business_boss(target_workspace, auth.uid())
    or exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = target_user
        and member.manager_id = auth.uid()
        and member.active = true
    )
  )
$$;

create or replace function public.can_view_growth(
  target_workspace uuid,
  subject_user uuid
) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    subject_user = auth.uid()
    or public.is_business_boss(target_workspace, auth.uid())
    or exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = subject_user
        and member.manager_id = auth.uid()
        and member.active = true
    )
  )
$$;

revoke execute on function public.is_business_boss(uuid, uuid) from public, anon;
revoke execute on function public.can_manage_workspace_member(uuid, uuid) from public, anon;
revoke execute on function public.can_view_growth(uuid, uuid) from public, anon;
grant execute on function public.is_business_boss(uuid, uuid) to authenticated, service_role;
grant execute on function public.can_manage_workspace_member(uuid, uuid) to authenticated, service_role;
grant execute on function public.can_view_growth(uuid, uuid) to authenticated, service_role;

drop policy if exists assistant_runs_member_access on public.assistant_runs;
drop policy if exists assistant_runs_read on public.assistant_runs;
drop policy if exists assistant_runs_write on public.assistant_runs;

create policy assistant_runs_read on public.assistant_runs for select
to authenticated using (
  (run_type <> 'growth' and public.is_workspace_member(workspace_id))
  or (run_type = 'growth' and public.can_view_growth(workspace_id, subject_user_id))
);

create policy assistant_runs_write on public.assistant_runs for all
to authenticated
using (run_type <> 'growth' and public.is_workspace_member(workspace_id))
with check (run_type <> 'growth' and public.is_workspace_member(workspace_id));

create or replace function public.set_workspace_business_role(
  target_workspace uuid,
  target_user uuid,
  target_business_role text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_workspace_role(
    target_workspace,
    array['owner','admin']::public.workspace_role[]
  ) then
    raise exception 'workspace admin required';
  end if;
  if target_business_role not in ('employee', 'boss') then
    raise exception 'invalid business role';
  end if;
  update public.workspace_members
  set business_role = target_business_role
  where workspace_id = target_workspace
    and user_id = target_user
    and active = true;
  if not found then raise exception 'active member not found'; end if;
end $$;

create or replace function public.save_report_schedule(
  target_workspace uuid,
  schedule_id uuid,
  schedule_name text,
  schedule_report_type text,
  schedule_due_weekday smallint,
  schedule_due_time time,
  schedule_prompt_time time,
  schedule_followup_time time,
  schedule_active_weekdays smallint[],
  schedule_visibility text,
  assigned_users uuid[],
  viewer_users uuid[] default array[]::uuid[]
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  saved_id uuid;
  can_manage_all boolean;
begin
  if caller is null or not public.is_workspace_member(target_workspace) then
    raise exception 'workspace membership required';
  end if;
  if nullif(btrim(schedule_name), '') is null then raise exception 'schedule name required'; end if;
  if schedule_report_type not in ('daily_plan', 'weekly', 'biweekly') then raise exception 'invalid report type'; end if;
  if schedule_visibility not in ('workspace', 'restricted') then raise exception 'invalid visibility'; end if;
  if coalesce(cardinality(assigned_users), 0) = 0 then raise exception 'assigned members required'; end if;
  if schedule_report_type = 'daily_plan' and not (
    schedule_prompt_time < schedule_followup_time
    and schedule_followup_time < schedule_due_time
  ) then raise exception 'invalid morning schedule'; end if;

  can_manage_all := public.has_workspace_role(
    target_workspace,
    array['owner','admin']::public.workspace_role[]
  ) or public.is_business_boss(target_workspace, caller);

  if exists (
    select 1 from unnest(assigned_users) assigned(user_id)
    where not exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = assigned.user_id
        and member.active = true
        and (can_manage_all or member.manager_id = caller)
    )
  ) then raise exception 'assigned member outside management scope'; end if;

  if exists (
    select 1 from unnest(coalesce(viewer_users, array[]::uuid[])) viewer(user_id)
    where not exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = viewer.user_id
        and member.active = true
    )
  ) then raise exception 'viewer must be an active workspace member'; end if;

  if schedule_id is not null then
    if not exists (
      select 1 from public.report_policies policy
      where policy.id = schedule_id and policy.workspace_id = target_workspace
    ) then raise exception 'report schedule not found'; end if;
    if not can_manage_all and exists (
      select 1 from public.report_policy_members assignment
      join public.workspace_members member
        on member.workspace_id = target_workspace and member.user_id = assignment.user_id
      where assignment.policy_id = schedule_id and member.manager_id is distinct from caller
    ) then raise exception 'existing schedule outside management scope'; end if;

    update public.report_policies set
      name = left(btrim(schedule_name), 120),
      report_type = schedule_report_type,
      due_weekday = schedule_due_weekday,
      due_time = schedule_due_time,
      prompt_time = schedule_prompt_time,
      followup_time = schedule_followup_time,
      active_weekdays = schedule_active_weekdays,
      visibility = schedule_visibility,
      updated_at = now()
    where id = schedule_id and workspace_id = target_workspace
    returning id into saved_id;
  else
    insert into public.report_policies (
      workspace_id, name, report_type, due_weekday, due_time,
      prompt_time, followup_time, active_weekdays, visibility, created_by
    ) values (
      target_workspace, left(btrim(schedule_name), 120), schedule_report_type,
      schedule_due_weekday, schedule_due_time, schedule_prompt_time,
      schedule_followup_time, schedule_active_weekdays, schedule_visibility, caller
    ) returning id into saved_id;
  end if;

  delete from public.report_policy_members where policy_id = saved_id;
  insert into public.report_policy_members (policy_id, user_id)
  select saved_id, user_id from unnest(assigned_users) member(user_id)
  on conflict do nothing;

  delete from public.report_policy_viewers where policy_id = saved_id;
  insert into public.report_policy_viewers (policy_id, user_id)
  select saved_id, user_id
  from unnest(coalesce(viewer_users, array[]::uuid[])) viewer(user_id)
  on conflict do nothing;

  return saved_id;
end $$;

create or replace function public.save_routine_duty(
  target_workspace uuid,
  target_task uuid,
  target_user uuid,
  duty_title text,
  duty_summary text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  saved_id uuid;
begin
  if caller is null or not public.can_manage_workspace_member(target_workspace, target_user) then
    raise exception 'member management scope required';
  end if;
  if nullif(btrim(duty_title), '') is null then raise exception 'routine title required'; end if;
  if not exists (
    select 1 from public.workspace_members member
    where member.workspace_id = target_workspace
      and member.user_id = target_user
      and member.active = true
  ) then raise exception 'active member not found'; end if;

  if target_task is null then
    insert into public.tasks (
      id, workspace_id, project_id, title, summary, work_type, status,
      priority, assignee_id, created_by, planned_date
    ) values (
      gen_random_uuid(), target_workspace, null, left(btrim(duty_title), 180),
      left(coalesce(duty_summary, ''), 3000), 'routine', 'in_progress',
      'normal', target_user, caller, null
    ) returning id into saved_id;
  else
    update public.tasks set
      title = left(btrim(duty_title), 180),
      summary = left(coalesce(duty_summary, ''), 3000),
      updated_at = now()
    where id = target_task
      and workspace_id = target_workspace
      and assignee_id = target_user
      and work_type = 'routine'
      and project_id is null
      and status <> 'done'
    returning id into saved_id;
    if saved_id is null then raise exception 'active routine duty not found'; end if;
  end if;
  return saved_id;
end $$;

revoke execute on function public.set_workspace_business_role(uuid, uuid, text) from public, anon;
revoke execute on function public.save_report_schedule(uuid, uuid, text, text, smallint, time, time, time, smallint[], text, uuid[], uuid[]) from public, anon;
revoke execute on function public.save_routine_duty(uuid, uuid, uuid, text, text) from public, anon;
grant execute on function public.set_workspace_business_role(uuid, uuid, text) to authenticated;
grant execute on function public.save_report_schedule(uuid, uuid, text, text, smallint, time, time, time, smallint[], text, uuid[], uuid[]) to authenticated;
grant execute on function public.save_routine_duty(uuid, uuid, uuid, text, text) to authenticated;

-- The worker writes growth runs with service_role. Authenticated clients can
-- only read the rows admitted by assistant_runs_read.
grant select on table public.assistant_runs to authenticated;

