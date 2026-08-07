# OPC V1 · 07 集成验收记录

> 验收日期：2026-08-06
> 验收分支：`codex/opc-v1-stage-06-desktop`
> 验收范围：07 集成验收与发布

## 已完成的本机验收

- `npm test`：30 项测试通过。
- `npm run build`：Next.js 生产构建通过。
- `npm run migrate:supabase:dry-run`：通过；未上传私人知识、运行记录、绝对路径或 Demo 数据，迁移 ID 可重复生成。
- 浏览器验收：Today、项目、内容、知识、执行记录、桌面入口、集成设置和管理驾驶舱未配置状态可访问；1005px 视口无横向溢出。
- 项目收尾、知识提案、管理驾驶舱聚合、成员可见性、飞书幂等解析、Runner 安全边界均有本机测试覆盖。
- JSON 备份与恢复演练通过：`data/opc/workspace.json` 与 Demo workspace 快照恢复后 SHA-256 一致。

## 已完成的本机在线验收（2026-08-07）

- 飞书机器人真实长连接通过：`scripts/feishu-bot.mjs` 以本地单用户模式连接成功，工作台状态更新为 `connected`，`lastConnectedAt` 实时刷新。
- 飞书每日推送通过：2026-08-07 14:18 已向绑定会话真实推送当日工作简报，`lastPushDate` 更新为当天。
- 飞书消息处理通道在线：机器人已绑定用户与会话，`今日任务 / 完成 / 等待 / 记录` 命令走真实长连接接收路径；绑定后消息按幂等键去重。
- 飞书自由文本写回通过：2026-08-07 06:26 绑定会话发送自由文本「飞书回写测试」，自动保存为待提交草稿（`status=pending`，来源 `飞书机器人`），未修改任务或正式知识。

## 尚未在线验收

- Supabase 真实注册、登录、RLS 和团队 Workspace 权限。
- Runner 连接真实云端队列后的领取、租约超时、重试和重复回传。

以上能力在未配置凭据和服务端点时保持“未启用”，不得描述为已上线。

## 下一步

1. 配置独立的测试 Supabase 项目并完成注册、邀请、角色和 RLS 验收。
2. 配置受控 Runner endpoint（`OPC_RUNNER_ENDPOINT` / `OPC_RUNNER_TOKEN`），完成真实租约、超时、重试和重复回传验收。
3. 配置测试 Supabase（`NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` / `SERVICE_ROLE_KEY`），完成真实注册、登录、RLS 和团队权限验收。
4. 两项剩余在线验收全部通过后，再将 07 标记为完成并发布交接版本。
