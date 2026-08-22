-- OPC Today task editing and report-history synchronization.
-- The privileged implementation lives outside the exposed public schema. The
-- public wrapper is SECURITY INVOKER and the private implementation performs
-- explicit actor, Workspace and relationship checks before every write.

create schema if not exists opc_private;
revoke all on schema opc_private from public, anon;
grant usage on schema opc_private to authenticated, service_role;

create or replace function opc_private.can_edit_task(
  target_workspace uuid,
  target_task uuid,
  target_actor uuid default auth.uid()
) returns boolean
language sql stable security definer set search_path = '' as $$
  select target_actor is not null and exists (
    select 1
    from public.tasks task
    where task.workspace_id = target_workspace
      and task.id = target_task
      and (
        task.assignee_id = target_actor
        or task.created_by = target_actor
        or exists (
          select 1 from public.workspace_members actor
          where actor.workspace_id = target_workspace
            and actor.user_id = target_actor
            and actor.active = true
            and actor.business_role = 'boss'
        )
        or exists (
          select 1 from public.workspace_members subject
          where subject.workspace_id = target_workspace
            and subject.user_id = task.assignee_id
            and subject.active = true
            and subject.manager_id = target_actor
        )
        or exists (
          select 1 from public.projects project
          where project.workspace_id = target_workspace
            and project.id = task.project_id
            and project.owner_id = target_actor
        )
      )
  )
$$;

revoke execute on function opc_private.can_edit_task(uuid, uuid, uuid)
  from public, anon;
grant execute on function opc_private.can_edit_task(uuid, uuid, uuid)
  to authenticated, service_role;

drop policy if exists tasks_member_access on public.tasks;
drop policy if exists tasks_read on public.tasks;
drop policy if exists tasks_insert on public.tasks;
drop policy if exists tasks_update on public.tasks;
drop policy if exists tasks_delete on public.tasks;

create policy tasks_read on public.tasks for select
to authenticated using (public.is_workspace_member(workspace_id));

create policy tasks_insert on public.tasks for insert
to authenticated with check (public.is_workspace_member(workspace_id));

create policy tasks_update on public.tasks for update
to authenticated
using (opc_private.can_edit_task(workspace_id, id, (select auth.uid())))
with check (opc_private.can_edit_task(workspace_id, id, (select auth.uid())));

create policy tasks_delete on public.tasks for delete
to authenticated
using (opc_private.can_edit_task(workspace_id, id, (select auth.uid())));

drop policy if exists task_collaborators_manage on public.task_collaborators;
create policy task_collaborators_manage on public.task_collaborators for all
to authenticated
using (
  public.is_workspace_member(workspace_id)
  and opc_private.can_edit_task(workspace_id, task_id, (select auth.uid()))
)
with check (
  public.is_workspace_member(workspace_id)
  and opc_private.can_edit_task(workspace_id, task_id, (select auth.uid()))
);

