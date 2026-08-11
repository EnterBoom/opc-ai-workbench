\set ON_ERROR_STOP on

-- Required psql variables:
-- workspace_id, project_id, content_lead_id, content_ops_id,
-- design_lead_id, outsider_id.

begin;

select set_config('opc_test.workspace_id', :'workspace_id', true);
select set_config('opc_test.project_id', :'project_id', true);
select set_config('opc_test.content_lead_id', :'content_lead_id', true);
select set_config('opc_test.content_ops_id', :'content_ops_id', true);
select set_config('opc_test.design_lead_id', :'design_lead_id', true);
select set_config('opc_test.outsider_id', :'outsider_id', true);
select set_config('opc_test.task_id', gen_random_uuid()::text, true);
select set_config('opc_test.comment_id', gen_random_uuid()::text, true);
select set_config('opc_test.run_id', gen_random_uuid()::text, true);

do $$
begin
  if exists (
    select 1 from public.workspace_members
    where workspace_id = current_setting('opc_test.workspace_id')::uuid
      and user_id = current_setting('opc_test.outsider_id')::uuid
  ) then
    raise exception 'outsider unexpectedly belongs to Demo workspace';
  end if;
end $$;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'content_lead_id', 'role', 'authenticated')::text,
  true
);

insert into public.tasks (
  id, workspace_id, project_id, title, summary, kind, work_type,
  status, priority, assignee_id, planned_date, created_by
) values (
  current_setting('opc_test.task_id')::uuid,
  :'workspace_id', :'project_id', '[V2.2.4 SQL SMOKE]',
  'transaction-scoped authenticated trigger test', 'general', 'project',
  'planned', 'normal', :'content_ops_id', current_date, :'content_lead_id'
);

reset role;
do $$
begin
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.task_id')::uuid
        and type = 'assignment'
        and user_id = current_setting('opc_test.content_ops_id')::uuid) <> 1 then
    raise exception 'assignment notification recipient/count mismatch';
  end if;
  if (select count(*) from public.notification_outbox outbox
      join public.notifications notification on notification.id = outbox.notification_id
      where notification.target_id = current_setting('opc_test.task_id')::uuid
        and notification.type = 'assignment') <> 1 then
    raise exception 'assignment outbox count mismatch';
  end if;
end $$;

set local role authenticated;
insert into public.task_collaborators (workspace_id, task_id, user_id)
values (:'workspace_id', current_setting('opc_test.task_id')::uuid, :'design_lead_id');

reset role;
do $$
begin
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.task_id')::uuid
        and type = 'collaboration'
        and user_id = current_setting('opc_test.design_lead_id')::uuid) <> 1 then
    raise exception 'collaborator notification recipient/count mismatch';
  end if;
end $$;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'content_ops_id', 'role', 'authenticated')::text,
  true
);
update public.tasks
set status = 'waiting',
    waiting_on_user_id = :'design_lead_id',
    blocker = 'V2.2.4 SQL smoke waiting handoff'
where id = current_setting('opc_test.task_id')::uuid
  and workspace_id = :'workspace_id';

reset role;
do $$
begin
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.task_id')::uuid
        and type = 'waiting_on_you'
        and user_id = current_setting('opc_test.design_lead_id')::uuid) <> 1 then
    raise exception 'waiting notification recipient/count mismatch';
  end if;
  if not exists (
    select 1 from public.work_events
    where work_item_id = current_setting('opc_test.task_id')::uuid
      and event_type = 'waiting_on_changed'
      and to_state = current_setting('opc_test.design_lead_id')
  ) then
    raise exception 'waiting_on_changed event missing';
  end if;
end $$;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  jsonb_build_object('sub', :'content_lead_id', 'role', 'authenticated')::text,
  true
);
insert into public.comments (id, workspace_id, target_type, target_id, author_id, body)
values (
  current_setting('opc_test.comment_id')::uuid,
  :'workspace_id', 'task', current_setting('opc_test.task_id')::uuid,
  :'content_lead_id', 'V2.2.4 mention smoke'
);
insert into public.comment_mentions (comment_id, user_id)
values (current_setting('opc_test.comment_id')::uuid, :'design_lead_id');

-- Runner owns assistant_run creation; only its status trigger is under test.
reset role;
insert into public.assistant_runs (id, workspace_id, task_id, status, summary)
values (
  current_setting('opc_test.run_id')::uuid,
  :'workspace_id', current_setting('opc_test.task_id')::uuid,
  'proposed', 'V2.2.4 Codex status smoke'
);

do $$
begin
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.task_id')::uuid) <> 4 then
    raise exception 'task notification total mismatch';
  end if;
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.task_id')::uuid
        and type = 'mention'
        and user_id = current_setting('opc_test.design_lead_id')::uuid) <> 1 then
    raise exception 'mention notification recipient/count mismatch';
  end if;
  if (select count(*) from public.notifications
      where target_id = current_setting('opc_test.run_id')::uuid
        and type = 'codex_completed'
        and user_id = current_setting('opc_test.content_ops_id')::uuid) <> 1 then
    raise exception 'Codex notification recipient/count mismatch';
  end if;
  if (select count(*) from public.notification_outbox outbox
      join public.notifications notification on notification.id = outbox.notification_id
      where notification.target_id in (
        current_setting('opc_test.task_id')::uuid,
        current_setting('opc_test.run_id')::uuid
      )) <> 5 then
    raise exception 'notification outbox total mismatch';
  end if;
end $$;

-- Direct client forgery must fail with insufficient privilege, not merely a
-- foreign-key or relationship error.
set local role authenticated;
do $$
declare denied boolean := false;
begin
  begin
    insert into public.notifications (
      workspace_id, user_id, type, title, body, dedupe_key
    ) values (
      current_setting('opc_test.workspace_id')::uuid,
      current_setting('opc_test.content_lead_id')::uuid,
      'forged', 'forged', '', 'forged:' || gen_random_uuid()
    );
  exception when insufficient_privilege then
    denied := true;
  end;
  if not denied then
    raise exception 'authenticated notification forgery was not denied by privilege/RLS';
  end if;
end $$;

do $$
declare denied boolean := false;
begin
  begin
    insert into public.notification_outbox (notification_id, channel)
    values (gen_random_uuid(), 'feishu');
  exception when insufficient_privilege then
    denied := true;
  end;
  if not denied then
    raise exception 'authenticated outbox forgery was not denied by privilege/RLS';
  end if;
end $$;

-- Existing cross-workspace guards must remain effective.
do $$
declare rejected boolean := false;
begin
  begin
    update public.tasks
    set assignee_id = current_setting('opc_test.outsider_id')::uuid
    where id = current_setting('opc_test.task_id')::uuid;
  exception when others then
    rejected := true;
  end;
  if not rejected then raise exception 'cross-workspace assignee was accepted'; end if;
end $$;

do $$
declare rejected boolean := false;
begin
  begin
    update public.tasks
    set waiting_on_user_id = current_setting('opc_test.outsider_id')::uuid
    where id = current_setting('opc_test.task_id')::uuid;
  exception when others then
    rejected := true;
  end;
  if not rejected then raise exception 'cross-workspace waiting target was accepted'; end if;
end $$;

do $$
declare rejected boolean := false;
begin
  begin
    insert into public.task_collaborators (workspace_id, task_id, user_id)
    values (
      current_setting('opc_test.workspace_id')::uuid,
      current_setting('opc_test.task_id')::uuid,
      current_setting('opc_test.outsider_id')::uuid
    );
  exception when others then
    rejected := true;
  end;
  if not rejected then raise exception 'cross-workspace collaborator was accepted'; end if;
end $$;

rollback;
