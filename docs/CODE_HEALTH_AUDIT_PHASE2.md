# OPC Code Health Audit — Phase 2 Closure

审计日期：2026-08-24

审计分支：`codex/opc-role-work-loop-ui`

基线提交：`01f7bd2f5901739e75fc5751c4664d51311535ba`

Phase 0 对照：`docs/CODE_HEALTH_AUDIT.md`，提交 `3783d4e`，评分 `48/100`。

范围：`app/`、`components/`、`lib/`、`tests/`、`app/globals.css`。本轮只做静态分析、构建和浏览器回归；没有修改产品源码、CSS、测试、业务逻辑、数据模型、Migration 或部署状态。

## 结论摘要

**当前 Health Score：62 / 100。Phase 2 可以关闭，当前分支可以建立 Release Candidate，但还不是生产验收完成态。**

Phase 2 真正解决了两个原 High Debt：`TeamWorkspace.js` God File，以及“没有真实 UI render / interaction / responsive 回归保护”。它还建立了稳定的 View 与 shared dependency 边界。

但这不是一次复杂度消除：Today、Projects 的业务 JSX 和表单 contract 主要是机械搬迁，`ProjectsView.js` 仍有 1,226 行；`globals.css`、`app/page.js`、`app/actions.js`、个人/团队双轨和三个大型 backend module 基本未动。当前最大的前端 High Debt 已明确变成 `globals.css`，而不是 TeamWorkspace shell。

## 1. Overall Health Score

| 维度 | Phase 0 | 当前 | 判断 |
|---|---:|---:|---|
| 产品 / 领域边界 | 10/15 | 10/15 | 领域文档清楚；个人/团队 Task、Project 双轨仍在。 |
| 后端与权限边界 | 12/15 | 12/15 | Workspace、RLS、adapter 与权限测试基础未变化。 |
| UI 组件架构 | 5/15 | 10/15 | 团队 shell 与七个 View 已分离，shared dependency 直接 import；个人 `page.js` 与 Projects 局部复杂度仍高。 |
| CSS 架构 | 3/15 | 3/15 | 单一 global cascade、两套 `:root`、重复 selector 和尾部追加链均未治理。 |
| 重复 / dead code | 6/15 | 7/15 | TeamWorkspace timeline dead cluster 已删除，共享实现不再透传；3 个 dead component、stale imports 和 dead CSS 仍在。 |
| 回归保护 | 8/15 | 13/15 | 新增 production-build Playwright 三档 smoke；仍无视觉 diff、真实 Supabase/账号/Feishu round trip。 |
| 变更隔离能力 | 4/10 | 7/10 | 团队业务 View 已有文件边界，回归发现能力提升；CSS 与 actions 仍是跨页面中枢。 |
| **总分** | **48/100** | **62/100** | **+14；提升来自可验证的架构边界和浏览器安全网，不来自主观奖励。** |

### 真正解决的问题

- `TeamWorkspace.js` 从全业务实现文件变成生产 shell，God File 可正式标记为 `RESOLVED`。
- Team Today、Task Drawer、Result Dialog、TopNav、Review、Tools、Member/Settings 和角色显隐有真实浏览器回归保护。
- 390px Drawer secondary action 已由真实 pointer click 保护，不再用 keyboard 绕过。
- Today / Projects / Review / Tools 直接 import 稳定 shared dependency；TeamWorkspace 不再是 picker/comment/label 的 dependency hub。
- TeamWorkspace 内未运行的 `dateFromKey` / `dateKey` / `buildTimeline` 封闭 dead cluster 已删除。

### 只是移动位置、没有消除的复杂度

- Today 的 task/report/drawer 逻辑移动到 `TodayView.js`；业务分支和 Server Action wiring 仍然存在。
- Projects 的 task、milestone、risk、decision、member 和 Delivery 实现移动到 `ProjectsView.js`；其中 ProjectWorkspaceView 单函数仍有 616 行。
- View 拆分使 `app/actions.js` 的直接 importer 从 Phase 0 的 13 个变成当前 16 个，这是文件边界增加造成的机械变化；`actions.js` 自身仍是 75 个 action 的 domain registry。
- CSS selector、token、断点和 override 顺序几乎完全未动。

