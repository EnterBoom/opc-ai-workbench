# OPC V2-R1 工作数据底座交付说明

> 计划来源：`OPC_V2_REFACTOR_PLAN.md` 第 10 节「Codex 第一轮执行任务」
> 范围：只做数据与 Domain 层纠偏，不大改 UI；R2 Today / R3 Project 协同 / R4 Review+Management / R5 AI Coach 依赖本层稳定后再进行。

## 一、核心变化

1. 任务不再强制依附 Project：`tasks.project_id` 允许为空，新增 `work_type = project | routine | adhoc`。
2. 新增 append-only 工作过程日志 `work_events`：任务创建、状态变化、阻塞、负责人、优先级、截止日期变化自动记录。
3. 新增工作结果对象 `work_results`：员工完成任务时提交「做出了什么结果 / 问题 / 下一步」，不直接改任务状态。
4. 补最小组织关系：`workspace_members` 增加 `department_id / manager_id / position_title`，新增 `departments` 与 `project_members`。
5. 统一个人 / 团队的任务规范化：新建 `lib/domain/work-items.mjs`，两套模式共用同一 Domain 模型。
6. 团队任务补齐 blocker / priority / 结果提交；Today 增加「快速记录日常事项」入口。
7. AI 仍不直接修改真实工作状态；结果提交、事件记录只做记录，任务状态由人工或既有规则决定。

## 二、数据模型说明

### tasks（向后兼容扩展）

```text
project_id      uuid null            # 允许为空：日常事项不依赖项目
work_type       text 默认 'project'  # project / routine / adhoc
planned_date    date null
completed_at    timestamptz null
result_status   text 默认 'pending'  # pending / submitted / accepted / rejected
```

原有字段（status / priority / blocker / start_date / end_date / assignee_id / metrics / checklist）全部保留。

### work_events（append-only）

```text
id            uuid pk
workspace_id  uuid
user_id       uuid
work_item_id  uuid -> tasks
project_id    uuid
event_type    text      # task_created / status_changed / blocker_added / blocker_cleared / assignee_changed / priority_changed / due_date_changed / result_submitted / task_completed
from_state    text
to_state      text
payload       jsonb
created_at    timestamptz
```

只开放 SELECT + INSERT 策略，不开放 UPDATE / DELETE 策略；Supabase 触发器在任务表变化时自动追加。

### work_results

```text
id             uuid pk
work_item_id   uuid -> tasks
user_id        uuid
summary        text
result_status  text 默认 'submitted'
metric_snapshot jsonb
artifact_refs  jsonb
issues         text
next_action    text
submitted_at / reviewed_by / reviewed_at / created_at
```

### departments / project_members / workspace_members 组织字段

```text
departments: id / workspace_id / name / leader_id / parent_id / created_at
project_members: project_id / user_id / project_role / created_at（PK project_id+user_id）
workspace_members 新增: department_id / manager_id / position_title
```

系统角色 owner / admin / member 保留，与组织关系分开。

## 三、修改文件清单

| 文件 | 变更 |
|---|---|
| `supabase/migrations/006_v2_work_data.sql` | 新增：tasks 放宽、work_events、work_results、departments、project_members、组织字段、RLS、事件触发器 |
| `lib/opc.mjs` | 本地模型：非项目任务、work_type、事件日志、结果提交、部门/项目成员；taskProgress 委托 Domain |
| `lib/domain/work-items.mjs` | 新增：共享 work item 规范化与进度计算 |
| `lib/team-collaboration.mjs` | 团队快照映射 work_type / work_results / work_events |
| `lib/backend/supabase.mjs` | 写表白名单与快照读取扩展新表；tasks.project_id 可空校验 |
| `app/actions.js` | 团队任务 workType / priority / blocker；提交工作结果 action |
| `components/TeamWorkspace.js` | TaskRow 补齐优先级、阻塞、结果提交；Today 快速记录日常事项 |
| `tests/v2-work-data.test.mjs` | 新增：迁移、非项目任务、事件追加、结果提交、快照映射、Domain |

## 四、Domain API（R2 可直接依赖）