create or replace function opc_private.update_task_details(
  target_workspace uuid,
  target_task uuid,
  task_input jsonb,
  collaborator_users uuid[] default array[]::uuid[]
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  before_task public.tasks%rowtype;
  after_task public.tasks%rowtype;
  report_row public.work_reports%rowtype;
  new_title text;
  new_summary text;
  new_work_type text;
  new_status text;
  new_priority text;
  new_project uuid;
  new_assignee uuid;
  new_waiting uuid;
  new_blocker text;
  project_name text := '';
  project_scope text := '';
  updated_items jsonb;
  updated_content text;
  previous_revisions jsonb;
begin
  if caller is null then raise exception 'authentication required'; end if;

  select * into before_task
  from public.tasks task
  where task.workspace_id = target_workspace and task.id = target_task
  for update;
  if before_task.id is null then raise exception 'task not found'; end if;
  if not opc_private.can_edit_task(target_workspace, target_task, caller) then
    raise exception 'task edit scope required';
  end if;

  new_title := left(btrim(coalesce(task_input ->> 'title', '')), 180);
  new_summary := left(coalesce(task_input ->> 'summary', ''), 3000);
  new_work_type := coalesce(nullif(task_input ->> 'workType', ''), before_task.work_type);
  new_status := coalesce(nullif(task_input ->> 'status', ''), before_task.status);
  new_priority := coalesce(nullif(task_input ->> 'priority', ''), before_task.priority);
  new_project := nullif(task_input ->> 'projectId', '')::uuid;
  new_assignee := nullif(task_input ->> 'assigneeId', '')::uuid;
  new_waiting := nullif(task_input ->> 'waitingOnUserId', '')::uuid;
  new_blocker := left(coalesce(task_input ->> 'blocker', ''), 600);

  if char_length(new_title) < 2 then raise exception 'task title required'; end if;
  if new_work_type not in ('project', 'routine', 'adhoc') then raise exception 'invalid work type'; end if;
  if new_status not in ('inbox', 'planned', 'in_progress', 'waiting', 'review', 'done') then raise exception 'invalid task status'; end if;
  if new_priority not in ('high', 'normal', 'low') then raise exception 'invalid priority'; end if;

  if new_assignee is not null and not exists (
    select 1 from public.workspace_members member
    where member.workspace_id = target_workspace
      and member.user_id = new_assignee
      and member.active = true
  ) then raise exception 'assignee must be an active workspace member'; end if;

  if new_waiting is not null and not exists (
    select 1 from public.workspace_members member
    where member.workspace_id = target_workspace
      and member.user_id = new_waiting
      and member.active = true
  ) then raise exception 'waiting user must be an active workspace member'; end if;

  if exists (
    select 1 from unnest(coalesce(collaborator_users, array[]::uuid[])) collaborator(user_id)
    where not exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = collaborator.user_id
        and member.active = true
    )
  ) then raise exception 'collaborator must be an active workspace member'; end if;

  if new_assignee is distinct from before_task.assignee_id
    and not (
      before_task.created_by = caller
      or exists (
        select 1 from public.workspace_members actor
        where actor.workspace_id = target_workspace
          and actor.user_id = caller
          and actor.active = true
          and actor.business_role = 'boss'
      )
      or exists (
        select 1 from public.workspace_members subject
        where subject.workspace_id = target_workspace
          and subject.user_id = new_assignee
          and subject.active = true
          and subject.manager_id = caller
      )
      or exists (
        select 1 from public.projects project
        where project.workspace_id = target_workspace
          and project.id = before_task.project_id
          and project.owner_id = caller
      )
    )
  then raise exception 'assignee change outside management scope'; end if;

  if new_work_type = 'project' then
    if new_project is null then raise exception 'project task requires a project'; end if;
    select project.name,
      case when project.department_id is null then 'company' else 'department' end
    into project_name, project_scope
    from public.projects project
    where project.workspace_id = target_workspace
      and project.id = new_project
      and project.status in ('active', 'waiting');
    if project_name is null then raise exception 'active project not found'; end if;
  else
    new_project := null;
  end if;

  update public.tasks set
    project_id = new_project,
    title = new_title,
    summary = new_summary,
    work_type = new_work_type,
    status = new_status,
    priority = new_priority,
    assignee_id = new_assignee,
    waiting_on_user_id = new_waiting,
    blocker = new_blocker,
    completed_at = case when new_status = 'done' then coalesce(completed_at, now()) else null end,
    updated_at = now()
  where workspace_id = target_workspace and id = target_task
  returning * into after_task;

  delete from public.task_collaborators
  where workspace_id = target_workspace and task_id = target_task;
  insert into public.task_collaborators (workspace_id, task_id, user_id)
  select target_workspace, target_task, collaborator.user_id
  from unnest(coalesce(collaborator_users, array[]::uuid[])) collaborator(user_id)
  where collaborator.user_id is distinct from new_assignee
  on conflict do nothing;

  select report.* into report_row
  from public.work_reports report
  where report.workspace_id = target_workspace
    and report.user_id = before_task.assignee_id
    and report.report_type = 'daily_plan'
    and report.period_end = (timezone('Asia/Shanghai', now()))::date
    and exists (
      select 1
      from jsonb_array_elements(coalesce(report.workflow_state -> 'plan_items', '[]'::jsonb)) item
      where item ->> 'taskId' = target_task::text
    )
  order by report.updated_at desc
  limit 1
  for update;

  if report_row.id is not null then
    select jsonb_agg(
      case when item.value ->> 'taskId' = target_task::text then
        item.value || jsonb_build_object(
          'title', new_title,
          'kind', new_work_type,
          'scope', project_scope,
          'projectId', coalesce(new_project::text, ''),
          'projectName', project_name
        )
      else item.value end
      order by item.ordinality
    ) into updated_items
    from jsonb_array_elements(coalesce(report_row.workflow_state -> 'plan_items', '[]'::jsonb))
      with ordinality item(value, ordinality);

    select string_agg(
      item.ordinality::text || '. [' ||
      case item.value ->> 'kind'
        when 'project' then
          case item.value ->> 'scope' when 'department' then '部门主线' else '公司主线' end ||
          case when coalesce(item.value ->> 'projectName', '') <> '' then ':' || (item.value ->> 'projectName') else '' end
        when 'routine' then '日常'
        else '临时'
      end || '] ' || (item.value ->> 'title'), E'\n' order by item.ordinality
    ) into updated_content
    from jsonb_array_elements(coalesce(updated_items, '[]'::jsonb))
      with ordinality item(value, ordinality);

    previous_revisions := coalesce(report_row.workflow_state -> 'revisions', '[]'::jsonb)
      || jsonb_build_array(jsonb_build_object(
        'revised_at', now(),
        'source', 'task_edit',
        'previous_content', report_row.content,
        'previous_plan_items', report_row.workflow_state -> 'plan_items'
      ));

    update public.work_reports set
      content = coalesce(updated_content, content),
      workflow_state = jsonb_set(
        jsonb_set(workflow_state, '{plan_items}', coalesce(updated_items, '[]'::jsonb), true),
        '{revisions}', previous_revisions, true
      ),
      updated_at = now()
    where id = report_row.id and workspace_id = target_workspace;
  end if;

  insert into public.work_events (
    workspace_id, user_id, work_item_id, project_id, event_type, from_state, to_state, payload
  ) values (
    target_workspace, caller, target_task, after_task.project_id,
    'task_details_changed', before_task.status, after_task.status,
    jsonb_build_object(
      'before', jsonb_build_object(
        'title', before_task.title, 'summary', before_task.summary,
        'workType', before_task.work_type, 'projectId', before_task.project_id
      ),
      'after', jsonb_build_object(
        'title', after_task.title, 'summary', after_task.summary,
        'workType', after_task.work_type, 'projectId', after_task.project_id
      ),
      'reportId', report_row.id
    )
  );

  return to_jsonb(after_task) || jsonb_build_object('reportId', report_row.id);
end $$;

revoke execute on function opc_private.update_task_details(uuid, uuid, jsonb, uuid[])
  from public, anon;
grant execute on function opc_private.update_task_details(uuid, uuid, jsonb, uuid[])
  to authenticated, service_role;

create or replace function public.update_task_details(
  target_workspace uuid,
  target_task uuid,
  task_input jsonb,
  collaborator_users uuid[] default array[]::uuid[]
) returns jsonb
language sql security invoker set search_path = '' as $$
  select opc_private.update_task_details(
    target_workspace,
    target_task,
    task_input,
    collaborator_users
  )
$$;

revoke execute on function public.update_task_details(uuid, uuid, jsonb, uuid[])
  from public, anon;
grant execute on function public.update_task_details(uuid, uuid, jsonb, uuid[])
  to authenticated;
