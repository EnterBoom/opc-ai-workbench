# Phase 4.5A — HomePage Orchestration Ownership & Closure Audit

审计日期：2026-08-25

分支：`codex/opc-role-work-loop-ui`

基线 / 当前源码 HEAD：`1e4058ff0a093961a468b4741b05a8d56fbe6729`

范围：只读审计 `app/page.js` 的剩余 ownership，并核对直接消费者、时间线语义、通知、路由、测试与 Phase 4 closure 风险。本轮没有修改产品源码、测试、CSS、fixture、snapshot、Server Action、数据库或 Migration。

## 结论

**PHASE 4.5A VERDICT: `BOUNDED CLEANUP RECOMMENDED`**

**RECOMMENDED PHASE 4.5B:** 将 `dateKey`、`dateFromKey`、`buildProjectTimeline` 作为一个封闭 cluster 机械移动到 `lib/projectTimeline.mjs`，给 builder 增加可注入但默认仍为当前时间的 reference date，并新增一组固定日期的纯函数单测；调用方保持 `length=30`，同时删除无效的 `currentView === "today" ? 30 : 30` 条件表达式。除此之外不动 routing、derived state、href、props 或 dispatch。

**PHASE 4 CLOSURE BLOCKERS:** `1` 个 bounded architecture item：上述 timeline cluster 当前仍嵌在 route shell、依赖真实时钟且没有直接单测。产品发布 blocker：`0`。若产品决定不执行 4.5B，也可以显式延期并进入正式 closure audit，但必须保留“timeline 语义无直接 regression protection”的已知风险。

`app/page.js` 当前 540 行 / 26,364 bytes；`HomePage` 本体为 148–540，共 393 行。它已经不再包含 Today、Projects、Content、Knowledge、Runs 或 Review 的业务 JSX 实现，不能继续标记为 God Component。当前主要职责是入口鉴权、team/personal 分流、个人数据派生、href/props 组装与 View dispatch。

仍不建议建立 Context、router registry、view-model framework、generic helper hub 或 state manager。当前 props 是显式且可追踪的；为减少 540 行而引入间接层会降低可读性。

## 1. HomePage Ownership Map

