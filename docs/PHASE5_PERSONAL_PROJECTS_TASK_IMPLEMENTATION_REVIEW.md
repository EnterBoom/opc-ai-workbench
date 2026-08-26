# Phase 5.5C — Personal Projects + Personal Task V5 Implementation Review

日期：2026-08-26

## 1. Verdict

**PHASE 5.5C VERDICT: `PASS`**

Personal Projects 已收口为 `PERSONAL PROJECT WORKSPACE`，PersonalTaskCard 继续作为独立、信息密度较高的 Personal Task object。实现只迁移 presentation ownership；没有采用 Team Drawer，没有改变项目生命周期、Task 能力、URL、Action、数据或权限语义。

- Branch：`codex/opc-visual-system-v5`
- Base：`8a1ae4b37bb4ae6ec2f496850f6656e0f19c8c91`
- Implementation commit：`8741844ead4dcbf3420dc5729e74b9426673c049`
- Target：`PERSONAL PROJECT WORKSPACE / INDEPENDENT PERSONAL TASK OBJECT`
- Product expansion：`NONE`
- Data / permission / business semantic change：`NONE`
- Migration：`NONE`
- Main merge / Aliyun deployment：`NOT EXECUTED`

## 2. Source Contract

`PersonalProjectsView.js` 仅增加两个 additive presentation hook：

- `.personal-projects-workspace`
- `.personal-project-object`

以下项目保持不变：

- active / closing / done / archived 四个 scope 与全部 query href；
- Project identity、timeline、suggestion、Task 顺序与 lifecycle actions；
- closeout、reopen、retrospective draft、archive update；
- native `<details>` Task interaction；
- checklist、metrics、dependency、Codex brief、candidate、comment、edit、schedule 与 run actions；
- Server Action、named field、hidden value、permission、data model 与 domain calculation。

相对 base，`PersonalTaskCard.js`、`ProjectTimeline.js`、`PersonalTodayView.js`、`app/actions.js`、`lib/opc.mjs` 与原 Personal visual fixture source diff 均为 `NONE`。没有把 Personal Task 重构成 Team Drawer，也没有改变 hidden-mounted composition。

## 3. CSS Owner

加载顺序：

```text
personal-today.css
→ personal-projects.css
→ task-overlay.css
```

`app/styles/v5/personal-projects.css`：

| Lines | Bytes | Rules | Selector entries | Declarations | Root scoped |
|---:|---:|---:|---:|---:|---:|
| 643 | 19,690 | 103 | 135 | 301 | 135/135 |

Bare selector、`!important`、`:has()`、route/href selector与新 token definition均为 `0`。全部 selector 以 `.personal-workspace-app` 限定，只消费既有 `--v5-*`。

Owner 覆盖：Projects view canvas、timeline presentation、schedule advisory、scope/project navigation、Project identity/facts/progress/actions、rich Personal Task、checklist/metrics/Codex/collaboration/actions、closing/done governance及三档 responsive。

## 4. Object Hierarchy / Interaction

最终阅读权力为：

1. Project scope and selected project
2. Project identity and lifecycle state
3. Timeline / planning context
4. Project facts and progress
5. Independent Task object
6. Closing / completed governance

Task 默认保持 scan-friendly summary，通过真实 pointer 展开原生 `<details>` 后，完整 Task 能力仍按既有 DOM 出现。Edit/AI、schedule/dependency 与 comment 继续使用现有 FormDialog；closing 继续要求显式 closeout 输入，done 继续显示 reopen 与 AI retrospective draft。AI evidence 位于真实 work state 之后，没有提升为状态 authority。

三档 fixture runtime 的 Projects 关键 structural surface 为 `4 full-outline / 4 rounded / 0 shadow`，没有新增横向 overflow。Project 是唯一主要 object boundary；timeline 与 advisory 使用 divider-led planning presentation，Task 内部功能区不再形成多层独立 Card soup。

## 5. Deterministic Fixture

