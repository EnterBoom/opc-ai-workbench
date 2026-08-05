# OPC 飞书机器人

飞书是同一套 OPC 数据的轻量消息入口，不另建任务库。网页继续负责项目配置、排期和复杂编辑；机器人只处理成员绑定、自己的 Today、明确回写命令和通知。

## 飞书后台配置

1. 创建企业自建应用并开启机器人。
2. 开通应用发消息和接收单聊消息权限；群聊使用时再开通群聊 @ 机器人权限。
3. 选择长连接并订阅 `im.message.receive_v1`。
4. 发布应用版本并添加机器人。

## 团队模式配置

团队模式依赖 `004_feishu_notification_loop.sql`，并要求下列变量只存在于服务端 `.env.local`：

```dotenv
OPC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=server-only-key
FEISHU_APP_ID=cli_xxx
FEISHU_APP_SECRET=xxx
FEISHU_DAILY_PUSH_TIME=09:00
```

`SUPABASE_SERVICE_ROLE_KEY` 只供本机机器人领取 outbox 和执行受约束的 RPC，不能进入浏览器、飞书消息或日志。

启动：

```bash
npm run feishu
```

### 成员绑定

1. 成员登录 OPC 网页，打开“账号与集成”。
2. 选择自己有权访问的 Workspace，生成 10 分钟有效的一次性绑定码。
3. 私聊机器人发送 `绑定工作台 12位绑定码`。

绑定码由登录成员生成，使用后失效。不同飞书 `open_id` 分别映射到 OPC 成员；Today 和写操作都按绑定成员过滤。一个成员当前只保留一个主要飞书 Workspace，重新绑定会切换它。

## 明确命令

```text
今日任务
完成 任务名或六位任务编号
等待 任务名 | 等待原因
记录：一段还没有整理好的真实想法
帮助
```

- “完成”和“等待”只能操作分配给当前绑定成员的进行中任务；重名或模糊匹配到多项时不会修改数据。
- “等待”必须带 `| 原因`。
- “记录”只写入运行机器上的 OPC 待整理箱，不上传私人原始材料、本机路径或正式知识。
- 自由聊天式任务拆解未启用。

## 通知和可靠性

任务指派、评论 @、到期/逾期、Codex 候选产物完成或失败都会写入既有 `notifications`，再由唯一 `(notification_id, feishu)` outbox 发送。每日任务也先按成员生成幂等通知，再走同一 outbox。

- 重复飞书事件先按 `message_id` 去重，失败事件可以安全重试。
- outbox 使用数据库锁认领；发送失败不会回滚任务、评论或 Run。
- 同一 outbox ID 同时作为飞书发送 UUID，降低进程重启后的重复投递。
- 失败最多自动尝试 5 次，按指数退避；最终状态和脱敏错误保留在 outbox。
- 消息日志只保留事件 ID、命令类型和脱敏错误，不保存命令正文；发送前会隐藏本机绝对路径。

## 本地 JSON 兼容模式

`OPC_DATA_BACKEND=json` 时继续保留原来的单用户机器人，使用 `FEISHU_WORKSPACE_ID` 和首次发送“绑定工作台”的方式。多成员身份、团队通知 outbox 和安全绑定码只在 Supabase 团队模式启用。

## 验收边界

没有真实 `FEISHU_APP_ID`、`FEISHU_APP_SECRET`、Supabase URL 和 Service Role Key 时，只能完成解析、身份过滤、重复事件、outbox 重试、未配置态、测试和构建验证。必须在真实飞书应用完成长连接、消息回写和失败重试后，才能标记为在线启用。