| 行范围 | 当前职责 | 直接消费者 / 下游 | Ownership 判断 | 耦合 / 风险 | 动作 |
|---|---|---|---|---|---|
| 1–20 | Server Action、Views、backend/domain helper imports | `HomePage` 与 timeline builder | route composition root 应拥有依赖入口 | LOW；当前所有 `app/page.js` imports 均有运行引用 | KEEP |
| 22 | `dynamic = force-dynamic` | Next route runtime | 页面读取 cookies、本机/后端状态，必须动态 | LOW | KEEP |
| 24 | `OPC_VIEWS` personal whitelist | `currentView` validation | route shell ownership 正确 | LOW；team whitelist 仍是 inline array | KEEP |
| 25–60 | `NOTICE_MESSAGES` | personal action feedback | 页面 presentation mapping 所有权合理 | MEDIUM；与 `app/actions.js` redirect string 隐式耦合 | KEEP；补 contract test 可后续按需做 |
| 62–66 | `opcHref` | 所有 personal href family、search、notification | 单一 route shell builder，避免 View 复制 query 语义 | MEDIUM；多 View 依赖但无反向 import | KEEP |
| 68–146 | `dateKey` / `dateFromKey` / `buildProjectTimeline` | Today + Projects 的 planning props | 业务派生算法，不是 route concern | MEDIUM-HIGH；68 行、真实时钟、无直接单测 | MOVE as one bounded cluster in 4.5B |
| 148–155 | params、legacy team reports/ai redirect、view validation | team/personal dispatch | composition root 正确职责 | MEDIUM；team/personal whitelist 分开且 team 优先 | KEEP |
| 156–169 | backend-enabled personal入口认证与 cloud personal Workspace redirect | Supabase Auth / settings | 顶层入口 ownership 正确 | HIGH impact，但已有后端/浏览器保护 | KEEP |
| 170–195 | team id validation、snapshot loading、TeamWorkspace early return | TeamWorkspace | 清晰的 team boundary；personal derivation完全不会执行 | HIGH impact / LOW structural debt | KEEP |
| 196–213 | legacy local `workspace` validation、bundle与 dashboard loading | 全部 personal Views | personal composition root 正确职责 | MEDIUM；JSON local 与 cloud personal 仍是历史双轨 | KEEP |
| 214–220 | project status buckets、dependency analysis、timeline、suggestions | Today + Projects | status buckets/analysis 是跨 View derived state | MEDIUM；timeline 是唯一应移出的算法块 | KEEP buckets；MOVE timeline cluster |
| 221–261 | hero/review/knowledge mode/batch/intake/coverage 派生 | TopNav、Today、Knowledge | 多数是明确的 presentation-ready state | MEDIUM；Knowledge 分支 contract 密集，但已成组传入 | KEEP |
| 262–295 | focus task、Project scope/selection、Content→Task defaults | Projects / NewTaskDialog | URL 与跨 View deep-link 解析应留 composition root | HIGH contract density；不能下沉到 View 后重复解析 URL | KEEP |
| 296–340 | Today focus、clock label、month calendar、cross-view tools/search/notifications | Today + all WorkspaceTools | orchestration ownership 正确 | MEDIUM；真实时钟影响 visual portability | KEEP |
| 341–348 | `workspaceToolsProps` assembly | Today/Projects/Content/Knowledge/Runs | 稳定 cross-view assembly | LOW；显式对象优于 Context | KEEP |
| 349–418 | greeting与 `todayHrefs` / `projectHrefs` / `knowledgeHrefs` / Content/Runs hrefs | 各 View | URL/query/hash 应由 route shell统一构造 | MEDIUM-HIGH contract density；但边界清楚 | KEEP |
| 420–540 | shell、TopNav、notice、scope banner、View props与 dispatch | 浏览器 DOM | composition root 正确职责 | MEDIUM；六个 View继续同时 render并用 `hidden` 控制，Review例外为条件渲染 | KEEP；不要在 closure 前改变 DOM 形态 |

### 当前 shell 是否仍是业务 dependency hub

不是。View 自己直接 import Server Actions 与 leaf components；没有 View 反向 import `app/page.js`，对 `app/` + `components/` 共 66 个 JS/MJS 文件的静态 import graph 检查为 circular dependency `0`。HomePage 仍是数据与 URL composition root，但不再提供业务组件或 action wrapper。

## 2. Pure Helper Audit

### `dateKey`

- 运行消费者：仅 `buildProjectTimeline` 的 day key、Today marker、overdue comparison。
- 不等同于 dead code。
- 使用本机时区 getter；输出 `YYYY-MM-DD`。

### `dateFromKey`

- 运行消费者：仅 `buildProjectTimeline.offset()`。
- 不等同于 dead code。
- 使用本机时区中午解析，目的是减少跨 DST/午夜的日期偏移。

### `buildProjectTimeline`

- 唯一直接调用者：`HomePage`。
- 最终业务消费者：`PersonalTodayView` 经 `DashboardPlanningBoard`，以及 `PersonalProjectsView` 经 `ProjectTimeline`。
- 输入：active/waiting projects、全部 tasks、dependency analysis、window length。
- 输出：从今天前 3 天开始的 sliding day list、project rows、project/task bars、progress、dependency conflicts、today/due/overdue nodes。
- 当前直接单测：`0`。现有 `tests/opc.test.mjs` 只测试 `buildMonthCalendar`，不是该算法。
- Module candidacy：`YES`，因为它是完整的 project-planning domain derivation，并被两个 View消费；理由不是“函数名重复”。

结论：三个 helper 必须作为一个 cluster 移动或全部保留。只把 `dateKey` 合并进 `monthCalendar.mjs` 会混淆不同的输入/输出和 timezone contract。

## 3. Timeline Algorithm Comparison

