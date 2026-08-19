-- Keep Feishu binding compatible with pgcrypto installed in the extensions schema.

create or replace function public.create_feishu_binding_code(target_workspace uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare raw_code text; expires timestamptz := now() + interval '10 minutes';
begin
  if auth.uid() is null or not public.is_workspace_member(target_workspace) then raise exception 'workspace membership required'; end if;
  delete from public.feishu_binding_codes where user_id = auth.uid() and workspace_id = target_workspace and used_at is null;
  raw_code := encode(extensions.gen_random_bytes(6), 'hex');
  insert into public.feishu_binding_codes (user_id, workspace_id, code_hash, expires_at)
  values (auth.uid(), target_workspace, encode(extensions.digest(raw_code, 'sha256'), 'hex'), expires);
  return jsonb_build_object('code', raw_code, 'expiresAt', expires);
end $$;

create or replace function public.redeem_feishu_binding_code(raw_code text, sender_open_id text, sender_chat_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare binding_code public.feishu_binding_codes%rowtype; workspace_name text;
begin
  if sender_open_id = '' or sender_chat_id = '' then raise exception 'feishu identity missing'; end if;
  select * into binding_code from public.feishu_binding_codes
  where code_hash = encode(extensions.digest(lower(btrim(raw_code)), 'sha256'), 'hex')
  for update;
  if binding_code.id is null or binding_code.expires_at <= now() then raise exception 'binding code is invalid or expired'; end if;
  if binding_code.used_at is null then
    insert into public.feishu_user_bindings (user_id, workspace_id, open_id, chat_id, updated_at)
    values (binding_code.user_id, binding_code.workspace_id, sender_open_id, sender_chat_id, now())
    on conflict (user_id) do update set workspace_id = excluded.workspace_id, open_id = excluded.open_id, chat_id = excluded.chat_id, updated_at = now();
    update public.feishu_binding_codes set used_at = now() where id = binding_code.id;
  elsif not exists (
    select 1 from public.feishu_user_bindings
    where user_id = binding_code.user_id and workspace_id = binding_code.workspace_id and open_id = sender_open_id and chat_id = sender_chat_id
  ) then raise exception 'binding code was already used';
  end if;
  select name into workspace_name from public.workspaces where id = binding_code.workspace_id;
  return jsonb_build_object('user_id', binding_code.user_id, 'workspace_id', binding_code.workspace_id, 'open_id', sender_open_id, 'chat_id', sender_chat_id, 'workspace_name', workspace_name);
end $$;

revoke execute on function public.create_feishu_binding_code(uuid) from public, anon;
grant execute on function public.create_feishu_binding_code(uuid) to authenticated;
revoke execute on function public.redeem_feishu_binding_code(text, text, text) from public, anon, authenticated;
grant execute on function public.redeem_feishu_binding_code(text, text, text) to service_role;
