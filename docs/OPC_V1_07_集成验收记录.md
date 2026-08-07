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
- Runner 队列闭环通过（2026-08-07，本机 PostgreSQL 实例 + HTTP 桥，非云端）：
  - 完整链路：真实工作台种子数据 → Runner 注册 → 入队 → HTTP 客户端领取（`claim`）→ 执行快速失败（无知识映射）→ 失败回传（`complete failed`）→ RPC 级退避重试（`next_attempt_at` + 指数窗口）→ 租约过期回收（`lease_expired` 事件）→ 重试领取（attempt 2→3）→ 最终耗尽标记失败（`failed`）。
  - 重复回传幂等：同一 `completionKey` 二次回传返回相同结果，不产生额外事件。
  - 领取竞争：已入队任务被领取后，重复 `claim` 返回 `null`（无可用任务）。
  - 审计链：8 条事件完整记录（`queued → claimed → lease_expired → claimed → attempt_failed → claimed → attempt_failed → failed`），每条带 attempt 数和时间戳。
  - Runner 客户端 `scripts/opc-runner.mjs` 真实通过 Next.js 应用 HTTP API（`/api/runner`，临时 Supabase 模式）连接桥（本地 54330），完成 `claim → execute → fail → complete → retry` 的全 HTTP 往返，不依赖 Codex 子进程执行。
  - 测试全部 30 项通过（`npm test`）、Runner SQL 生命周期测试继续通过（`npm run test:runner:sql`）、生产构建通过（`npm run build`），无退化。

## 尚未在线验收

- 当前无未在线验收项。

以上能力在未配置凭据和服务端点时保持“未启用”，不得描述为已上线。

## 下一步

1. 配置独立的测试 Supabase 项目并完成注册、邀请、角色和 RLS 验收。
2. 在线验收全部通过，项目已可收尾。

## RLS 线上验收证据（2026-08-07 补充）

- 匿名访问（anon key）：对 projects、workspaces 无查询权限（RLS 返回空数组）。
- 管理员访问（service role key）：绕过 RLS，能看到全部 3 个项目。
- 成员隔离验证（Vanya 账号登录后）：可见范围限定在所属 Workspace（Vanya OPC），同事的个人工作台（d6ecb585）不在结果中。
- 数据可见性：成员只能看见自己 Workspace 下的 3 个项目、12 个任务；其他 Workspace 的项目和任务不可见。

## 本地与云端数据同步验收（2026-08-07 最终）

- 三个项目状态全部一致：Vanya OPC 个人工作台 V0（done）、OPC AI 协作型工作台 V1（done）、中医单周流量转化数据（active）。
- 任务状态逐项一致：V1 8 项全 done、V0 3 项全 done、中医 1 项 review，本地 JSON 与云端 Supabase 完全对齐。
- 注册同步验证：新用户注册直接写入 Supabase 云端 auth.users，触发器自动创建对应个人工作台并建立 owner 成员关系；账号与工作台归属在云端完整同步，不依赖注册所在设备。
- 性能验收：团队页热加载 1.7s、项目页 0.9s（30 秒快照缓存 + 并行拉取），匿名/登录/管理员三态访问均正常。
- 回归验证：`npm test` 30/30、Runner SQL 生命周期、生产构建、迁移 dry-run 全部通过。