| 实现 | 输入 | 输出 | 日期语义 | 业务语义 | 是否可互换 |
|---|---|---|---|---|---|
| `app/page.js buildProjectTimeline` | projects、tasks、dependencies、length | sliding days + project rows + taskBars + conflict/nodes | server local date，中午归一；窗口固定从 today-3 开始；默认 30 天 | 甘特/项目执行状态、进度、依赖冲突、今日到期/逾期节点 | NO |
| `lib/monthCalendar.mjs buildMonthCalendar` | normalized events、referenceDate、maxLanes | 月份 weeks、7日格、跨周 segment、lane/hidden count | 输入 key 严格校验，内部 UTC 中午；完整自然月网格 | 月历排期与跨周占位 | NO |
| `components/ProjectTimeline.js` | 已计算好的 timeline | Client JSX、popover、task/project links | 不计算日期 | 纯 presentation / interaction | NO |
| Team planning surface | Team Projects 当前没有 active builder/render call | 无 | 无 | `DashboardPlanningBoard` 有 import，但没有运行使用；`buildMonthCalendar` import同样未使用 | NO active equivalent |

同名的 `dateKey/dateFromKey` 只是实现相似。`monthCalendar` 会丢弃非法日期、校正反向区间并分配周内 lanes；timeline 会计算项目进度、task bars、dependency conflict和 node status。二者合并会制造条件分支，不是合理复用。

## 4. Historical No-op Expression

当前：

```js
buildProjectTimeline(..., currentView === "today" ? 30 : 30)
```

证据：`git blame` 指向仓库初始提交 `db815d3faf79b977f7a89419ff9c1d0381e2c412`；`git log -S` 只找到该初始引入，之后没有存在过 30/其他长度的分支。产品文档和 UI 文案始终描述“30 天甘特”。

分类：**Confirmed redundant historical expression**，不是尚未完成的 feature switch，也不是兼容逻辑。当前行为始终等价于 `30`。本轮不删除；推荐只随 4.5B timeline cluster一起删除，不单独立项。

## 5. Import Audit

`app/page.js` 的每项 import 均至少有一个运行引用：

- Actions：`markOpcNotificationsReadAction` → `workspaceToolsProps`。
- Next runtime：`notFound`、`redirect`、`cookies` → route/auth gates。
- Views：六个 Personal View、`TeamWorkspace` / unavailable、`TopNav` → dispatch。
- Personal domain：`analyzeTaskDependencies`、`getOpcDashboard`、`taskProgress`、`buildMonthCalendar`。
- Team/backend：backend status/auth/workspaces/snapshot + team normalization/id validation。
- Local workspace：coverage、bundle、安全 workspace id。

结论：HomePage stale import `0`；View→page reverse import `0`；circular dependency `0`。

## 6. NOTICE_MESSAGES Audit

当前 34 个 key 均能在 `app/actions.js` 的 personal redirect路径中找到生产者；包括 template branch生成的 `run-ready/run-failed`、`intake-promoted/intake-failed`、`intakes-promoted/intakes-partial` 和五个 distillation状态。Confirmed stale notice key：`0`。

Ownership：文案属于 route shell presentation，继续留 `app/page.js` 合理。风险在于 producer与consumer靠字符串约定，没有测试验证“redirect notice key ⊆ display key”。该缺口是 **known Medium test debt**，不是 Phase 4 release blocker，也不值得为 34 个常量创建 registry/framework。

## 7. Team / Personal Route Switch

实际优先级：

1. `team` query存在时，先处理 legacy `reports/ai → review` redirect；team whitelist接受 today/projects/tools/review/content/knowledge/runs，未知值回退 today。
2. backend已启用但没有 `team` 时，要求 access token，认证后把入口重定向到账号的 personal cloud Workspace；没有 Workspace则去 settings。
3. `team` 存在时验证 UUID、读取受 workspace约束的 snapshot，成功后 early return `TeamWorkspace`；personal dashboard不会加载。
4. backend未启用且没有 `team` 时，进入 JSON personal/legacy `workspace` 路径；不安全 workspace id直接 404。

