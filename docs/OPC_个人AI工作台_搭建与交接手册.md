# OPC 个人 AI 工作台搭建与交接手册

> 文档版本：V1.0
> 对应仓库版本：`package.json 0.1.0`
> 核对日期：2026-08-04
> 适用对象：希望在本机快速搭建个人项目、任务、知识蒸馏与 AI 执行工作台的人

## 1. 先理解它是什么

OPC 不是普通待办软件，也不是另一套知识库。

它把四件原本分散的事情连成一个闭环：

```text
记录真实工作
  → 拆成项目和任务
  → 用 Codex 生成候选产物
  → 人工验收任务和项目结果
  → 把复盘与新判断送入知识蒸馏
  → 人工确认后进入正式知识
```

系统的核心边界：

- 项目和任务负责推进工作，不承担长期知识沉淀。
- AI 产出默认是候选稿，不自动冒充已完成结果。
- 原始输入必须保留，AI 整理结果是衍生层。
- 正式知识必须经过人工确认。
- 新用户的数据必须与现有用户隔离。
- 没有配置云服务时，本地 JSON 模式仍然可以完整运行。

## 2. 当前系统包含什么

### 五个一级模块

| 模块 | 作用 | 主要数据 |
|---|---|---|
| `01 Today` | 看今天、逾期、等待事项及本月计划 | 项目、任务、通知 |
| `02 项目` | 管理目标、阶段、任务、指标、排期和收尾 | `projects`、`tasks` |
| `03 内容运营` | 查看草稿到复盘的内容生产闭环 | `scripts/`、`predictions/`、`videos/` |
| `04 知识与 AI` | 补充、复核、蒸馏和应用知识提案 | workspace 知识或外部 Markdown 知识库 |
| `05 执行记录` | 查看 Codex 运行结果并人工采用 | `runs`、候选产物文件 |

### 已具备的主要能力

- 四步首次初始化：基础资料、真实项目、一次蒸馏、初始化预览。
- 独立 workspace 与安全 ID 校验。
- 项目状态：进行中、等待中、待收尾、已完成、已归档。
- 任务说明、负责人、优先级、日期、指标和完成项。
- 完成项自动驱动任务状态，任务全部完成后项目自动进入待收尾。
- 本月跨周日历、30 天甘特、任务依赖与排期风险提示。
- 项目复盘和 AI 复盘草稿。
- 本地知识复核、待蒸馏素材、整理提案和原子写回。
- Codex 候选产物、人工采用和失败记录。
- 工作台搜索、通知、评论和工作台切换。

### 已有框架但不能当成已上线能力

| 能力 | 当前边界 |
|---|---|
| Supabase 登录与团队协作 | 有 schema、登录入口和迁移脚本；未配置时不启用 |
| 飞书机器人 | 有 SDK、消息解析和任务回写逻辑；常驻长连接启动与真实凭据验收仍需完成 |
| 本地 Codex Runner | 只有领取任务框架，没有真实云端队列时不可用 |
| NAS 自动化 | 是独立实验管线，不是启动 OPC 的必需条件 |

## 3. 推荐部署方式

对大多数人，推荐先使用：

```text
Next.js + 本地 JSON + 独立 workspace
```

先不要配置 Supabase、NAS、飞书或外部知识库。等项目和任务真的开始使用，再逐项接入。

### 为什么不直接复制原工作台数据

以下内容属于原使用者，不应该进入交付包：

- `data/opc/`
- `data/workspaces/*`
- `.env.local`
- `.auth*`、Cookies、浏览器状态
- 私人知识库 Markdown
- 本机绝对路径
- Codex 历史状态数据库
- 私密项目、任务、评论和执行产物

正确做法是复制代码，重新通过 `/start` 生成自己的 workspace。

## 4. 运行环境

### 必需

- macOS、Linux 或 Windows
- Node.js 20 或更高版本
- npm
- 现代桌面浏览器

### 可选

- Codex CLI：用于 AI 任务拆解、候选产物和知识整理。
- Python 3：只有连接外部 Markdown 知识库并运行状态刷新脚本时需要。
- DeepSeek API Key：只用于首次问诊的知识抽取；没有 Key 时会回退到本地规则。
- Supabase：只有需要真实账号和团队协作时再配。
- 飞书企业自建应用：只有需要机器人推送和回写时再配。

## 5. 15 分钟快速启动

