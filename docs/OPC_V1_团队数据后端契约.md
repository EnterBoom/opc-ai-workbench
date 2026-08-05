# OPC V1 团队数据后端契约

## 后端切换边界

- `OPC_DATA_BACKEND=json`（默认）：现有个人工作台继续读取本地 JSON，邮箱账号和团队 API 明确返回“Supabase 未启用”。
- `OPC_DATA_BACKEND=supabase`：启用邮箱账号、个人/团队 Workspace、邀请、成员和团队数据 API；同时必须配置 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY`。
- 当前个人 JSON 页面不自动上传，也不会因为 Supabase 缺失而退化。团队页面应只消费下述服务，不直接读取本地 JSON。

## 账号与 Workspace

- `POST /api/auth/signup`：邮箱密码注册。若 Supabase 要求邮箱确认，返回 `emailVerificationRequired: true`。
- `POST /api/auth/verify`：服务端校验 Supabase 邮箱 token；默认确认链接也可由 Supabase 托管验证后返回登录页。
- `POST /api/auth/login`：登录并写入 HttpOnly access/refresh cookie。
- `POST /api/auth/refresh`、`POST /api/auth/logout`、`GET /api/auth/session`：刷新、退出和读取当前会话。
- 新 Auth 用户由数据库触发器创建一个 `kind=personal` 的个人 Workspace，并写入 owner 成员关系。
- `GET /api/team/workspaces`、`POST /api/team/workspaces`：列出可访问 Workspace、创建团队 Workspace。
- `GET /api/team/workspaces/:id`：返回当前用户可见的项目、任务、指标、完成项、依赖、评论、通知、执行记录和知识。所有查询同时受服务端成员校验与 RLS 约束。
- `POST /api/team/workspaces/:id/feishu-binding-code`：登录成员为自己生成 10 分钟有效的一次性飞书绑定码；机器人只能用该码绑定对应成员和 Workspace。

## 邀请和角色

- `POST /api/team/workspaces/:id/invitations`：owner/admin 创建 7 天有效的一次性邀请令牌；令牌只在创建响应中返回，交付渠道由后续团队界面负责。
- `POST /api/team/invitations/accept`：已登录且邮箱匹配的用户接受邀请。
- `PATCH|DELETE /api/team/workspaces/:id/members/:userId`：owner/admin 调整或移除非 owner 成员。
- owner：删除 Workspace、保护 owner 身份、拥有 admin 能力。
- admin：管理 Workspace、邀请和非 owner 成员。
- member：读取并推进 Workspace 内项目/任务/评论等协作数据，不能管理成员或 Workspace。

## 数据与隐私

- 所有团队业务表带 `workspace_id`。任务/指标/完成项/依赖使用组合外键防止跨 Workspace 关联；评论目标、通知接收人、负责人和知识 owner 由触发器再次校验。
- 私人知识只允许 `owner_id` 本人读取；只有 `status=confirmed` 的知识才允许切换为 `visibility=team` 并向同 Workspace 成员开放。
- 通知只允许接收者读取和标记已读；评论只能由作者修改，作者或管理员可以删除。
- 飞书事件日志不保存消息正文；通知出站复用 `notification_outbox`，失败不回滚业务写入，最多自动尝试 5 次。
- `lib/backend/supabase.mjs` 是下游服务边界，提供显式成员校验、快照读取和带 Workspace 约束的写入函数。

## JSON 迁移

- `npm run migrate:supabase:dry-run` 永远不上传，只报告候选数量与过滤计数。
- 真正迁移必须显式执行 `node scripts/migrate-json-to-supabase.mjs --apply`，并配置服务端 key 与 `OPC_MIGRATION_OWNER_ID`。
- apply 在第一次网络写入前备份本地 `opc.json` 和同目录 `workspace.json`。
- UUID 由来源 ID 确定，REST 使用 upsert，因此重复执行不会重复建项目或任务。
- Demo、知识正文、Run、评论、通知和本机绝对路径不会上传。

## 当前在线验收边界

本仓库未保存 Supabase 凭据。离线 schema、适配器、API、迁移 dry-run、权限拒绝和 JSON 回归可以验证；注册邮件送达、真实邮箱确认、在线 RLS 与多人并发仍必须在目标 Supabase 项目中验收后才能称为已启用。