新增 `tests/visual/fixtures/personal-projects/workspace.json`，由独立 deterministic server 提供：

- active / waiting Projects；
- structured rich Task 与 legacy Task；
- closing Project；
- done Project、summary 与 pending retrospective draft；
- archived Project；
- checklist、metrics、comment、dependency 与 candidate evidence。

fixture 只用于测试，不连接生产账号、Supabase 或真实数据。它与原 Personal fixture 使用不同 root；原 Today fixture hash不变，因此没有用 closing/done 数据污染 Today 的 count、attention 或 snapshot。

## 6. Legacy Retirement

`globals.css`：5,086 → 4,839 lines；89,705 → 85,195 bytes。精确减少 41 rules、49 selector entries、130 declarations与1个 `!important`。

已退役的 Personal Projects current owner包括：

- `.project-card`；
- `.project-tabs` / `.project-tab` / `.project-tasks`；
- `.project-scope-tabs` 及 responsive arm；
- `.schedule-suggestions`；
- `.completed-project-*`；
- `.closeout-form` / `.closeout-history`；
- `.task-detail` / `.task-detail-body`。

保留与退出条件：

- timeline base family：`KEEP`，Personal Today 仍是 active consumer；待其真实消费者完成同一 winner 收口后再退役。
- generic `.task-card` family：`SPLIT / KEEP SHARED BASE`，Personal Today compact task 仍在使用；Projects 的 rich Task winner 已由 root-scoped owner接管。
- 未迁移的 Management / Settings / Team owner：`UNCHANGED`。

没有向 Globals EOF 追加 override，没有重排未迁移 media blocks，也没有为了追求删除数量破坏共享消费者。

## 7. Regression Protection

Browser suite 在 390 / 1024 / 1440 三档新增完整 Personal Projects 保护：

- 四个 scope、selected project、timeline与主体可见；
- pointer 打开 rich native Task details；
- checklist、metrics、Codex、status、run action可见；
- pointer 打开/关闭 Edit/AI、schedule/dependency、comment dialogs；
- closing explicit closeout、done reopen/retrospective draft、archived update surface；
- Card Soup、pageerror、console error、ReferenceError与horizontal overflow guards。

Visual suite：

- existing Projects 390 / 1440：按批准 target 更新；
- new Projects 1024：1张；
- new expanded Task 390 / 1440：2张；
- new Edit/AI dialog 390 / 1440：2张；
- new closing 1440：1张；
- new done 390：1张；
- 新增 7 PNG，最终 `68 PNG / 6 computed`；
- 三份 computed contract 新增 `personalProjectObject` 与 `personalTaskObject` bounded guards；
- 首次 no-update diff 只命中以上批准 target 与三份 computed contract；其他 baseline diff `0`；
- target 定向更新后连续两次 full visual run diff `0`；baseline noise：`NONE`。

## 8. Verification

| Gate | Result |
|---|---|
| `npm test` | `143/143 PASS` |
| `npm run build` | `PASS` |
| `npm run test:browser` | `36/36 PASS` |
| visual run #1 | `72 passed / 30 skipped` |
| visual run #2 | `72 passed / 30 skipped` |
| PNG / computed | `68 PNG / 6 computed PASS` |
| pageerror / console / ReferenceError | `0 / 0 / 0` |
| horizontal overflow | `0` |
| 390 Team Task Drawer pointer | `PASS` |

## 9. Closure

- CSS modification：`YES — APPROVED ROOT-SCOPED PERSONAL PROJECTS/TASK OWNER + SAFE LEGACY RETIREMENT`
- Visual modification：`YES — APPROVED PERSONAL PROJECT WORKSPACE / TASK PRESENTATION`
- Behavior modification：`NONE`
- Business / data / permission / Action modification：`NONE`
- New framework / Context / dependency / token system：`NONE`
- Remaining blocker in 5.5C：`NONE`
- Phase 5.5D readiness：`YES — SEPARATE APPROVAL REQUIRED / NOT STARTED`