### 第一步：取得一份干净代码

交付代码时至少包含：

```text
app/
components/
lib/
scripts/
tests/
docs/
package.json
package-lock.json
next.config.mjs
jsconfig.json
```

不要包含上一节列出的私人数据和凭据。

### 第二步：安装依赖

```bash
cd "OPC knowledge"
npm install
```

### 第三步：启动

默认端口：

```bash
npm run dev
```

固定使用当前项目常用的 `3002` 端口：

```bash
npm run dev -- -p 3002
```

浏览器打开：

```text
http://localhost:3002/start
```

不要从根路径复制默认用户数据；新用户应从 `/start` 开始。

### 第四步：完成首次设置

1. 填写姓名、身份、行业和当前目标。
2. 录入一个正在发生的真实项目。
3. 回答一次知识问题或上传一份文字素材。
4. 检查 AI 生成的三个任务提案。
5. 确认后进入该 workspace 的 Today。

最终 URL 形态：

```text
http://localhost:3002/?workspace=<workspace-id>&view=today
```

### 第五步：验证最小闭环

- 新建一个项目。
- 新建一条带指标和完成项的任务。
- 勾选部分完成项，确认任务进入进行中。
- 勾选全部完成项，确认任务进入已完成。
- 项目全部任务完成后，确认项目进入待收尾。
- 填写项目复盘，确认项目进入已完成历史。
- 生成一条复盘知识草稿，确认它没有直接修改正式知识。

## 6. 数据存在哪里

### 独立新用户

```text
data/workspaces/<workspace-id>/
├── workspace.json   # 基础资料、知识初稿、首次设置状态
├── opc.json         # 项目、任务、执行记录、评论、通知
├── sources/         # 用户上传的素材
└── exports/         # 导出文件
```

独立 workspace 默认不读取原使用者的知识库和项目。

### 默认本地工作台

```text
data/opc/workspace.json
```

它连接的是开发者自己的主工作台。公开交付时不要复制这个文件。

### JSON 写入原则

- workspace ID 只允许小写字母、数字和短横线。
- JSON 通过临时文件加重命名方式写入，避免半份文件。
- 不要手动同时编辑正在被网站写入的 JSON。
- 备份时复制整个 workspace 目录即可。

## 7. 核心数据模型

### Project

关键字段：

```text
id
name
goal
workflow
status
ownerId
currentStage
nextAction
startDate
deadline
closeoutSummary
closeoutSnapshot
completedAt
```

状态流转：

```text
active / waiting
  → 所有任务完成
  → closing
  → 填写复盘
  → done
  → archived（可选）
```

### Task

关键字段：

```text
id
projectId
title
summary
kind
status
priority
startDate
endDate
assigneeId
metrics[]
checklist[]
blocker
knowledgeRefs[]
artifactPaths[]
```

指标格式：

```json
{
  "name": "预约到店数量",
  "operator": "gte",
  "targetValue": 14,
  "actualValue": null,
  "unit": "人"
}
```

完成项格式：

```json
{
  "title": "完成第一版方案",
  "done": false,
  "completedAt": ""
}
```

### AI 执行记录

AI 运行结果先进入 `runs`：

```text
running → proposed → accepted
                  ↘ failed
```

`proposed` 只代表候选产物已经生成，不代表任务已完成。

## 8. 知识系统的两种模式

### 模式 A：workspace 私有知识

适合新用户和快速部署。

- 知识保存在 `workspace.json.knowledgeItems`。
- 草稿支持确认、修改后确认和拒绝。
- 只有 `confirmed` 内容可以进入 AI 任务上下文。
- 不依赖外部知识库目录。

### 模式 B：连接正式 Markdown 知识库

适合已经拥有长期个人知识库的人。

通过环境变量设置：

```bash
OPC_KNOWLEDGE_ROOT=/absolute/path/to/your-knowledge-base
```

当前 OPC 的正式模块约定为：

```text
01_个人主档库
02_履历案例库
03_产品体系库
04_文案风格库
05_工作流SOP库
06_Agent协作库
07_项目资料库
08_决策日志库
10_原始素材收件箱/
  ├── 待整理
  ├── 已整理
  └── 暂不处理
12_系统记录/
  ├── CHANGELOG.md
  └── QUESTIONS_待追问问题.md
scripts/kb_status.py
```

