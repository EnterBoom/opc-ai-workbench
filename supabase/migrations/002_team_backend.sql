-- OPC V1 team backend hardening. Run after 001_opc_v1.sql.

alter table public.workspaces add column if not exists kind text not null default 'team' check (kind in ('personal', 'team'));
alter table public.workspace_invitations add column if not exists inviter_id uuid references public.profiles;
alter table public.knowledge_items add column if not exists owner_id uuid references public.profiles;

insert into public.profiles (id, email, display_name)
select id, coalesce(email, ''), coalesce(raw_user_meta_data ->> 'display_name', split_part(coalesce(email, ''), '@', 1), '')
from auth.users
on conflict (id) do update set email = excluded.email;

update public.knowledge_items knowledge
set owner_id = workspace.owner_id
from public.workspaces workspace
where workspace.id = knowledge.workspace_id and knowledge.owner_id is null;
alter table public.knowledge_items alter column owner_id set not null;
update public.knowledge_items set visibility = 'private' where visibility = 'team' and status <> 'confirmed';
alter table public.knowledge_items add constraint knowledge_team_requires_confirmation check (visibility = 'private' or status = 'confirmed');

alter table public.workspace_invitations drop constraint if exists workspace_invitations_role_check;
alter table public.workspace_invitations add constraint workspace_invitations_role_check check (role <> 'owner');
alter table public.notifications drop constraint if exists notifications_dedupe_key_key;
alter table public.notifications add constraint notifications_workspace_dedupe_key_key unique (workspace_id, dedupe_key);

alter table public.projects add constraint projects_workspace_id_id_key unique (workspace_id, id);
alter table public.tasks add constraint tasks_workspace_id_id_key unique (workspace_id, id);
alter table public.task_metrics add constraint task_metrics_workspace_task_fkey foreign key (workspace_id, task_id) references public.tasks (workspace_id, id) on delete cascade;
alter table public.task_checklist add constraint task_checklist_workspace_task_fkey foreign key (workspace_id, task_id) references public.tasks (workspace_id, id) on delete cascade;
alter table public.task_dependencies add constraint task_dependencies_workspace_predecessor_fkey foreign key (workspace_id, predecessor_task_id) references public.tasks (workspace_id, id) on delete cascade;
alter table public.task_dependencies add constraint task_dependencies_workspace_successor_fkey foreign key (workspace_id, successor_task_id) references public.tasks (workspace_id, id) on delete cascade;
create or replace function public.validate_workspace_reference() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'projects' and new.owner_id is not null and not exists (
    select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id
  ) then raise exception 'project owner must belong to workspace';
  elsif tg_table_name = 'tasks' and new.assignee_id is not null and not exists (
    select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.assignee_id
  ) then raise exception 'task assignee must belong to workspace';
  elsif tg_table_name = 'comments' and not (
    (new.target_type = 'project' and exists (select 1 from public.projects where id = new.target_id and workspace_id = new.workspace_id))
    or (new.target_type = 'task' and exists (select 1 from public.tasks where id = new.target_id and workspace_id = new.workspace_id))
    or (new.target_type = 'run' and exists (select 1 from public.assistant_runs where id = new.target_id and workspace_id = new.workspace_id))
  ) then raise exception 'comment target must belong to workspace';
  elsif tg_table_name = 'assistant_runs' and new.task_id is not null and not exists (
    select 1 from public.tasks where id = new.task_id and workspace_id = new.workspace_id
  ) then raise exception 'run task must belong to workspace';
  elsif tg_table_name = 'notifications' and not exists (
    select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.user_id
  ) then raise exception 'notification user must belong to workspace';
  elsif tg_table_name = 'knowledge_items' and not exists (
    select 1 from public.workspace_members where workspace_id = new.workspace_id and user_id = new.owner_id
  ) then raise exception 'knowledge owner must belong to workspace';
  end if;
  return new;
end $$;

create trigger projects_workspace_reference_guard before insert or update on public.projects for each row execute function public.validate_workspace_reference();
create trigger tasks_workspace_reference_guard before insert or update on public.tasks for each row execute function public.validate_workspace_reference();
create trigger comments_workspace_reference_guard before insert or update on public.comments for each row execute function public.validate_workspace_reference();
create trigger assistant_runs_workspace_reference_guard before insert or update on public.assistant_runs for each row execute function public.validate_workspace_reference();
create trigger notifications_workspace_reference_guard before insert or update on public.notifications for each row execute function public.validate_workspace_reference();
create trigger knowledge_workspace_reference_guard before insert or update on public.knowledge_items for each row execute function public.validate_workspace_reference();

