-- Atomic comment + mention notification action for the team collaboration UI.

create or replace function public.create_workspace_comment(
  target_workspace uuid,
  comment_target_type text,
  comment_target_id uuid,
  comment_body text,
  mentioned_users uuid[] default array[]::uuid[]
) returns public.comments
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  created_comment public.comments;
  author_name text;
begin
  if not public.is_workspace_member(target_workspace) then raise exception 'workspace member required'; end if;
  if comment_target_type not in ('project', 'task', 'run') then raise exception 'invalid comment target'; end if;
  if nullif(btrim(comment_body), '') is null then raise exception 'comment body required'; end if;

  insert into public.comments (workspace_id, target_type, target_id, author_id, body)
  values (target_workspace, comment_target_type, comment_target_id, auth.uid(), left(btrim(comment_body), 2000))
  returning * into created_comment;

  insert into public.comment_mentions (comment_id, user_id)
  select created_comment.id, member.user_id
  from public.workspace_members member
  where member.workspace_id = target_workspace
    and member.user_id <> auth.uid()
    and member.user_id = any(coalesce(mentioned_users, array[]::uuid[]))
  on conflict do nothing;

  select coalesce(nullif(display_name, ''), split_part(email, '@', 1), '成员')
  into author_name from public.profiles where id = auth.uid();
  author_name := coalesce(author_name, '成员');

  insert into public.notifications (workspace_id, user_id, type, title, body, target_type, target_id, dedupe_key)
  select target_workspace, mention.user_id, 'mention', author_name || ' @了你', created_comment.body,
    comment_target_type, comment_target_id, 'mention:' || created_comment.id || ':' || mention.user_id
  from public.comment_mentions mention where mention.comment_id = created_comment.id
  on conflict (workspace_id, dedupe_key) do nothing;

  return created_comment;
end $$;

revoke all on function public.create_workspace_comment(uuid, text, uuid, text, uuid[]) from public;
grant execute on function public.create_workspace_comment(uuid, text, uuid, text, uuid[]) to authenticated;