```text
lib/domain/work-items.mjs
  WORK_TYPES / TASK_STATUSES / RESULT_STATUSES
  normalizeWorkType(value)
  normalizeResultStatus(value)
  normalizeWorkItem(task)   # 统一字段：id/workspaceId/projectId/title/summary/workType/status/priority/blocker/assigneeId/startDate/endDate/dueAt/plannedDate/completedAt/resultStatus/metrics/checklist
  taskProgress(task)        # checklistDone/Total/Complete、metricsMet/Total、metricsComplete、resultStatus、structured
```

本地与团队快照规范化均输出同一组字段，页面无需区分 JSON / Supabase。

## 五、测试结果

- `npm test`：36/36 通过（含新增 6 项：迁移 DDL、非项目任务、事件 append-only、结果提交、团队快照映射、Domain 进度）。
- `npm run test:runner:sql`：通过（Runner 生命周期未退化）。
- `npm run build`：生产构建通过。
- 迁移 dry-run：通过；不上传私人知识 / Run / 评论 / 通知 / 绝对路径 / Demo。

## 六、未完成项（留给后续轮次）

- R2 员工 Today 重做：AI 建议、Top 3、等待/卡点、今日已完成等新 Today 版面。
- R3 Project 协同升级：Milestones、Risks、Decisions、项目健康度。
- R4 Review + Management：日/周复盘、管理决策板。
- R5 AI Coach：daily_priority / risk_warning / weekly_review 等 AIInsight。
- 组织关系 UI：部门/上级/项目成员目前有数据层，尚未做管理界面。
- work_events / work_results 的浏览页面尚未独立成一级入口（先由团队任务卡展示最新结果）。

## 七、R2 Today 页面接口契约（可直接依赖）

```text
state.workEvents  # [{ id, workItemId, eventType, fromState, toState, createdAt }]
state.workResults # [{ id, workItemId, userId, summary, resultStatus, issues, nextAction, submittedAt }]
state.tasks[]     # 统一含 workType / plannedDate / completedAt / resultStatus / blocker / priority
state.projects[]  # 保留 ownerId / currentStage / nextAction / deadline

员工 Today 建议数据来源：
  - 今日 Top 3：tasks 中 assignee=本人、status != done、按 priority + endDate 排序取 3
  - 等待/卡点：status = waiting 且 blocker 非空
  - 临期/逾期：endDate 在 7 天内或已过、status != done
  - 今日已完成：workResults 中 submittedAt 为今天的记录
  - 快速记录：createTask({ workType: 'adhoc' }) 或 submitWorkResult
```

## 八、验证方法

```bash
npm test
npm run test:runner:sql
npm run build
npm run migrate:supabase:dry-run
```

Supabase 线上库需在 SQL Editor 中执行 `supabase/migrations/006_v2_work_data.sql` 后，新字段与表才生效。

## 九、V2 全轮次执行记录（R1–R5）

按 `OPC_V2_REFACTOR_PLAN.md` 分轮次完成，已全部提交至本地 `main`（codex/2）：

| 轮次 | 内容 | 提交 |
|---|---|---|
| R1 工作数据底座 | 非项目任务、work_type、work_events、work_results、组织字段、Domain 统一、团队任务补齐 | `f702daf` |
| R2 员工 Today | AI 建议、Top 3、等待卡点、临期逾期、快速记录、今日结果，移出成员面板与全团队甘特 | `ae6e0c2` |
| R3 Project 协同 | 项目成员、里程碑、风险、决策、项目健康度 | `23a3129` |
| R4 Review + Management | 日/周复盘草稿、管理决策板（需介入、项目健康度） | `d6b65c5` |
| R5 AI Coach | 员工洞察（逾期/临期/阻塞/切换/回退）与管理洞察（失速/反复阻塞/负载/长期等待） | `6181856` |

线上 Supabase 已应用 `006_v2_work_data.sql` 与 `007_v2_project_collaboration.sql`，新表验证存在：work_events、work_results、departments、project_members、project_milestones、project_risks、project_decisions。

最终回归：`npm test` 43/43、`npm run test:runner:sql`、`npm run build`、迁移 dry-run 全部通过。AI 洞察仍遵循「观察 → 解释 → 建议」，不直接修改任务、绩效、项目结论或正式知识。