create or replace function public.protect_workspace_owner() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.owner_id is distinct from old.owner_id then raise exception 'workspace owner transfer is not supported'; end if;
  return new;
end $$;
create trigger workspaces_owner_guard before update of owner_id on public.workspaces for each row execute function public.protect_workspace_owner();

create or replace function public.validate_comment_mention() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if not exists (
    select 1 from public.comments comment
    join public.workspace_members member on member.workspace_id = comment.workspace_id
    where comment.id = new.comment_id and member.user_id = new.user_id
  ) then raise exception 'mentioned user must belong to workspace';
  end if;
  return new;
end $$;
create trigger comment_mentions_workspace_guard before insert or update on public.comment_mentions for each row execute function public.validate_comment_mention();

create or replace function public.handle_new_opc_user() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare personal_workspace uuid;
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1), '')
  )
  on conflict (id) do update set email = excluded.email;
  insert into public.workspaces (name, owner_id, kind)
  values (coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), '个人') || ' 的个人工作台', new.id, 'personal')
  returning id into personal_workspace;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (personal_workspace, new.id, 'owner');
  return new;
end $$;
drop trigger if exists on_auth_user_created_opc on auth.users;
create trigger on_auth_user_created_opc after insert on auth.users for each row execute function public.handle_new_opc_user();

with missing as (
  select profile.id, coalesce(nullif(split_part(profile.email, '@', 1), ''), '个人') || ' 的个人工作台' as name
  from public.profiles profile
  where not exists (select 1 from public.workspaces workspace where workspace.owner_id = profile.id and workspace.kind = 'personal')
), inserted as (
  insert into public.workspaces (name, owner_id, kind)
  select name, id, 'personal' from missing
  returning id, owner_id
)
insert into public.workspace_members (workspace_id, user_id, role)
select id, owner_id, 'owner' from inserted
on conflict do nothing;

create or replace function public.create_team_workspace(team_name text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare workspace_id uuid;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if nullif(btrim(team_name), '') is null then raise exception 'workspace name required'; end if;
  insert into public.workspaces (name, owner_id, kind)
  values (left(btrim(team_name), 120), auth.uid(), 'team') returning id into workspace_id;
  insert into public.workspace_members (workspace_id, user_id, role) values (workspace_id, auth.uid(), 'owner');
  return workspace_id;
end $$;

create or replace function public.create_workspace_invitation(
  target_workspace uuid,
  target_email text,
  target_role public.workspace_role default 'member'
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare raw_token text; expires_at timestamptz := now() + interval '7 days'; invitation_id uuid;
begin
  if not public.has_workspace_role(target_workspace, array['owner','admin']::public.workspace_role[]) then raise exception 'workspace admin required'; end if;
  if not exists (select 1 from public.workspaces where id = target_workspace and kind = 'team') then raise exception 'personal workspace cannot invite members'; end if;
  if target_role = 'owner' then raise exception 'owner invitations are not allowed'; end if;
  if lower(btrim(target_email)) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid invitation email'; end if;
  raw_token := encode(gen_random_bytes(32), 'hex');
  insert into public.workspace_invitations (workspace_id, email, role, token_hash, expires_at, inviter_id)
  values (target_workspace, lower(btrim(target_email)), target_role, encode(digest(raw_token, 'sha256'), 'hex'), expires_at, auth.uid())
  returning id into invitation_id;
  return jsonb_build_object('id', invitation_id, 'workspaceId', target_workspace, 'email', lower(btrim(target_email)), 'role', target_role, 'token', raw_token, 'expiresAt', expires_at);
end $$;

create or replace function public.accept_workspace_invitation(invitation_token text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare invitation public.workspace_invitations%rowtype; current_email text;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select lower(email) into current_email from public.profiles where id = auth.uid();
  select * into invitation from public.workspace_invitations
  where token_hash = encode(digest(invitation_token, 'sha256'), 'hex') and accepted_at is null
  for update;
  if invitation.id is null or invitation.expires_at <= now() then raise exception 'invitation is invalid or expired'; end if;
  if lower(invitation.email) <> current_email then raise exception 'invitation email does not match current user'; end if;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (invitation.workspace_id, auth.uid(), invitation.role)
  on conflict (workspace_id, user_id) do update set role = excluded.role
  where public.workspace_members.role <> 'owner';
  update public.workspace_invitations set accepted_at = now() where id = invitation.id;
  return invitation.workspace_id;
end $$;

create or replace function public.set_workspace_member_role(
  target_workspace uuid,
  target_user uuid,
  target_role public.workspace_role
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_workspace_role(target_workspace, array['owner','admin']::public.workspace_role[]) then raise exception 'workspace admin required'; end if;
  if not exists (select 1 from public.workspaces where id = target_workspace and kind = 'team') then raise exception 'personal workspace members cannot be changed'; end if;
  if target_role = 'owner' then raise exception 'owner role cannot be assigned'; end if;
  update public.workspace_members set role = target_role
  where workspace_id = target_workspace and user_id = target_user and role <> 'owner';
  if not found then raise exception 'member not found or owner protected'; end if;
end $$;

create or replace function public.remove_workspace_member(target_workspace uuid, target_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_workspace_role(target_workspace, array['owner','admin']::public.workspace_role[]) then raise exception 'workspace admin required'; end if;
  if not exists (select 1 from public.workspaces where id = target_workspace and kind = 'team') then raise exception 'personal workspace members cannot be changed'; end if;
  delete from public.workspace_members where workspace_id = target_workspace and user_id = target_user and role <> 'owner';
  if not found then raise exception 'member not found or owner protected'; end if;
end $$;

drop policy if exists members_manage on public.workspace_members;
drop policy if exists members_owner_bootstrap on public.workspace_members;
create policy members_insert on public.workspace_members for insert with check (
  (user_id = auth.uid() and role = 'owner' and exists (select 1 from public.workspaces where id = workspace_id and owner_id = auth.uid()))
  or (role <> 'owner' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]) and exists (select 1 from public.workspaces where id = workspace_id and kind = 'team'))
);
create policy members_update on public.workspace_members for update
using (role <> 'owner' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]) and exists (select 1 from public.workspaces where id = workspace_id and kind = 'team'))
with check (role <> 'owner' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]) and exists (select 1 from public.workspaces where id = workspace_id and kind = 'team'));
create policy members_delete on public.workspace_members for delete
using (role <> 'owner' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]) and exists (select 1 from public.workspaces where id = workspace_id and kind = 'team'));

