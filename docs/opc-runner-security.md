# OPC V1 本地 Runner：运行方式与威胁边界

## 实现边界

Runner 只做一件事：领取已经授权的最小任务上下文，在本机解析不透明知识引用并调用 Codex，再把结果作为 `assistant_runs.proposed` 候选产物回传。

```text
queued → leased → completed
           └─ failed attempt → queued（未耗尽重试）
           └─ failed / lease timeout（耗尽重试）

assistant_runs: running → proposed → accepted（人工）
                         └→ failed
```

- Runner 回传不能修改 `tasks`、`task_checklist`、项目状态或 `knowledge_items`。
- `suggestedTaskStatus` 只是候选结果里的建议字段。
- 人工采用只把 Run 从 `proposed` 改为 `accepted`；任务完成项和正式知识仍走原有人工操作。
- 同一 Workspace 的任务请求用调用方提供的 `idempotencyKey` 去重；同一次执行回传用 `idempotencyKey:attempt` 去重。

## 启用步骤

1. 在目标 Supabase 项目依次应用：

   ```text
   supabase/migrations/001_opc_v1.sql
   supabase/migrations/002_team_backend.sql
   supabase/migrations/005_runner_security.sql
   ```

2. 以 Workspace 的 owner/admin 登录网页后注册 Runner。原始 token 只在这次响应中返回，数据库只保存 SHA-256：

   ```http
   POST /api/team/workspaces/<workspace-uuid>/runners
   Content-Type: application/json

   {"name":"Vanya M3 Runner"}
   ```

3. 在 Runner 所在机器创建本地知识映射文件。右侧必须是 `OPC_RUNNER_KNOWLEDGE_ROOT` 内的相对路径：

   ```json
   {
     "kbref:AbCdEfGhIjKlMnOpQrStUv": "04_文案风格库/04_抖音口播风格.md"
   }
   ```

   服务端任务只保存和下发 `kbref:AbCdEfGhIjKlMnOpQrStUv`，不会收到右侧的目录或文件名。引用 ID 至少使用 128 位随机值；它本身是一项本机读取能力，不要使用可猜名称，也不要提交映射文件。

4. 在 `.env.local` 配置本机 Runner：

   ```dotenv
   OPC_RUNNER_ENDPOINT=http://127.0.0.1:3002/api/runner
   OPC_RUNNER_TOKEN=<注册时一次性返回的64位token>
   OPC_RUNNER_KNOWLEDGE_ROOT=<本机知识库绝对目录>
   OPC_RUNNER_KNOWLEDGE_MAP=<本机映射JSON绝对路径>
   OPC_RUNNER_LEASE_SECONDS=120
   OPC_RUNNER_POLL_MS=5000
   # 可选：OPC_CODEX_BIN=/Applications/ChatGPT.app/Contents/Resources/codex
   ```

   `http://` 只用于同机回环地址；跨机器部署必须使用受信任的 `https://`，避免 bearer token 被中间人读取。

5. 启动网页与 Runner：

   ```bash
   npm run start -- -p 3002
   npm run runner
   ```

6. 已登录成员创建任务执行请求。`idempotencyKey` 必须由一次用户动作生成并在网络重试时保持不变：

   ```http
   POST /api/team/workspaces/<workspace-uuid>/runner-jobs
   Content-Type: application/json

   {
     "taskId":"<task-uuid>",
     "action":"task_artifact",
     "idempotencyKey":"request:20260805:001",
     "knowledgeRefs":["kbref:AbCdEfGhIjKlMnOpQrStUv"],
     "maxAttempts":3
   }
   ```

7. 人工审阅候选产物后采用：

   ```http
   POST /api/team/workspaces/<workspace-uuid>/assistant-runs/<run-uuid>/accept
   ```

需要撤销 Runner 时，owner/admin 调用：

```http
DELETE /api/team/workspaces/<workspace-uuid>/runners/<runner-uuid>
```

撤销立即让 token 失效，并把该 Runner 正在租用的任务释放回队列。

## 租约、重试与审计

- 领取使用数据库 `FOR UPDATE SKIP LOCKED`，两个 Runner 竞争时只有一个能拿到同一 Job。
- 每次领取生成独立 lease token；续租和回传必须同时匹配 Runner token、Job、lease token、Runner 和未过期租约。
- 租约过期后，未耗尽次数的 Job 回到队列；耗尽次数后 Job 和 Run 进入 `failed`。
- 执行失败按 1、2、4……秒退避，最长 60 秒；失败不会修改真实任务。
- `runner_job_events` 只记录生命周期、尝试次数和短错误，不记录候选正文、知识正文或本机路径。
- 重复回传同一 `completionKey` 返回第一次保存的响应，不会再建 Run 或候选产物。

## 路径与知识引用校验

- 云端只接受 `kbref:<opaque-id>`，拒绝绝对路径、`..`、普通文件名和重复引用。
- 本机映射值只能是授权知识根目录内的相对路径。
- 解析同时检查规范化路径和 `realpath`，因此目录穿越与 symlink 越界都会被拒绝。
- 单个知识文件上限 64KB；Codex 只在一次性临时目录中看到复制后的上下文，manifest 只含不透明引用。
- Codex 在临时目录的 `workspace-write` 沙箱中运行，禁用网络、当前不需要的 MCP 和 memories；子进程不会继承 Runner/Supabase/OpenAI API 密钥，完成后临时目录删除。

## 威胁边界

| 边界 | 当前保护 | 仍需信任或注意 |
|---|---|---|
| Runner token | 一次展示、服务端 SHA-256、可撤销 | token 所在本机和 `.env.local` 必须受控；泄露后立即撤销 |
| Workspace | 注册/排队需成员或管理员权限，任务和项目都再次校验 Workspace | 在线 RLS 必须在真实 Supabase 项目验证 |
| 私人知识 | 云端仅保存不透明引用，本机做根目录、realpath 和文件大小检查 | Runner 所在 OS 用户能读取已授权映射文件 |
| Codex | 只收到最小任务字段和复制后的授权知识；无任务/知识写接口，不继承业务凭据 | 候选产物可能包含从私人知识推导出的内容，人工采用前必须审阅 |
| 回传 | 只允许固定字段、授权引用、长度限制和幂等键 | Supabase/服务端管理员能看到任务上下文和候选产物 |
| 失败恢复 | 租约、续租、超时重排、最大次数和审计事件 | 机器断电后的真实并发恢复需在线压测 |

不在 V1 范围：任意仓库命令执行、云端解析本机路径、自动勾选任务、自动修改正式知识、跨 Workspace 知识搜索、按 AI 调用次数评价成员。

## 验收边界

仓库离线测试覆盖领取竞争所需的原子 SQL、租约超时、失败重试、重复排队/回传、非法 Workspace、路径穿越、symlink 越界、非法知识引用、最小上下文和禁止业务状态写入。

```bash
npm test
npm run test:runner:sql  # 需要本机 PostgreSQL；在临时数据库中执行完整迁移和状态机测试后自动删除
npm run build
```

仓库不保存 Supabase 凭据，因此以下仍标记为**在线验收未完成**：真实数据库迁移执行、两个真实 Runner 并发领取、真实租约过期恢复、在线 token 撤销、在线 RLS、真实 Codex 候选回传与人工采用闭环。
