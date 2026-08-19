-- Feishu enterprise identities bind only to team workspaces, never personal workspaces.

create or replace function public.create_feishu_binding_code(target_workspace uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare raw_code text; expires timestamptz := now() + interval '10 minutes';
begin
  if auth.uid() is null
    or not public.is_workspace_member(target_workspace)
    or not exists (select 1 from public.workspaces where id = target_workspace and kind = 'team')
  then raise exception 'team workspace membership required'; end if;
  delete from public.feishu_binding_codes where user_id = auth.uid() and workspace_id = target_workspace and used_at is null;
  raw_code := encode(extensions.gen_random_bytes(6), 'hex');
  insert into public.feishu_binding_codes (user_id, workspace_id, code_hash, expires_at)
  values (auth.uid(), target_workspace, encode(extensions.digest(raw_code, 'sha256'), 'hex'), expires);
  return jsonb_build_object('code', raw_code, 'expiresAt', expires);
end $$;

revoke execute on function public.create_feishu_binding_code(uuid) from public, anon;
grant execute on function public.create_feishu_binding_code(uuid) to authenticated;
