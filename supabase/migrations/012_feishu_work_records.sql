-- Zhufeng AI Work Assistant V0.1. Run after 011_current_work_consistency.
-- Persist employee work inputs from Feishu as first-class work records.

create table if not exists public.work_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  source text not null default 'feishu',
  source_message_id text,
  raw_text text not null,
  record_date date not null default ((now() at time zone 'Asia/Shanghai')::date),
  status text not null default 'raw' check (status in ('raw', 'parsed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, source, source_message_id)
);

create index if not exists work_records_workspace_user_date
  on public.work_records (workspace_id, user_id, record_date desc, created_at desc);

alter table public.work_records enable row level security;

create policy work_records_self_select on public.work_records
  for select using (
    user_id = auth.uid()
    and public.is_workspace_member(workspace_id)
  );

create policy work_records_self_insert on public.work_records
  for insert with check (
    user_id = auth.uid()
    and public.is_workspace_member(workspace_id)
  );

create policy work_records_self_update on public.work_records
  for update using (
    user_id = auth.uid()
    and public.is_workspace_member(workspace_id)
  ) with check (
    user_id = auth.uid()
    and public.is_workspace_member(workspace_id)
  );

create or replace function public.feishu_create_work_record(
  sender_open_id text,
  event_message_id text,
  work_text text
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  binding public.feishu_user_bindings%rowtype;
  record_row public.work_records%rowtype;
begin
  if nullif(btrim(work_text), '') is null then
    raise exception 'work record cannot be empty';
  end if;
  if nullif(btrim(event_message_id), '') is null then
    raise exception 'event message id required';
  end if;

  select binding_row.* into binding
  from public.feishu_user_bindings binding_row
  where binding_row.open_id = sender_open_id
    and exists (
      select 1 from public.workspace_members member
      where member.workspace_id = binding_row.workspace_id
        and member.user_id = binding_row.user_id
    )
  limit 1;

  if binding.user_id is null or binding.workspace_id is null then
    raise exception 'feishu member binding required';
  end if;

  insert into public.work_records (
    workspace_id,
    user_id,
    source,
    source_message_id,
    raw_text
  ) values (
    binding.workspace_id,
    binding.user_id,
    'feishu',
    left(event_message_id, 180),
    left(btrim(work_text), 12000)
  )
  on conflict (workspace_id, source, source_message_id)
  do update set updated_at = now()
  returning * into record_row;

  return jsonb_build_object(
    'id', record_row.id,
    'workspace_id', record_row.workspace_id,
    'user_id', record_row.user_id,
    'record_date', record_row.record_date,
    'status', record_row.status
  );
end $$;

revoke all on table public.work_records from anon, authenticated;
grant select, insert, update on table public.work_records to authenticated;

revoke execute on function public.feishu_create_work_record(text, text, text) from public, anon, authenticated;
grant execute on function public.feishu_create_work_record(text, text, text) to service_role;

-- 004 intended these worker-only RPCs for service_role, but Supabase default
-- function grants can leave anon/authenticated execute privileges in place.
revoke execute on function public.redeem_feishu_binding_code(text, text, text) from public, anon, authenticated;
revoke execute on function public.claim_feishu_event(text, text, text) from public, anon, authenticated;
revoke execute on function public.finish_feishu_event(text, text, text) from public, anon, authenticated;
revoke execute on function public.feishu_complete_task(text, uuid, text) from public, anon, authenticated;
revoke execute on function public.feishu_wait_task(text, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.enqueue_due_notifications(date) from public, anon, authenticated;
revoke execute on function public.claim_feishu_outbox(integer) from public, anon, authenticated;
revoke execute on function public.finish_feishu_outbox(uuid, boolean, text) from public, anon, authenticated;

grant execute on function public.redeem_feishu_binding_code(text, text, text) to service_role;
grant execute on function public.claim_feishu_event(text, text, text) to service_role;
grant execute on function public.finish_feishu_event(text, text, text) to service_role;
grant execute on function public.feishu_complete_task(text, uuid, text) to service_role;
grant execute on function public.feishu_wait_task(text, uuid, text, text) to service_role;
grant execute on function public.enqueue_due_notifications(date) to service_role;
grant execute on function public.claim_feishu_outbox(integer) to service_role;
grant execute on function public.finish_feishu_outbox(uuid, boolean, text) to service_role;