### 仍为 High Debt

1. `app/globals.css` 全局 cascade 与 override chain。
2. `app/page.js` 个人工作台 God Component，以及个人 `review` 入口/实体页面漂移。
3. `app/actions.js` 多业务域混装。
4. 个人/团队 Task、Project 双轨表现与行为入口。
5. `lib/opc.mjs`、`lib/feishu-team.mjs`、`lib/backend/supabase.mjs` 大型模块。

## 2. 核心大文件重新统计

统计口径沿用 Phase 0：物理行数、KiB；函数计入 function declaration/expression、arrow、object/class method 和回调；React Component 为大写命名且函数体包含 JSX 的函数。

| 文件 | 行数 | KiB | 函数 | React Component | 阈值 / 风险 |
|---|---:|---:|---:|---:|---|
| `app/globals.css` | 7,242 | 126.1 | 0 | 0 | 🔴 >1000 / High |
| `lib/opc.mjs` | 2,791 | 112.7 | 286 | 0 | 🔴 >1000 / High |
| `lib/feishu-team.mjs` | 1,855 | 67.1 | 119 | 0 | 🔴 >1000 / High |
| `app/actions.js` | 1,823 | 58.0 | 108 | 0 | 🔴 >1000 / High |
| `lib/backend/supabase.mjs` | 1,669 | 45.0 | 108 | 0 | 🔴 >1000 / High |
| `app/page.js` | 1,638 | 93.0 | 128 | 4 | 🔴 >1000 / High |
| `components/team-workspace/ProjectsView.js` | 1,226 | 42.8 | 70 | 5 | 🔴 >1000 / Medium-High |
| `lib/role-work-loop.mjs` | 744 | 23.7 | 81 | 0 | 🟠 >500 / Medium-High |
| `components/ManagementDashboard.js` | 640 | 23.9 | 20 | 5 | 🟠 >500 / Medium |
| `lib/backend/reports.mjs` | 640 | 18.0 | 22 | 0 | 🟠 >500 / Medium |
| `components/team-workspace/TodayView.js` | 587 | 25.0 | 48 | 5 | 🟠 >500 / Medium |
| `lib/management-dashboard.mjs` | 407 | 13.5 | 81 | 0 | 🟡 >300 / Medium |
| `lib/team-collaboration.mjs` | 328 | 10.6 | 56 | 0 | 🟡 >300 / Medium |
| `lib/storage.js` | 317 | 9.1 | 33 | 0 | 🟡 >300 / Medium |
| `components/TopNav.js` | 311 | 10.0 | 9 | 1 | 🟡 >300 / Medium |
| `components/TeamWorkspace.js` | 196 | 7.3 | 7 | 3 |  / Low-Medium |
| `components/team-workspace/ReviewView.js` | 137 | 5.5 | 6 | 1 |  / Low |
| `components/team-workspace/ToolsView.js` | 101 | 3.6 | 3 | 1 |  / Low |

### TeamWorkspace Phase 0 → Phase 2

| 时点 | 行数 | 职责 |
|---|---:|---|
| Phase 0 audit (`3783d4e`) | 2,451 | Today、Projects、Review、Tools、Delivery、Task edit、comments、timeline 和 shell 共存。 |
| Phase 2.1 开始前记录 | 2,456 | 与 Phase 0 的少量行数差异来自审计后安全网修复。 |
| Phase 2.5 closure | 196 | ScopeBanner、TeamWorkspace shell/dispatch、search/notification orchestration、unavailable shell。 |

相对 Phase 0 减少 2,255 行，约 92%。当前文件只有三个顶层组件：`ScopeBanner`、`TeamWorkspace`、`TeamWorkspaceUnavailable`；业务 View 只接收 `state`，Today 额外接收 `focusTaskId`。