drop policy if exists invitations_manage on public.workspace_invitations;
create policy invitations_insert on public.workspace_invitations for insert with check (
  role <> 'owner' and inviter_id = auth.uid() and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])
  and exists (select 1 from public.workspaces where id = workspace_id and kind = 'team')
);
create policy invitations_update on public.workspace_invitations for update
using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))
with check (role <> 'owner' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));
create policy invitations_delete on public.workspace_invitations for delete
using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

drop policy if exists projects_member_access on public.projects;
create policy projects_read on public.projects for select using (public.is_workspace_member(workspace_id));
create policy projects_insert on public.projects for insert with check (public.is_workspace_member(workspace_id));
create policy projects_update on public.projects for update using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy projects_delete on public.projects for delete using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

drop policy if exists comments_member_access on public.comments;
create policy comments_read on public.comments for select using (public.is_workspace_member(workspace_id));
create policy comments_insert on public.comments for insert with check (author_id = auth.uid() and public.is_workspace_member(workspace_id));
create policy comments_update on public.comments for update
using (author_id = auth.uid())
with check (author_id = auth.uid() and public.is_workspace_member(workspace_id));
create policy comments_delete on public.comments for delete
using (author_id = auth.uid() or public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

drop policy if exists knowledge_read on public.knowledge_items;
drop policy if exists knowledge_write on public.knowledge_items;
create policy knowledge_read on public.knowledge_items for select using (
  public.is_workspace_member(workspace_id) and (visibility = 'team' or owner_id = auth.uid())
);
create policy knowledge_insert on public.knowledge_items for insert with check (
  owner_id = auth.uid() and public.is_workspace_member(workspace_id)
);
create policy knowledge_update on public.knowledge_items for update
using (public.is_workspace_member(workspace_id) and (owner_id = auth.uid() or (visibility = 'team' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]))))
with check (public.is_workspace_member(workspace_id) and (visibility = 'team' or owner_id = auth.uid()));
create policy knowledge_delete on public.knowledge_items for delete
using (owner_id = auth.uid() or (visibility = 'team' and public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])));

revoke all on function public.create_team_workspace(text) from public;
revoke all on function public.create_workspace_invitation(uuid, text, public.workspace_role) from public;
revoke all on function public.accept_workspace_invitation(text) from public;
revoke all on function public.set_workspace_member_role(uuid, uuid, public.workspace_role) from public;
revoke all on function public.remove_workspace_member(uuid, uuid) from public;
grant execute on function public.create_team_workspace(text) to authenticated;
grant execute on function public.create_workspace_invitation(uuid, text, public.workspace_role) to authenticated;
grant execute on function public.accept_workspace_invitation(text) to authenticated;
grant execute on function public.set_workspace_member_role(uuid, uuid, public.workspace_role) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;