判断：分流处于正确的 composition root，并且 team early return提供了清晰隔离。历史双轨仍是产品/数据架构 debt，但不应在 Phase 4 UI closure中改写。

## 8. Personal Derived State Classification

### Cross-view / shell-owned

- `currentView`, `workspaceId`, focus ids, notice。
- `state/today/knowledge/content`, `workspaceBundle`, `coverage`。
- `activeProjects`：Today + Projects + Knowledge。
- `knowledgeReviewCount/reviewKind`：TopNav + Today + Knowledge。
- `workspaceToolsProps/searchItems/workspaceToolNotifications`：五个可操作 View。
- `timeline`：Today + Projects；应移动算法，结果仍由 shell组装。

### Today-specific

- completed/open task counts、proposed run count。
- focus tasks/total、first proposed run、recent runs。
- `todayLabel`, `monthCalendar`, `greetingName`, `todayHrefs`。

这些 state 依赖 dashboard + workspace + cross-view href，留 HomePage比让 Today读取 URL/clock/backend更稳定。

### Projects-specific

- closing/done/archived buckets。
- dependency analysis/schedule suggestions。
- focus→requested project、inferred/explicit scope、scoped/selected/visible/default project。
- Content→new task kind/title/summary。
- `projectHrefs`。

它们是 URL与多 domain input的组合结果，应留 composition root。`buildProjectTimeline` 是唯一明显的可移动纯算法。

### Knowledge-specific

- pending intake/review item counts。
- document group、review kind、knowledge mode validation。
- active batch、locked sources、available pending intakes。
- `knowledgeHrefs`。

这些是 bounded Knowledge navigation/selection state；当前通过 `navigation/counts/intakes/distillation/review/projects` 分组传递，没有 everything prop。

### Content / Runs-specific

- `selectedContent` 与 task defaults同时服务 Projects NewTask。
- Content item task href maps、Runs new-task href。

规模小，继续留 shell。

## 9. Cross-view vs View-specific Leftovers

HomePage没有残留业务 UI component或 View-local formatter。`dateKey/dateFromKey/buildProjectTimeline` 是 cross-view planning cluster，不是 extraction遗留 dead code。`NOTICE_MESSAGES`、`opcHref`、WorkspaceTools assembly与各 href maps 都需要访问 route/global state，不应下沉。

当前 personal dispatch沿用历史 DOM contract：Today/Projects/Content/Knowledge/Runs均 render但通过 `hidden`切换，Review只在 active时 render。它会让非当前 View的 props和 Server Component JSX也在请求中计算，但当前 fixture/页面规模没有证明这是性能 bug。改成统一 conditional dispatch会改变 DOM存在性、deep-link dialog与测试 contract；结论为 **KEEP / feature-touch only**，不是 closure 前任务。

## 10. Href Model and Props Assembly

| Family | Owner | Consumer | 结论 |
|---|---|---|---|
| `opcHref` | HomePage module | all href maps/search/notifications | 单一 query builder，KEEP |
| `todayHrefs` | HomePage | Today | task/project/run maps避免 View内重复路由，KEEP |
| `projectHrefs` | HomePage | Projects | scope/project/new task/retro/run contracts集中，KEEP |
| `knowledgeHrefs` | HomePage | Knowledge | local/workspace/review/doc path语义集中，KEEP |
| Content/Runs hrefs | HomePage | Content/Runs | 小而明确，KEEP |
| WorkspaceTools props | HomePage | five Views | search/notification是 shell orchestration，KEEP |

Props没有 route builder function、Context、full dashboard或万能 view model。Projects与Knowledge的 grouped props数量较多，但每组都有明确 domain语义；为减少 prop行数改成 `state`/`everything` 会增加隐式耦合。

## 11. Dead / Stale Code Findings

本轮只报告，不删除。

### Confirmed unused

- `components/TeamWorkspace.js`: `ScopeBanner.canManageWorkflows` 声明后无读取。
- `components/team-workspace/ProjectsView.js`: `DashboardPlanningBoard` import无运行引用。
- `components/team-workspace/ProjectsView.js`: `buildMonthCalendar` import无运行引用。
- `components/team-workspace/TodayView.js`: `projectTasks` 与 `adhocTasks` 声明后无读取。
- `components/GapCard.js`, `components/LevelBadge.js`, `components/ModuleCard.js`: repo内仅定义，无 import/consumer。