**God File 结论：`TeamWorkspace.js` = RESOLVED。** 它仍然是生产路由 shell，因此变更有可见影响，但已经不跨 Today/Project/Review/Tools 的内部业务实现。

## 3. “复杂度是否只是搬家”审计

### TodayView.js

顶层边界：

| 函数 / Component | 行范围 | 职责 |
|---|---:|---|
| `canEditTask` | 30–40 | 当前 task 的权限展示判断。 |
| `TodayTaskRow` | 42–82 | Today compact task presenter。 |
| `TaskEditDrawer` | 84–210 | Task edit/result/comment drawer。 |
| `DailyPlanPanel` | 212–337 | daily plan draft/confirmation/submission。 |
| `TodayView` | 339–587 | Today 派生数据、Top 3、map、attention、quick add、result。 |

判断：这是一个较大的单一业务域文件，不是新的 God File。它围绕“我的工作”闭环，Task Drawer 和 DailyPlan 都是 Today 的直接交互面，没有混入成员设置、Tools、Project Delivery 或管理驾驶舱。

当前建议：**保持不动。** 如果未来直接修改 Drawer 或 report flow，可按 feature touch 将对应现成组件搬出；不应为了 587 行主动制造更多文件，也不是 Phase 3 前置条件。

### ProjectsView.js

顶层边界：

| 函数 / Component | 行范围 | 职责 |
|---|---:|---|
| `MemberPanel` | 33–64 | 项目页团队成员入口。 |
| `TaskRow` | 66–226 | 项目 task 操作与结果/评论。 |
| `DeliveryModule` | 228–555 | 可选项目交付子系统。 |
| `ProjectWorkspaceView` | 557–1172 | Project aggregate：owner/member/task/milestone/risk/decision。 |
| `ProjectsView` | 1174–1226 | 项目页与 Delivery module 组合。 |

判断：它不是跨多个无关业务领域的 TeamWorkspace 式 God File，但属于 **局部复杂度高的业务域文件**。Task、milestone、risk、decision、member 都是 Project aggregate 的相关面；Delivery 是唯一明显可独立的子域，但仍由项目启用并在同一页面展示。

1,226 行本身不是立即拆分理由。实际风险来自 `ProjectWorkspaceView` 616 行和 87 个 form field / 17 个 action wiring 的高 contract 密度，而不是职责完全无关。

当前建议：**后续按 feature touch 拆。** 首选边界是现成的 `DeliveryModule`，其次才是 Project detail 的 Task/Milestone/Risk/Decision panel。不要在 Phase 3 CSS 治理前继续拆，也不需要为了 RC 先拆。

| 问题 | TodayView | ProjectsView |
|---|---|---|
| 合理大业务域，还是 God File | 合理大业务域 | 高局部复杂度业务域；非 God File |
| 跨无关业务领域 | 否 | 否；Delivery 是相关但可独立子域 |
| 立即继续拆的充分理由 | 无 | 无 |
| 当前动作 | 保持不动 | 后续 feature touch 拆 |
| Phase 3 前必须拆 | 否 | 否 |

## 4. Shared Boundary Audit

### 文件边界

| 文件 | 内容 / 依赖 | 结论 |
|---|---|---|
| `shared.js` | 18 行；4 个 pure constant/helper；无 import | 低耦合，没有 utility dump 倾向。 |
| `MemberCheckboxPicker.js` | 26 行；无 import | 独立 leaf component，没有业务 service 依赖。 |
| `CommentThread.js` | 50 行；依赖既有 `FormDialog`、comment Server Action、`memberName` | 依赖与评论职责直接相关，没有依赖注入。 |

对 `app/`、`components/`、`lib/` 的静态 import graph 检查结果：**circular dependency = 0**。

### shared export 消费者