注意：仓库内的公开 `personal-distillation` Skill 使用另一套英文目录结构。它可以独立使用，但不能不做映射就直接替代上述 OPC 知识库目录。

### 正式知识写入流程

```text
待提交
  → 用户送入待蒸馏
  → 生成整理提案
  → 用户应用 / 保留 / 暂不处理
  → 原子写入 01–08
  → 移动原始素材
  → 更新 CHANGELOG
  → 运行 kb_status.py
```

任一步失败都不应该留下半份正式知识。

## 9. Codex 如何参与工作

Codex 目前用于：

- 从语音转文字式任务说明提取指标和完成项。
- 为首次项目生成恰好三条任务建议。
- 基于任务、项目和少量相关知识生成候选产物。
- 整理项目复盘草稿。
- 生成知识蒸馏提案。
- 按明确修改意见修订知识文档。

配置示例：

```bash
OPC_CODEX_BIN=/absolute/path/to/codex
OPC_TASK_STRUCTURE_TIMEOUT_MS=120000
OPC_ONBOARDING_CODEX_TIMEOUT_MS=15000
OPC_CODEX_TIMEOUT_MS=600000
OPC_PROJECT_RETRO_TIMEOUT_MS=180000
OPC_KNOWLEDGE_REVISION_TIMEOUT_MS=120000
OPC_DISTILLATION_TIMEOUT_MS=300000
```

安全边界：

- 每次只读取任务需要的少量文件。
- 私人知识路径不应上传到公共后端。
- AI 输出不直接勾选任务完成项。
- AI 输出不直接升级为已确认知识。
- Codex 失败时保留原任务、原知识和错误记录。

## 10. 环境变量参考

新建 `.env.local`，不要提交到 Git。

### 本地运行

```bash
OPC_PROJECT_ROOT=/absolute/path/to/opc-project
OPC_DATA_DIR=/absolute/path/to/local-opc-data
OPC_WORKSPACES_DIR=/absolute/path/to/workspaces
OPC_KNOWLEDGE_ROOT=/absolute/path/to/knowledge-base
OPC_CODEX_BIN=/absolute/path/to/codex
OPC_PYTHON=python3
```

只有需要的变量才填写。新用户走独立 workspace 时，不需要配置 `OPC_KNOWLEDGE_ROOT`。

### 可选知识抽取模型

```bash
DEEPSEEK_API_KEY=your-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

没有 Key 时首次问诊仍可运行，只是使用本地规则抽取。

### 可选 Supabase

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=server-only-key
OPC_MIGRATION_OWNER_ID=owner-user-uuid
```

`SUPABASE_SERVICE_ROLE_KEY` 只能放在服务端环境，不能暴露给浏览器。

### 可选飞书

```bash
FEISHU_APP_ID=cli_xxx
FEISHU_APP_SECRET=your-secret
```

飞书机器人在真实使用前还需要：

1. 创建企业自建应用并开启机器人能力。
2. 申请接收机器人消息和以应用身份发消息的权限。
3. 使用长连接订阅 `im.message.receive_v1`。
4. 发布应用版本并把机器人加入目标会话。
5. 启动本机常驻进程并完成真实消息验收。

不要把 App Secret 写进代码或文档。

## 11. 目录职责

```text
app/                    Next.js 页面、Route Handler、Server Actions
components/             可复用交互与展示组件
lib/storage.js          workspace 基础资料和首次初始化存储
lib/opc.mjs             项目、任务、Codex、知识和状态规则
lib/extraction.js       首次问诊知识抽取
lib/gapDetection.js     知识覆盖与缺口判断
lib/monthCalendar.mjs   月历跨周分段计算
lib/feishu.mjs          飞书命令解析与工作台操作
scripts/                迁移与可选运行器
supabase/migrations/    可选云端数据结构与 RLS
tests/opc.test.mjs      本地核心业务验收
data/                   本地运行数据，不进入公开交付包
```

当前 `app/page.js` 和 `lib/opc.mjs` 较大。接手者应在修改某个模块时再做局部拆分，不要为了目录好看一次性重写。

## 12. 测试与发布验收

### 自动测试

```bash
npm test
```

### 生产构建

```bash
npm run build
```

### 生产启动

```bash
npm run start -- -p 3002
```

### 每次交付至少检查

