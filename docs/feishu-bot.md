# 珠峰 AI 工作助理 · 飞书机器人

飞书机器人是珠峰 AI Work OS 的个人工作入口，不另建一套孤立任务库。

当前目标不是做一个泛聊天机器人，而是先完成：

1. 员工身份绑定；
2. 私聊工作记录沉淀；
3. Today / 日报入口；
4. 任务完成与阻塞回写；
5. 每日主动提醒；
6. 为周报、AI 复盘和模型对话预留统一接口。

## 飞书后台配置

1. 创建企业自建应用并开启机器人。
2. 开通应用发消息和接收单聊消息权限；群聊使用时再开通群聊 @ 机器人权限。
3. 选择长连接并订阅 `im.message.receive_v1`。
4. 发布应用版本并添加机器人。
5. 第一阶段仅给测试成员开放，验收后再扩大到全员。

## 团队模式配置

团队模式依赖：

- `004_feishu_notification_loop.sql`
- `012_feishu_work_records.sql`
- `013_feishu_binding_code_pgcrypto.sql`
- `014_feishu_team_workspace_binding.sql`

并要求下列变量只存在于服务端 `.env.local`：

```dotenv
OPC_DATA_BACKEND=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=server-only-key
FEISHU_APP_ID=cli_xxx
FEISHU_APP_SECRET=xxx
FEISHU_DAILY_PUSH_TIME=09:00
```

`SUPABASE_SERVICE_ROLE_KEY` 只供服务端飞书 Worker 使用，不能进入浏览器、飞书消息或日志。

启动：

```bash
npm run feishu
```

## 成员绑定

1. 成员登录珠峰 AI Work OS，打开“账号与集成”。
2. 选择自己有权访问的团队 Workspace，生成 10 分钟有效的一次性绑定码；个人 Workspace 不允许绑定企业机器人。
3. 私聊机器人发送 `绑定工作台 12位绑定码`。

不同飞书 `open_id` 映射到不同成员。Today、任务回写和工作记录都按绑定成员隔离。

未绑定用户首次私聊时，机器人会引导其联系管理员开通账号、登录珠峰 AI Work OS、生成一次性绑定码并回到飞书完成绑定。当前公司测试环境仍运行在本机，管理员需要另行提供可访问的登录地址；机器人不会向同事发送 `127.0.0.1` 地址。

## 当前交互

```text
帮助
今日工作
日报
完成 任务名或六位任务编号
等待 任务名 | 等待原因
记录：一段工作进展
直接发送任意工作进展
周报
复盘
```

### 自由输入

员工可以直接发送：

```text
今天把跃迁的三个脚本做完了两个，剩下一个学员资料没齐，我已经让教练补了。
```

团队模式不会把这段话写进共享知识库，而是写入 `work_records`：

- `workspace_id`
- `user_id`
- `source=feishu`
- `source_message_id`
- `raw_text`
- `record_date`
- `status`

原始工作输入必须保留，后续 AI 抽取出的任务、项目、阻塞、结果不能覆盖原始记录。

同一个飞书 `message_id` 重复到达时不会重复生成工作记录。

## 当前已支持

### 1. 个人工作记录

自由文本默认作为个人工作记录沉淀，不自动写入正式知识库，也不会擅自改变任务状态。

### 2. Today / 日报入口

机器人可以读取绑定成员自己的 Today，并展示：

- 当天保存的个人工作记录；
- 到期 / 逾期任务；
- 推荐任务；
- 等待事项。

当前“日报”仍是 Today 工作视图，不是 AI 自动生成的正式日报。

### 3. 明确任务回写

只有显式命令才能修改任务：

```text
完成 xxx
等待 xxx | 原因
```

机器人不会根据模糊自由聊天自动把任务设为完成或等待。

### 4. 主动提醒

每日提醒、任务指派、评论 @、到期/逾期等继续走既有通知 outbox，保持消息幂等、失败重试和错误脱敏。

## 已预留但尚未正式启用

### AI 自由对话

后续增加统一 `AIProvider / LLM Router`，不把飞书逻辑写死到某个模型。

计划支持：

- Qwen；
- DeepSeek；
- OpenAI；
- 其他 OpenAI-compatible Provider。

### 自动日报

目标流程：

```text
当天 work_records
+ Today 任务变化
+ WorkEvent / WorkResult
→ AI 生成日报草稿
→ 员工确认 / 修改
→ 保存正式日报
```

### 自动周报

目标流程：

```text
本周日报
+ 原始工作记录
+ 任务完成 / 阻塞
+ 项目变化
→ 聚合成周报
→ 员工确认
```

### AI 工作复盘

复盘至少分析：

- 结果；
- 计划偏差；
- 效率；
- 重复阻塞；
- 优先级；
- 下周行动建议。

## 数据与隐私边界

员工原始工作记录默认是个人数据，不因为“进入机器人”就自动升级为公司共享知识。

后续知识沉淀应走：

```text
个人记录
→ AI 提炼候选
→ 用户 / 负责人确认
→ 岗位知识 / 项目知识 / 公司知识
```

不要把所有员工聊天直接同步到 IMA 或共享知识库。

## 验收边界

代码侧可以完成：

- 消息解析；
- 成员身份过滤；
- 工作记录入库；
- 重复事件去重；
- Today 与任务回写；
- outbox 重试；
- 未配置态；
- 单元测试与构建。

但没有真实 `FEISHU_APP_ID`、`FEISHU_APP_SECRET`、Supabase 配置和已执行 Migration 时，不能标记为线上可用。

最终必须在真实飞书应用中完成：

1. 长连接成功；
2. 私聊消息收到；
3. 自由输入写入 `work_records`；
4. Today 正确隔离成员；
5. 机器人正常回复；
6. 重复事件不重复写入；
7. 主动提醒正常发送。