| Export | 当前消费者 |
|---|---|
| `href` | `TeamWorkspace.js`、`TodayView.js`、`ToolsView.js` |
| `memberName` | `TeamWorkspace.js`、`ProjectsView.js`、`ReviewView.js`、`CommentThread.js` |
| `ROLE_LABELS` | `TeamWorkspace.js`、`ProjectsView.js` |
| `TASK_STATUS_LABELS` | `TodayView.js`、`ProjectsView.js` |
| `MemberCheckboxPicker` | `TodayView.js`、`ProjectsView.js` |
| `CommentThread` | `TodayView.js`、`ProjectsView.js` |

结论：View 已直接 import 所需依赖。TeamWorkspace 不再传 `href`、labels、memberName、picker 或 CommentThread，也不再承担跨 View business dependency hub；它只是显式 View dispatch shell。没有 Context、DI framework、barrel registry 或万能 abstraction。

维护边界：`shared.js` 只应继续接收无 React、无 state mutation、无 Server Action 的稳定纯 helper/constant。业务 selector、permission helper 或 feature-specific formatter 不应因为“多处可能用”就进入该文件。

## 5. Dead Code Audit

本轮只报告，不删除。

### Confirmed unused

| 项目 | 证据 |
|---|---|
| `ScopeBanner.canManageWorkflows` | 在 `components/TeamWorkspace.js` 定义后无引用；`ScopeBanner` 只使用 `canViewManagement`。 |
| `DashboardPlanningBoard` import | `ProjectsView.js` import 后无标识符引用。 |
| `buildMonthCalendar` import | `ProjectsView.js` import 后无标识符引用。 |
| `components/GapCard.js` | 静态 import graph 无 importer。 |
| `components/LevelBadge.js` | 静态 import graph 无 importer。 |
| `components/ModuleCard.js` | 静态 import graph 无 importer。 |

对 `app/`、`components/` 的全部 import 做零引用扫描，除 ProjectsView 上述两个 stale import 外，没有发现本次 View 拆分新增的其他零引用 import。Phase 2.5 的三个 shared 文件均有实际消费者。

### Likely unused CSS

当前 CSS 有 522 个 class selector；其中 64 个在 `app/`、`components/`、`lib/` 中没有 exact literal 命中。以下 20 个仍是高可信候选：

`metric-inline`、`hero-metrics`、`workspace-card`、`centered-card`、`list-reset`、`timeline-task-list`、`focus-calendar`、`calendar-date-list`、`team-member-list`、`permission-note`、`today-items-panel`、`member-panel-actions`、`today-command-surface`、`today-command-copy`、`quest-lane`、`report-feed`、`report-action-card`、`report-card`、`report-content`、`report-time-grid`。

它们仍保留成组规则。例如 `calendar-date-list` 有 10 个 selector entry，`today-command-surface` 有 5 个，`report-action-card` 有 5 个。Phase 2 没有清理这些 CSS。

### Needs runtime confirmation

- `status-*`、`priority-*`、`content-*`、`reason-*`、`result-*`、`kind-*` 等由 template string 动态生成，不能因无 exact literal 就判 dead。
- `gap-*` 样式只在当前无 importer 的 GapCard 中动态生成，静态上很可能无运行入口，但删除前仍应覆盖个人本地 Workspace 路由。
- CSS 可能由历史本地 JSON 状态、兼容 view 或运行时数据触发；在没有全路由 coverage/coverage map 前，64 个候选不能整组直接删除。

## 6. Regression Protection Audit

### 当前真实覆盖

Playwright 使用真实 `next start` production build、只读 test-only Supabase fixture、1 个 worker、无 retry。5 个 scenario 在三档 viewport 各运行一次，共 15 tests。

