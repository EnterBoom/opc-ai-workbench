create extension if not exists pgcrypto;

create type public.workspace_role as enum ('owner', 'admin', 'member');
create type public.knowledge_visibility as enum ('private', 'team');

create table public.profiles (id uuid primary key references auth.users on delete cascade, email text not null, display_name text not null default '', created_at timestamptz not null default now());
create table public.workspaces (id uuid primary key default gen_random_uuid(), name text not null, owner_id uuid not null references public.profiles, created_at timestamptz not null default now());
create table public.workspace_members (workspace_id uuid references public.workspaces on delete cascade, user_id uuid references public.profiles on delete cascade, role public.workspace_role not null default 'member', created_at timestamptz not null default now(), primary key (workspace_id, user_id));
create table public.workspace_invitations (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, email text not null, role public.workspace_role not null default 'member', token_hash text not null unique, expires_at timestamptz not null, accepted_at timestamptz, created_at timestamptz not null default now());

create table public.projects (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, name text not null, goal text not null, workflow text not null default 'operations', status text not null default 'active', owner_id uuid references public.profiles, current_stage text not null default '', next_action text not null default '', start_date date, deadline date, closeout_summary text not null default '', closeout_snapshot jsonb, completed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.tasks (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, project_id uuid not null references public.projects on delete cascade, title text not null, summary text not null default '', kind text not null default 'general', status text not null default 'inbox', priority text not null default 'normal', start_date date, end_date date, assignee_id uuid references public.profiles, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.task_metrics (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, task_id uuid not null references public.tasks on delete cascade, name text not null, operator text not null check (operator in ('gte','lte','eq')), target_value numeric not null, actual_value numeric, unit text not null default '');
create table public.task_checklist (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, task_id uuid not null references public.tasks on delete cascade, title text not null, done boolean not null default false, completed_at timestamptz);
create table public.task_dependencies (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, predecessor_task_id uuid not null references public.tasks on delete cascade, successor_task_id uuid not null references public.tasks on delete cascade, type text not null check (type in ('FS','SS','FF','SF')), lag_days integer not null default 0, unique (predecessor_task_id, successor_task_id), check (predecessor_task_id <> successor_task_id));

create or replace function public.validate_task_dependency() returns trigger language plpgsql set search_path = public as $$
declare predecessor_workspace uuid; successor_workspace uuid;
begin
  select workspace_id into predecessor_workspace from tasks where id = new.predecessor_task_id;
  select workspace_id into successor_workspace from tasks where id = new.successor_task_id;
  if predecessor_workspace is distinct from new.workspace_id or successor_workspace is distinct from new.workspace_id then raise exception 'cross-workspace dependency rejected'; end if;
  if exists(with recursive downstream(id) as (select successor_task_id from task_dependencies where predecessor_task_id = new.successor_task_id union select d.successor_task_id from task_dependencies d join downstream x on d.predecessor_task_id = x.id) select 1 from downstream where id = new.predecessor_task_id) then raise exception 'cyclic dependency rejected'; end if;
  return new;
end $$;
create trigger task_dependency_guard before insert or update on public.task_dependencies for each row execute function public.validate_task_dependency();

create table public.comments (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, target_type text not null check (target_type in ('project','task','run')), target_id uuid not null, author_id uuid not null references public.profiles, body text not null, created_at timestamptz not null default now());
create table public.comment_mentions (comment_id uuid references public.comments on delete cascade, user_id uuid references public.profiles on delete cascade, primary key (comment_id, user_id));
create table public.notifications (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, user_id uuid not null references public.profiles on delete cascade, type text not null, title text not null, body text not null default '', target_type text, target_id uuid, dedupe_key text not null unique, read_at timestamptz, created_at timestamptz not null default now());
create table public.assistant_runs (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, task_id uuid references public.tasks on delete set null, status text not null, summary text not null default '', artifact jsonb, created_at timestamptz not null default now(), completed_at timestamptz);
create table public.knowledge_items (id uuid primary key, workspace_id uuid not null references public.workspaces on delete cascade, title text not null, content text not null, visibility public.knowledge_visibility not null default 'private', status text not null default 'draft', evidence_level text not null default 'unknown', created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.workspace_runners (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, name text not null, token_hash text not null unique, revoked_at timestamptz, last_seen_at timestamptz, created_at timestamptz not null default now());
create table public.runner_jobs (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, runner_id uuid references public.workspace_runners on delete set null, idempotency_key text not null, status text not null default 'queued', payload jsonb not null, lease_until timestamptz, attempts integer not null default 0, result jsonb, error text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (workspace_id, idempotency_key));
create table public.feishu_user_bindings (user_id uuid primary key references public.profiles on delete cascade, open_id text not null unique, access_token_ciphertext text not null, expires_at timestamptz, created_at timestamptz not null default now());
create table public.notification_outbox (id uuid primary key default gen_random_uuid(), notification_id uuid not null references public.notifications on delete cascade, channel text not null check (channel in ('feishu')), status text not null default 'pending', attempts integer not null default 0, next_attempt_at timestamptz not null default now(), error text, created_at timestamptz not null default now(), unique (notification_id, channel));

create or replace function public.is_workspace_member(target uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from workspace_members where workspace_id = target and user_id = auth.uid()) $$;
create or replace function public.has_workspace_role(target uuid, allowed public.workspace_role[]) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from workspace_members where workspace_id = target and user_id = auth.uid() and role = any(allowed)) $$;

alter table public.profiles enable row level security;
create policy profiles_self on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_workspace_peers on public.profiles for select using (exists(select 1 from public.workspace_members mine join public.workspace_members peer on peer.workspace_id = mine.workspace_id where mine.user_id = auth.uid() and peer.user_id = profiles.id));

do $$ declare table_name text; begin foreach table_name in array array['workspaces','workspace_members','workspace_invitations','projects','tasks','task_metrics','task_checklist','task_dependencies','comments','comment_mentions','notifications','assistant_runs','knowledge_items','workspace_runners','runner_jobs','notification_outbox'] loop execute format('alter table public.%I enable row level security', table_name); end loop; end $$;
alter table public.feishu_user_bindings enable row level security;

create policy workspaces_read on public.workspaces for select using (public.is_workspace_member(id));
create policy workspaces_create on public.workspaces for insert with check (owner_id = auth.uid());
create policy workspaces_update on public.workspaces for update using (public.has_workspace_role(id, array['owner','admin']::public.workspace_role[]));
create policy workspaces_delete on public.workspaces for delete using (public.has_workspace_role(id, array['owner']::public.workspace_role[]));
create policy members_read on public.workspace_members for select using (public.is_workspace_member(workspace_id));
create policy members_manage on public.workspace_members for all using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])) with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));
create policy members_owner_bootstrap on public.workspace_members for insert with check (user_id = auth.uid() and exists(select 1 from public.workspaces where id = workspace_id and owner_id = auth.uid()));
create policy invitations_read on public.workspace_invitations for select using (public.is_workspace_member(workspace_id) or lower(email) = lower(auth.jwt() ->> 'email'));
create policy invitations_manage on public.workspace_invitations for all using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])) with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));

