-- Keep report schedules in system settings: only workspace system admins or
-- the business Boss may change them. Direct managers can still read their
-- management scope, but cannot call this SECURITY DEFINER RPC.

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
begin
  if caller is null or not public.is_workspace_member(target_workspace) then
    raise exception 'workspace membership required';
  end if;
  if not (
    public.has_workspace_role(
      target_workspace,
      array['owner','admin']::public.workspace_role[]
    )
    or public.is_business_boss(target_workspace, caller)
  ) then
    raise exception 'report schedule management required';
  end if;
  if nullif(btrim(schedule_name), '') is null then
    raise exception 'schedule name required';
  end if;
  if schedule_report_type not in ('daily_plan', 'weekly', 'biweekly') then
    raise exception 'invalid report type';
  end if;
  if schedule_visibility not in ('workspace', 'restricted') then
    raise exception 'invalid visibility';
  end if;
  if coalesce(cardinality(assigned_users), 0) = 0 then
    raise exception 'assigned members required';
  end if;
  if schedule_report_type = 'daily_plan' and not (
    schedule_prompt_time < schedule_followup_time
    and schedule_followup_time < schedule_due_time
  ) then
    raise exception 'invalid morning schedule';
  end if;

  if exists (
    select 1 from unnest(assigned_users) assigned(user_id)
    where not exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = assigned.user_id
        and member.active = true
    )
  ) then
    raise exception 'assigned member outside workspace';
  end if;

  if exists (
    select 1 from unnest(coalesce(viewer_users, array[]::uuid[])) viewer(user_id)
    where not exists (
      select 1 from public.workspace_members member
      where member.workspace_id = target_workspace
        and member.user_id = viewer.user_id
        and member.active = true
    )
  ) then
    raise exception 'viewer must be an active workspace member';
  end if;

  if schedule_id is not null then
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
    if saved_id is null then raise exception 'report schedule not found'; end if;
  else
    insert into public.report_policies (
      workspace_id, name, report_type, due_weekday, due_time,
      prompt_time, followup_time, active_weekdays, visibility, created_by
    ) values (
      target_workspace, left(btrim(schedule_name), 120), schedule_report_type,
      schedule_due_weekday, schedule_due_time, schedule_prompt_time,
      schedule_followup_time, schedule_active_weekdays, schedule_visibility,
      caller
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

revoke execute on function public.save_report_schedule(
  uuid, uuid, text, text, smallint, time, time, time,
  smallint[], text, uuid[], uuid[]
) from public, anon;
grant execute on function public.save_report_schedule(
  uuid, uuid, text, text, smallint, time, time, time,
  smallint[], text, uuid[], uuid[]
) to authenticated;