| Surface / guard | 覆盖 |
|---|---|
| Login | render、邮箱/密码入口、密码与 OTP 模式切换 |
| Team Today | heading、Top 3、quick add、可见主体 |
| Task Drawer | 真实 task link click 打开、关闭 |
| Result Dialog | 真实 pointer click “提交工作结果”打开、关闭 |
| Projects | TopNav 导航、URL、heading、visible workspace section |
| Review | TopNav 导航、URL、heading、visible workspace section |
| Tools | TopNav 导航、URL、heading、visible workspace section |
| Member / Settings | Owner member dialog、Workflow form、Integration surface |
| Owner / Member role surface | 管理态势、工作协同规则、添加成员的出现/隐藏与 permission redirect |
| Responsive | `390×844`、`1024×768`、`1440×900` |
| Runtime errors | `pageerror`、console error 收集后必须为空 |
| ReferenceError | body 不得出现 `ReferenceError` / `is not defined` |
| Horizontal overflow | 每个打开页面 `scrollWidth - clientWidth <= 1` |

### Phase 0 → Phase 2

| 能力 | Phase 0 | 当前 | 评价 |
|---|---|---|---|
| UI render | NONE | production browser render + visible body | Medium |
| Interaction | NONE | nav、auth mode、drawer、dialog、member dialog | Medium |
| Responsive | NONE | 三档 viewport + overflow + primary action | Medium |
| CSS regression | NONE | 间接保护 visible/overflow/pointer click | Low |

CSS regression 仍是 Low：没有 `toHaveScreenshot`、视觉像素 baseline、关键 computed-style contract 或全页面截图 diff。当前测试能发现遮挡、横向溢出、主体消失和 runtime error，但不能发现颜色、spacing、radius、字体、卡片层级或非遮挡型布局漂移。

### 明确未覆盖

- 真实生产账号与生产 Cookie；
- 真实 Supabase read/write round trip；fixture 对非 GET 明确返回 405；
- 真实 Feishu round trip；
- 真实 business Boss 角色；当前生产无 active Boss；
- 当前 Phase 2 commit 的 production deployment smoke；
- 项目 CRUD、任务保存、result submit 的真实 Server Action 写入结果；
- screenshot / computed style 级 CSS visual regression。

## 7. CSS Debt 重新测量

| 指标 | Phase 0 | 当前 | 变化 |
|---|---:|---:|---:|
| lines | 7,239 | 7,242 | +3 |
| rule nodes | 1,218 | 1,219 | +1 |
| selector entries | 1,541 | 1,542 | +1 |
| unique selectors | 1,151 | 1,151 | 0 |
| duplicate exact selectors | 255 | 256 | +1 |
| declarations | 3,625 | 3,626 | +1 |
| `!important` | 13 | 13 | 0 |
| media blocks | 18 | 18 | 0 |
| literal colors | 203 | 203 | 0 |
| positive literal spacing values | 34 | 34 | 0 |
| radius values | 21 | 21 | 0 |
| class selectors | 522 | 522 | 0 |

新增的 3 行是 Phase 1.1 在既有 `@media (max-width: 720px)` 中追加 `.task-edit-drawer { z-index: 70; }`，用于修复 fixed Bottom Navigation 拦截 pointer events。它解决了真实 bug，但没有改善 CSS 架构，并使 `.task-edit-drawer` 成为新的 exact duplicate selector。

### 当前结构证据

- `:root`：2 次，第二套从约 6,015 行开始覆盖核心颜色/radius token。
- 第二套 `:root` 之后仍有 235 个 rule node / 332 个 selector entry，继续形成 EOF append override chain。
- `.workspace-shell`：7 次 exact definition。
- `.workspace-nav`：5 次；`.workspace-nav .nav-links`：5 次；workspace-nav family 共 48 个 selector entry。
- `.button` exact definition：3 次；button name family 共 45 个 selector entry。
- `.card` exact definition：3 次；card name family共 108 个 selector entry。
- 白色仍同时使用 `#fff` 38 次、`#ffffff` 8 次；literal color 共 203 种。
- spacing 没有 token scale；literal margin/padding/gap 值共 34 种。
- radius 共 21 种，`8px` 34 次、`10px` 18 次、`7px` 16 次，而 radius token 只覆盖少量规则。

### Override 与 specificity