do $$ declare table_name text; begin foreach table_name in array array['projects','tasks','task_metrics','task_checklist','task_dependencies','comments','assistant_runs'] loop execute format('create policy %I_member_access on public.%I for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id))', table_name, table_name); end loop; end $$;
create policy knowledge_read on public.knowledge_items for select using (public.is_workspace_member(workspace_id) and (visibility = 'team' or exists(select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())));
create policy knowledge_write on public.knowledge_items for all using (public.is_workspace_member(workspace_id)) with check (public.is_workspace_member(workspace_id));
create policy notifications_self on public.notifications for select using (user_id = auth.uid());
create policy notifications_update_self on public.notifications for update using (user_id = auth.uid());
create policy mentions_read on public.comment_mentions for select using (exists(select 1 from public.comments where id = comment_id and public.is_workspace_member(workspace_id)));
create policy mentions_create on public.comment_mentions for insert with check (exists(select 1 from public.comments where id = comment_id and author_id = auth.uid()));
create policy runners_manage on public.workspace_runners for all using (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[])) with check (public.has_workspace_role(workspace_id, array['owner','admin']::public.workspace_role[]));
create policy runner_jobs_read on public.runner_jobs for select using (public.is_workspace_member(workspace_id));
create policy outbox_read on public.notification_outbox for select using (exists(select 1 from public.notifications where id = notification_id and user_id = auth.uid()));
create policy feishu_binding_self on public.feishu_user_bindings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