- `/start` 可以创建新 workspace。
- 刷新和重启后项目、任务与知识草稿不丢失。
- workspace ID 不能进行路径穿越。
- 新 workspace 看不到其他人的项目、任务和知识。
- 任务完成项和指标状态计算正确。
- 项目全部任务完成后自动进入待收尾。
- 已完成项目默认折叠且不进入 Today。
- Codex 失败不修改真实任务和正式知识。
- 知识写回失败不留下半份文件。
- 1005×912 和宽屏桌面无横向溢出。
- 浏览器控制台没有运行错误。

## 13. 备份、迁移与恢复

### JSON 模式备份

停止写入后，复制：

```text
data/opc/
data/workspaces/
```

如果使用外部知识库，还要单独备份知识库根目录。

### JSON 到 Supabase 预检

```bash
npm run migrate:supabase:dry-run
```

默认只预检，不上传：

- 私人知识全文
- 本地绝对路径
- Demo 数据
- 私密原始语料

不要在没有备份、账号 ID 和 RLS 验证的情况下执行真实迁移。

## 14. 常见问题

### 页面打不开

检查端口：

```bash
lsof -i tcp:3002
```

重新启动：

```bash
npm run dev -- -p 3002
```

### 知识库不可用

确认：

- `OPC_KNOWLEDGE_ROOT` 是绝对路径。
- 运行网站的进程有目录读写权限。
- `scripts/kb_status.py` 存在。
- 正式模块和收件箱目录名称符合约定。

### Codex 执行失败

确认：

- `OPC_CODEX_BIN` 指向真实可执行文件。
- 当前用户可以运行 Codex。
- 临时目录可写。
- 超时时间不是过短。

失败记录只证明没有完成，不应手动把任务改成 AI 已交付。

### 新用户看到了别人的数据

立即停止交付，检查：

- 是否错误复制了 `data/opc`。
- URL 是否缺少 `workspace=<id>`。
- 是否把外部私人知识库路径写入了环境变量。
- 交付包是否包含 `.env.local` 或认证目录。

## 15. 如果要从零重建，按这个顺序

```text
1. 定义用户主流程和隐私边界
2. 完成 JSON 数据模型与原子写入
3. 完成首次初始化和 workspace 隔离
4. 完成项目、任务、指标和完成项
5. 完成 Today、月历和项目甘特
6. 完成 Codex 候选产物与人工采用
7. 完成项目收尾和复盘
8. 完成私有知识确认
9. 再连接外部正式知识库
10. 最后考虑飞书、Supabase、NAS 和团队权限
```

不要一开始同时建设账号、NAS、向量库、MCP、知识图谱和自动机器人。先让一个真实项目完整跑完。

## 16. 给下一位开发者或 Codex 的交接说明

可以直接复制下面这段：

```text
这是一个本地优先的 OPC 个人 AI 工作台，不是普通待办软件。

请先阅读：
- docs/OPC_个人AI工作台_搭建与交接手册.md
- package.json
- app/page.js
- lib/storage.js
- lib/opc.mjs
- tests/opc.test.mjs

必须遵守：
1. 保留原始用户输入，AI 结果只能作为衍生层。
2. 新用户必须使用独立 workspace，不得读取默认用户数据。
3. Codex 产出先进入候选状态，人工采用后才写回。
4. 正式知识写入必须保留来源、证据、状态和隐私边界。
5. 不要上传私人知识全文、绝对路径、认证状态和 Demo 数据。
6. 先复用现有项目、任务、知识和执行逻辑，不建设第二套状态。
7. 每次修改后运行 npm test、npm run build，并用浏览器实际验收。

开始任何修改前，先说明：
- 当前真实数据流；
- 修改会影响哪些文件和状态；
- 失败时如何保证不丢数据；
- 本轮明确不做什么。
```

## 17. 公开交付检查表

- [ ] 删除 `data/opc/`。
- [ ] 清空 `data/workspaces/`，只保留 `.gitkeep`。
- [ ] 不包含 `.env.local` 和任何 Key。
- [ ] 不包含 `.auth*`、Cookies、浏览器 Profile。
- [ ] 不包含私人知识库文件。
- [ ] 不包含真实姓名、项目经营数据和私密评论。
- [ ] 不包含本机绝对路径。
- [ ] `npm install`、`npm test`、`npm run build` 可完成。
- [ ] `/start` 可以从空数据创建独立工作台。
- [ ] 文档明确标记哪些集成尚未启用。

完成以上检查后，才适合把代码和本手册交给其他人。