- 256 个 exact selector 在多个位置重复出现；相同 selector 天然拥有相同 specificity，匹配同一 media 条件时由后写规则取胜。
- 没有 ID selector 膨胀，`!important` 仍只有 13 个；主要风险仍是 source order 和 media overlap，而不是无限堆 specificity。
- responsive rule 分散在文件多个历史阶段，同一 workspace/navigation/card 在 desktop、1100、960、720 等区间被多次重写。
- `globals.css` 由 root layout 全局加载，Login、Settings、Management、个人 Workspace 和团队 Workspace 的页面实现细节全部共享一个 cascade；没有页面级样式隔离。

**结论：CSS 仍是当前前端最大的 High Debt。** Phase 2 改善了 JSX 文件边界，却没有降低 CSS blast radius；下一阶段如果直接移动规则而没有视觉 baseline，最容易把“结构重构”变成跨页面视觉回归。

## 8. 当前 Debt Table

### 原 High Debt 状态

| 原 High Debt | 状态 | 当前证据 |
|---|---|---|
| global CSS cascade | `UNCHANGED` | 7,242 行、2 个 root、256 个重复 selector、全页面共享 cascade；仅多了必要的移动端 z-index override。 |
| TeamWorkspace God File | `RESOLVED` | 2,451/2,456 行降至 196 行，业务 View/leaf/shared 已独立。 |
| page.js God Component | `UNCHANGED` | 1,638 行、128 个函数、HomePage 仍跨认证/派生/五个个人 view；个人 `review` 仍无实体 section。 |
| no UI regression protection | `RESOLVED` | 15 个 production-browser tests，三档 viewport，真实 click、runtime/overflow guards。 |
| actions.js mixed domains | `UNCHANGED` | 1,823 行、75 exported actions、6 个领域；16 个直接 UI importer。 |
| personal/team Task/Project dual-track | `UNCHANGED` | `app/page.js` 个人 presenter 与团队 Today/Projects View 继续独立演进。 |
| large backend modules | `UNCHANGED` | opc 2,791、feishu-team 1,855、supabase adapter 1,669 行。 |

### 当前分级

#### Critical

`0`。没有证据要求停产式重写或在 Phase 3 前强制继续拆业务 View。

#### High

1. `globals.css` global cascade、token 重复、override chain 和页面污染。
2. `app/page.js` 个人工作台 God Component及 `review` 页面漂移。
3. `app/actions.js` 多 domain registry 与 action return boilerplate。
4. 个人/团队 Task、Project 双轨语义表现层。
5. `lib/opc.mjs` / `lib/feishu-team.mjs` / `lib/backend/supabase.mjs` 大型 module。

#### Medium

1. `ProjectsView.js` 的 ProjectWorkspaceView/Delivery 局部复杂度和高 form/action contract 密度。
2. CSS 没有 screenshot/computed-style regression baseline。
3. `ManagementDashboard.js` 640 行和 panel 模板重复。
4. `actions.js` catch/revalidate/redirect 重复。
5. 3 个 confirmed unused component、2 个 stale import、1 个 unused local variable。
6. 20 个高可信 CSS dead candidate 组。
7. Feishu 后半 queue/delivery/service 的执行覆盖仍不均衡。

#### Low

1. 未被外部 import 的 export surface。
2. 少量 class 命名分叉和低影响 shell 重复。
3. Demo seed 长字面量函数；长但低变更、低风险。

## 9. 变更隔离能力复评

### 已改善

- Today/Projects/Review/Tools 改动可以在自己的文件中审阅，不再共享 2,451 行作用域。
- TeamWorkspace 只组合 state 和 currentView；跨 View helper 直接 import。
- 浏览器 safety net 能在本地发现空白页、ReferenceError、遮挡、导航和角色 surface 回归。
- Task Drawer 的 390px pointer bug 已变成稳定回归用例。

### 仍会导致连续修改的原因