### Confirmed redundant, not deleted

- `currentView === "today" ? 30 : 30`。

### Not dead

- `dateKey`, `dateFromKey`, `buildProjectTimeline` 均在 active render data path。
- HomePage import全部有消费者。
- `NOTICE_MESSAGES` 34 keys全部有 action redirect producer。

### Likely unused / needs runtime confirmation

- HomePage范围内新增 candidate：`0`。
- 本轮没有扩大到 CSS class或其他历史 compatibility code；Phase 3.5A 的 CSS dead/dormant分类保持原记录。

## 12. Date-sensitive Visual Debt

直接影响稳定截图的 production clock sources包括：

- Personal：timeline builder、Today中文日期、month calendar、`getOpcDashboard/buildToday` overdue/notification、Personal Review daily/weekly。
- Team：Today workspace date与可见日期文案。
- Management：`buildManagementDashboard` 默认 today。

因此受影响不只 Personal Today/Projects/Review；日期变化还可能通过 dashboard notifications与状态 buckets影响所有 Personal页面的 WorkspaceTools和数据。Phase 4.3B 已实证自然日变化产生 12 个截图 diff。

当前 visual harness没有仓库内 clock开关。本轮按既有只读流程用未提交的 process-level `2026-08-24T04:00:00Z` clock，并复用 canonical deterministic fixture；最终 38 PNG diff `0`、6 computed contracts PASS。临时时钟、env link和fixture-path配置均未提交。

决策：**DEFER WITH EXPLICIT RISK**。这属于 test portability debt，不是产品架构 closure blocker。若后续需要 CI、跨日期或跨机器稳定 visual gate，应单独做 test-only deterministic clock；不要把 clock abstraction注入产品组件。它不应与 timeline 4.5B混成一个任务。

## 13. Single Intake Promote Latent Mismatch

UI在 `pendingIntakeItems.map` 中始终展示单条 `promoteOpcIntakeAction`，未加 `!workspaceId`；backend `promoteIntakeDraft` 对非空 workspaceId显式 throw。批量入口已经限定 `!workspaceId`。

当前 normal workspace Knowledge index产生 `kind=workspace` review items而非 local pending intake；deterministic fixture也没有 workspace pending draft。因此静态审计没有证明常规用户路径必然触发该按钮/backend冲突。

结论：**KNOWN PRODUCT DEBT / NOT PHASE 4 CLOSURE BLOCKER**。它缺少 runtime fixture，不能在架构 closure里猜测应该隐藏按钮、改变 action或改变 workspace知识语义。若出现真实 workspace pending intake，需单独做产品 contract审计与行为修复。

## 14. Regression Protection Reassessment

### 当前有效保护

- Unit：117/117，覆盖 OPC data/knowledge/runner、month calendar、personal review、team collaboration、权限、RLS与 source contracts。
- Browser：15/15，覆盖 390/1024/1440 的 Login、Team Today、Task Drawer→Result Dialog真实 pointer click、TopNav Projects/Review/Tools/Today、Member/Settings、Owner/Member role surfaces，以及每个 case的 pageerror/console error/ReferenceError/horizontal overflow。
- Visual：38 PNG + 6 computed-style contracts；Personal Today/Projects/Content/Knowledge/Runs/Review、Team主页面、Management与关键 settings surfaces，最终 diff `0`。
- Phase 4 runtime assertions：Personal Today NewTask dialog；Projects create task/project dialogs、waiting project与 proposed-run href；Knowledge heading/overview/action grid/inventory与四个 exact href；Review实体页面。

### 仍未保护