- 视觉变化仍要进入 7,242 行 global CSS，并可能影响多个 viewport/页面。
- Task/Project form contract 仍跨 View → `actions.js` → backend adapter → tests。
- 个人和团队有多套 presenter，领域字段变化仍可能需要双边同步。
- ProjectsView 虽隔离了文件 blast radius，但单文件仍有 87 个 form field 和 17 个 action/formAction wiring。
- Playwright fixture 是 read-only，无法证明提交后的数据库状态、redirect/notice 和页面刷新闭环。

## 10. Phase 3 Go / No-Go

### 1. Phase 2 是否可以正式关闭？

**GO / YES。** Phase 2 的目标是建立安全网、修复已知移动端遮挡、按现有边界拆 TeamWorkspace 并稳定 shared dependency。所有目标均有源码证据和 `116/116 + build + 15/15 browser` 验证。继续拆 Today/Projects 不属于 Phase 2 closure 必需项。

### 2. 当前是否适合建立 Release Candidate？

**YES，适合建立 RC。** 当前 commit 适合作为“Phase 2 architecture closure RC”，因为本地 worktree、unit、production build 和 deterministic browser regression 均通过。

但 RC 不等于 production accepted：真实账号、真实 Supabase 写 round trip、真实 Boss、Feishu round trip 和当前 commit 的 Aliyun smoke 尚未完成。

### 3. 是否建议在 Phase 3 CSS 治理前部署一次阿里云生产基线？

**建议。** 当前生产 release 仍早于 Phase 1–2.5 stabilization commits。应先把 Phase 2 RC 作为独立生产基线部署，记录 release SHA、rollback asset、真实 Owner smoke 和可执行的三档页面证据，再开始 CSS 治理。这样 Phase 3 的任何 cascade 回归都有明确的生产前后边界。

本报告不执行部署。

### 4. Phase 3 最大风险是什么？

**改变 CSS source order / media overlap / same-specificity winner。** 即使 selector 和 declaration 文本完全不变，只要拆文件、调整 import 顺序或引入 `@layer`，也可能改变 256 组重复 selector 的胜出规则，并同时影响 Login、Settings、Management、个人/团队 Workspace。

### 5. Phase 3 第一刀应该是什么？

第一笔 Phase 3 commit 应先补 **CSS 视觉基线与所有权清单**，不改 CSS：为 Login、Today、Task Drawer、Projects、Review、Tools、Member/Settings 在 390/1024/1440 建 screenshot 或关键 computed-style baseline，并冻结“继续向 globals.css EOF 追加”的默认做法。

第一笔实际 CSS 搬迁应只处理低语义风险的 token/reset/base 边界，保持 selector、declaration、media 和 source order 完全一致；不要同一批次合并 token、改值、重命名 class 或引入 `@layer`。

## 11. 验证结果

| 命令 | 真实结果 |
|---|---|
| `npm test` | `116/116 PASS` |
| `npm run build` | `PASS`；Next.js 15.5.21 production build compiled successfully |
| `npm run test:browser` | `15/15 PASS`；390×844、1024×768、1440×900 |

Browser guards：pageerror `0`、console error `0`、ReferenceError `0`、新增 horizontal overflow `0`。三档均通过真实 pointer click 打开 Result Dialog。

## 最终判断

Phase 2 把当前生产团队 UI 从“一个 God File + 无浏览器安全网”推进到“薄 shell + 明确业务 View + 直接 shared import + 三档 production-browser smoke”。这是实际架构改善，不只是目录变化。

但仓库总体尚未进入高健康区：CSS 没有边界，个人工作台和 actions 仍是 God File，个人/团队语义表现双轨与 backend 大模块仍在。`62/100` 代表“可以安全进入受控的下一阶段”，不代表“重构已经完成”。

正确停点是：关闭 Phase 2，建立并部署一次独立 RC 基线，然后以视觉安全网和 cascade 保序为前提启动 Phase 3；不要继续顺手拆 Today/Projects，也不要把 CSS 治理升级成视觉重做。