| Gap | 分类 | 说明 |
|---|---|---|
| `buildProjectTimeline` output/date edge直接单测 | Architecture closure blocker | 推荐 4.5B 唯一任务 |
| notice producer/consumer key contract | Known Medium test debt | 当前34/34静态匹配；非 release blocker |
| personal unknown view、team legacy reports/ai redirect browser case | Known debt | 静态路径清楚；非 release blocker |
| Personal Projects closing/done/archived、retro、date conflict | Known product regression gap | 既有静态 contract，无 deterministic runtime fixture |
| Knowledge organize/distill/review/workspace及写 action | Known product regression gap | 当前只读 baseline不提交真实知识写入 |
| real production account/Supabase/Feishu/Boss/deployment smoke | Release acceptance outside this audit | 本轮没有把 mock证据当生产验收 |
| repository-owned deterministic visual clock | Known test portability debt | 明确延期；跨日期运行需临时 clock |

当前门禁足以证明 Phase 4机械 extraction没有造成可见回归，但不能证明所有历史 branch与真实生产 round trip。

## 15. Provisional Code Health Score

沿用 Phase 2 的相同维度；这是 Phase 4.5A provisional score，不替代正式全仓 Closure Audit。

| 维度 | Phase 2 | 当前 | 证据 |
|---|---:|---:|---|
| 产品 / 领域边界 | 10/15 | 10/15 | 个人/团队 Task/Project双轨仍在；没有因 UI extraction消失。 |
| 后端与权限边界 | 12/15 | 12/15 | 本轮相关边界未变化；既有 RLS/adapter tests保持。 |
| UI 组件架构 | 10/15 | 13/15 | `app/page.js` 1,638→540；六个 Personal业务 View + shared leaves已有明确边界；HomePage不再是 God Component。 |
| CSS 架构 | 3/15 | 4/15 | Phase 3形成加载 strata/ownership文档，但 `globals.css`仍5,970行且 legacy winners/global cascade未消除。 |
| 重复 / dead code | 7/15 | 7/15 | 没有扩大 cleanup；仍有 confirmed unused components/imports/locals。 |
| 回归保护 | 13/15 | 14/15 | 38 PNG、6 computed contracts、Personal Review与各 View runtime assertions；真实环境与日期 portability仍缺。 |
| 变更隔离能力 | 7/10 | 9/10 | Personal View/leaf边界与 CSS strata显著缩小 UI变更 blast radius；actions/backend与 href orchestration仍集中。 |
| **总分** | **62/100** | **69/100** | **+7；来自可验证的 Personal boundary与 visual protection，不把机械搬迁当复杂度消除。** |

## 16. 4.5B Candidate Ranking

| 排名 | Candidate | 收益 | 风险 | 结论 |
|---|---|---|---|---|
| 1 | timeline helper cluster → `lib/projectTimeline.mjs` + fixed-date unit test + dead ternary removal | 让两个 View共享的未测 domain derivation脱离 route shell；直接保护日期/offset/conflict contract | 低，前提是机械移动且默认 reference保持 `new Date()` | **唯一推荐** |
| 2 | 把全部 derived state/href assembly抽成 view-model module | 可减少 page行数 | 高；形成 giant view model/dependency hub，收益主要是搬行 | REJECT |
| 3 | 把六个 hidden View改为 registry/conditional router | 可能减少非当前 View计算 | 中高；改变 DOM形态并引入新的 dispatch abstraction，当前无性能证据 | DEFER / feature-touch only |

## 17. Verification Record

- `npm test`: `117/117 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`。
- `npm run test:visual`: `42 passed / 12 skipped`；38 PNG diff `0`；6 computed-style contracts PASS；snapshot update `NONE`。
- 390 / 1024 / 1440：PASS。
- 390px Task Drawer → “提交工作结果”真实 pointer click：PASS。
- pageerror：`0`；console error：`0`；ReferenceError：`0`；horizontal overflow：`0`。
- Product source modification：`NONE`。
- Test / fixture / snapshot modification：`NONE`。
- CSS / visual / behavior modification：`NONE`。
- Database / Migration / production deployment：`NONE`。

本报告只授权后续单独评审一个 bounded 4.5B；没有执行 4.5B，也没有执行正式 Phase 4 Closure Audit。
