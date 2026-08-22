# OPC Code Health Audit

审计日期：2026-08-23

审计分支：`codex/opc-role-work-loop-ui`

基线提交：`3783d4e`

范围：`app/`、`components/`、`lib/`、`tests/`，并结合 Git 变更历史。

限制：本轮只做静态分析与只读测试；没有修改、重构或修复任何源码。唯一新增文件是本报告。未执行 `npm run build`，因为构建会生成 `.next/`；当前 `npm test` 实测为 `116/116 PASS`。

## A. Overall Health Score

**48 / 100 — 可继续运行，但前端组合层已进入高维护成本区。**

| 维度 | 得分 | 判断 |
|---|---:|---|
| 产品/领域边界 | 10/15 | 文档中的 Task、Project、协作、权限边界清楚；代码中仍有个人/团队两套语义表现层。 |
| 后端与权限边界 | 12/15 | Supabase 请求与 Workspace 鉴权主要集中在 backend adapter，未发现 action 各自拼查询的全面失控。 |
| UI 组件架构 | 5/15 | 有少量稳定叶子组件，但 Page 和 TeamWorkspace 仍直接承载大量业务 UI。 |
| CSS 架构 | 3/15 | 7,239 行单一全局样式、255 个重复 selector、两套 token、明显追加覆盖链。 |
| 重复/死代码控制 | 6/15 | 确认 3 个未引用组件、成组未使用 CSS；重复主要集中在 UI 表现和 controller boilerplate。 |
| 回归保护 | 8/15 | 数据、权限、解析、迁移覆盖较强；渲染、交互、响应式和 CSS 几乎无自动化保护。 |
| 变更隔离能力 | 4/10 | 核心文件 fan-in/fan-out 高，UI 改动常跨 Component、CSS、Action、测试连续修改。 |

### 总判断

- **不是必须立刻大重写。** 当前没有证据支持停产式重构，也没有发现需要马上重建技术栈的 Critical 问题。
- **已经增加开发成本。** `globals.css`、`TeamWorkspace.js`、`page.js` 和 `actions.js` 已经让定位、修改和回归验证的成本显著升高。
- **已经发生过回归。** 仓库记录显示 `更多` 页面曾因 `canManageWorkflows is not defined` 在生产验收中报错（`docs/CODEX_RESULT.md:57-59`）；当前本地个人导航还存在 `view=review` 有入口但没有对应页面 section 的结构性空页风险。
- **应当在下一轮大 UI 增量前做小步收口。** 先补回归保护与明确文件所有权，再按现有函数边界拆文件；不要同时改视觉、交互、数据语义和目录结构。

## 审计方法与口径

- 行数使用物理行数；大小使用 KiB。
- 函数数量由 Babel AST 统计 `FunctionDeclaration`、`FunctionExpression`、`ArrowFunctionExpression`、对象/类方法；回调也计入。
- React Component 以大写命名、函数体内包含 JSX 的函数计数。该指标用于规模比较，不等同于导出组件数。
- CSS 由 PostCSS 解析：1,218 个 rule node、1,541 个 selector entry、1,151 个唯一 selector、3,625 条 declaration。
- Dead Code 采用静态 import graph、标识符引用和 CSS class literal 交叉检查。动态 class 可能造成误报，因此分别标记“确认”和“候选”。
- 重复代码同时使用连续代码片段检测和人工语义审阅；不会把必要的业务字段相似直接判成应抽象。

## 1. 超大文件统计

### JS / JSX / CSS 全量统计

| 文件 | 行数 | 大小 KiB | 函数 | React Component | 阈值 |
|---|---:|---:|---:|---:|---|
| `app/globals.css` | 7239 | 126.1 | 0 | 0 | 🔴 >1000 |
| `components/TeamWorkspace.js` | 2451 | 91.0 | 161 | 17 | 🔴 >1000 |
| `app/actions.js` | 1823 | 58.0 | 108 | 0 | 🔴 >1000 |
| `app/page.js` | 1638 | 93.0 | 128 | 4 | 🔴 >1000 |
| `components/ManagementDashboard.js` | 640 | 23.9 | 20 | 5 | 🟠 >500 |
| `lib/storage.js` | 317 | 9.1 | 33 | 0 | 🟡 >300 |
| `components/TopNav.js` | 311 | 10.0 | 9 | 1 | 🟡 >300 |
| `lib/gapDetection.js` | 233 | 5.9 | 7 | 0 |  |
| `components/MemberRow.js` | 220 | 7.6 | 8 | 1 |  |
| `app/api/team/[...path]/route.js` | 185 | 8.2 | 10 | 0 |  |
| `app/api/auth/[mode]/route.js` | 183 | 8.5 | 6 | 0 |  |
| `lib/extraction.js` | 169 | 6.2 | 11 | 0 |  |
| `app/settings/workflows/page.js` | 167 | 8.7 | 16 | 2 |  |
| `components/ProjectTimeline.js` | 140 | 6.8 | 15 | 1 |  |
| `components/TaskEditorForm.js` | 140 | 7.5 | 17 | 1 |  |
| `app/settings/workspaces/page.js` | 106 | 4.7 | 6 | 2 |  |
| `lib/exportMarkdown.js` | 96 | 2.9 | 14 | 0 |  |
| `app/workspace/[id]/page.js` | 85 | 5.2 | 3 | 1 |  |
| `components/DesktopControls.js` | 81 | 3.0 | 8 | 1 |  |
| `lib/level.js` | 81 | 2.4 | 14 | 0 |  |
| `components/DashboardPlanningBoard.js` | 78 | 2.9 | 5 | 1 |  |
| `app/chat/[id]/page.js` | 75 | 3.5 | 2 | 1 |  |
| `app/desktop/page.js` | 75 | 4.0 | 10 | 1 |  |
| `app/settings/integrations/page.js` | 74 | 9.0 | 7 | 1 |  |
| `app/exports/[id]/page.js` | 72 | 2.5 | 3 | 1 |  |
| `lib/constants.js` | 62 | 1.3 | 0 | 0 |  |
| `components/ChatPanel.js` | 59 | 2.2 | 2 | 1 |  |
| `app/start/page.js` | 58 | 2.9 | 1 | 1 |  |
| `app/settings/members/page.js` | 54 | 3.9 | 7 | 1 |  |
| `components/FormDialog.js` | 53 | 1.2 | 5 | 1 |  |
| `app/onboarding/[id]/page.js` | 51 | 3.1 | 2 | 1 |  |
| `app/api/runner/[...path]/route.js` | 46 | 1.6 | 4 | 0 |  |
| `components/MonthCalendar.js` | 45 | 2.1 | 5 | 1 |  |
| `lib/llm.js` | 40 | 1.3 | 3 | 0 |  |
| `components/ProvisionMemberForm.js` | 39 | 3.9 | 8 | 1 |  |
| `components/WorkspaceSwitcher.js` | 38 | 1.0 | 8 | 1 |  |
| `components/WorkspaceTools.js` | 36 | 3.4 | 14 | 1 |  |
| `app/knowledge/document/page.js` | 35 | 1.1 | 1 | 1 |  |
| `app/settings/integrations/FeishuBindingPanel.js` | 34 | 2.0 | 9 | 1 |  |
| `app/management/[id]/page.js` | 32 | 1.8 | 1 | 1 |  |
| `app/api/tools/sales-assistant/route.js` | 29 | 1.8 | 2 | 0 |  |
| `components/PasswordChangeForm.js` | 29 | 1.4 | 2 | 1 |  |
| `components/AuthForm.js` | 28 | 2.9 | 4 | 1 |  |
| `components/ExtractedInfoCard.js` | 24 | 0.6 | 2 | 1 |  |
| `app/account/password/page.js` | 21 | 1.2 | 1 | 1 |  |
| `components/ModuleCard.js` | 21 | 0.5 | 1 | 1 |  |
| `app/account/workspaces/page.js` | 20 | 1.5 | 3 | 1 |  |
| `components/SidebarToggle.js` | 20 | 0.9 | 4 | 1 |  |
| `app/layout.js` | 19 | 0.5 | 1 | 1 |  |
| `components/PendingSubmitButton.js` | 15 | 0.5 | 1 | 1 |  |
| `components/ExportButton.js` | 13 | 0.4 | 1 | 1 |  |
| `app/login/page.js` | 10 | 1.1 | 1 | 1 |  |
| `components/GapCard.js` | 10 | 0.3 | 1 | 1 |  |
| `components/LevelBadge.js` | 10 | 0.2 | 1 | 1 |  |
| `app/api/health/route.js` | 5 | 0.2 | 1 | 0 |  |

### MJS 补充统计

`.mjs` 同样是 JavaScript，且包含更大的领域文件，因此不能从架构判断中排除。

| MJS 文件 | 行数 | 大小 KiB | 函数 | 阈值 |
|---|---:|---:|---:|---|
| `lib/opc.mjs` | 2791 | 112.7 | 286 | 🔴 >1000 |
| `lib/feishu-team.mjs` | 1855 | 67.1 | 119 | 🔴 >1000 |
| `lib/backend/supabase.mjs` | 1669 | 45.0 | 108 | 🔴 >1000 |
| `lib/role-work-loop.mjs` | 744 | 23.7 | 81 | 🟠 >500 |
| `lib/backend/reports.mjs` | 640 | 18.0 | 22 | 🟠 >500 |
| `lib/management-dashboard.mjs` | 407 | 13.5 | 81 | 🟡 >300 |
| `lib/team-collaboration.mjs` | 328 | 10.6 | 56 | 🟡 >300 |
| `lib/feishu-directory.mjs` | 253 | 14.9 | 35 |  |
| `lib/runner.mjs` | 212 | 9.6 | 24 |  |
| `lib/reporting.mjs` | 187 | 5.6 | 24 |  |
| `lib/feishu.mjs` | 186 | 6.9 | 12 |  |
| `lib/insights.mjs` | 170 | 8.0 | 39 |  |
| `lib/backend/runner.mjs` | 103 | 4.4 | 13 |  |
| `lib/monthCalendar.mjs` | 91 | 3.8 | 16 |  |
| `lib/backend/migration.mjs` | 79 | 5.0 | 25 |  |
| `lib/backend/delivery.mjs` | 73 | 6.1 | 11 |  |
| `lib/domain/work-items.mjs` | 66 | 3.1 | 7 |  |
| `lib/review.mjs` | 49 | 3.4 | 26 |  |
| `lib/workspace-time.mjs` | 34 | 1.0 | 4 |  |
| `lib/ai-provider.mjs` | 31 | 2.5 | 4 |  |
| `lib/request-origin.mjs` | 15 | 0.5 | 2 |  |

## 2. `app/page.js` 审计

### 定量结果

| 指标 | 数量 | 说明 |
|---|---:|---|
| 物理行 | 1,638 | `HomePage` 单函数占 1,197 行（`442-1638`）。 |
| React Component | 4 | `TaskCard`、`EmptyState`、`NewTaskDialog`、`HomePage`。 |
| `useState` | 0 | 这是 async Server Component，不是 client component。 |
| `useEffect` | 0 | 同上。 |
| 本地 UI event handler | 0 | 交互主要通过表单绑定 Server Actions。 |
| 导入的 Server Action | 28 | 项目、任务、知识、Runner、评论等多个领域同时进入页面。 |
| 顶层页面 view | 5 个有实体 | Today、Projects、Content、Knowledge、Runs。 |
| 导航声明 view | 6 个 | 额外包含 `review`，但个人页面没有对应 `<section>`。 |
| 可独立识别的 UI panel | 至少 18 | Hero/指标、Today 四块、Project 多块、Content、Knowledge 六块、Runs 等。 |

### 职责分布

`HomePage` 同时负责：

1. URL 参数解析与旧路由重定向（`443-449`）；
2. 登录、Cookie、Workspace 选择与权限错误分支（`450-489`）；
3. 本地/团队两套数据源路由（`464-507`）；
4. 项目、知识、内容、通知、搜索、日历、时间线的派生数据（`508-660`）；
5. 个人工作台全部页面 JSX（`662-1638`）；
6. Task 详情、指标、Checklist、排期、依赖、评论、Runner 等业务 UI（`143-326`）。

### God Component 判断

**是，`HomePage` 属于 God Component。** 依据不是只有行数，而是它跨越了认证路由、数据编排、业务派生、导航状态和五个独立页面的渲染。一个页面局部变化会重新触碰同一超大作用域，审阅者很难确认“未改到其他 view”。

但需要区分影响：生产团队 Workspace 在 `464-489` 提前返回 `TeamWorkspace`，所以 `page.js` 后半段主要是本地个人工作台遗留/兼容面。它的腐化真实存在，但优先级低于当前生产使用的 `TeamWorkspace.js`。

### 应拆边界（仅建议，不在本轮执行）

- Component：`PersonalTodayView`、`PersonalProjectsView`、`ContentView`、`KnowledgeView`、`RunsView`、完整 `PersonalTaskCard`。
- lib：项目 scope/selection、知识 review filtering、搜索项组装、通知 href 映射、timeline builder。
- service：认证与 Workspace 路由可以留在 page；不要为每个一行筛选再造 service。
- hook：当前是 Server Component，**不应为了拆分而强行改成 client hooks**。这里应该优先拆纯函数和 Server Components，而不是引入 `useEffect`。

### 当前结构性缺口

`TopNav` 为个人工作台生成 `view=review`（`components/TopNav.js:50-63`），`OPC_VIEWS` 也接受它（`app/page.js:80,449`），但个人页面只渲染 Today、Projects、Content、Knowledge、Runs 五个 view section。结果是本地模式点击“复盘”可能只剩外壳。这属于 **已具备实际影响的路由/页面漂移**，本报告不修复。

## 3. `app/globals.css` 审计

### 定量结果

| 指标 | 数量 | 判断 |
|---|---:|---|
| 行数 / 大小 | 7,239 / 126.1 KiB | 单文件已远超可维护范围。 |
| CSS rule node | 1,218 | 全部进入一个全局 cascade。 |
| selector entry / unique | 1,541 / 1,151 | 选择器数量高，且重复明显。 |
| 重复 exact selector | 255 | 同一 selector 在不同位置重新声明。 |
| declaration | 3,625 | 规则追踪成本高。 |
| `!important` | 13 | 5 个为 reduced-motion 可访问性处理；其余 8 个是覆盖债务。 |
| `@media` | 18 | 断点规则散落在文件多个阶段。 |
| literal color | 203 种 | 包含阴影/透明色；仍明显超过 token 层。 |
| spacing 数值 | 34 种 | 无 spacing token。高频为 8/12/10/6/18/9/2/7px。 |
| border-radius 值 | 21 种 | 仅定义 3 个 radius token，但大量规则直接写 5-12px。 |
| CSS class | 522 | 静态检查有 63 个无 JS literal 命中的候选。 |

### CSS override chain

- 文件开头有第一套 `:root`（`1-22`）；`6015-6030` 又以 “V2.3 role work loop” 重写核心颜色和 radius token。
- 第二套 root 之后仍追加 234 个 rule node / 331 个 selector；`6937` 后又追加 Work OS IA 样式，形成“新需求加在文件尾部”的演化路径。
- `.workspace-shell` 出现 7 次；`.workspace-nav`、`.workspace-nav .nav-links`、`.today-command-surface` 各 5 次；`.card`、`.button`、`input/select/textarea` 基础 selector 各出现 3 次。
- 典型覆盖链：`.workspace-shell` 在 `564`、`572`、`5666`、`6076`、`6528`、`6553`、`6625` 反复写 width/margin/padding；需要同时理解 desktop、旧 responsive、新 light theme 和 mobile override 才能安全修改。

### specificity escalation

**存在，但不是最严重的问题。** 没有 ID selector；最高常见 specificity 为四个 class/pseudo 组合，如 `html.sidebar-collapsed .workspace-nav .workspace-switcher > summary::before`。当前主要风险是“同 specificity 后写覆盖”，不是无止境堆 ID 和 `!important`。

### 重复设计 token

- 白色同时使用 `#fff` 38 次、`#ffffff` 8 次，另有多种近白色。
- 原始 root 与后写 root 同时保留两套核心色值。
- spacing 没有 token，8/9/10/11/12/13/14/16/18px 等连续刻度大量并存。
- radius token 只覆盖少量规则；实际有 21 种 radius 值，`8px` 34 次、`10px` 18 次、`7px` 16 次、`5px` 13 次。

### Button / Card / Dialog / Sidebar

- Button：45 个相关 selector、基础 `.button` 三次重定义；JSX 中大量使用原生 `<button>` + class，未形成组件层约束。
- Card：108 个相关 selector、基础 `.card` 三次重定义；卡片视觉主要依赖 class 组合而非稳定 primitive。
- Dialog：已有可复用 `FormDialog`，但 Command Palette、Timeline detail/drawer 仍各自实现不同 overlay/detail 语义。
- Sidebar/Nav：48 个 `workspace-nav` 相关 selector，分布至文件末尾；desktop、960px、720px 多套覆盖互相依赖。

### 废弃样式与页面级污染

确认度较高的无 literal 使用 class 包括：`metric-inline`、`hero-metrics`、`workspace-card`、`centered-card`、`list-reset`、`timeline-task-list`、`focus-calendar`、`calendar-date-list`、`team-member-list`、`permission-note`、`today-items-panel`、`member-panel-actions`、`today-command-surface`、`today-command-copy`、`quest-lane`、`report-feed`、`report-action-card`、`report-card`、`report-content`、`report-time-grid`。其中部分可能由动态 class 生成，删除前仍需浏览器与运行时确认。

因为 `globals.css` 在 root layout 全局加载，Today、登录、设置、管理页、个人工作台和团队工作台都共享同一 selector 空间。当前不是“页面使用全局 token”，而是“页面实现细节也全部全局化”。

## 4. `app/actions.js` 审计

### 定量结果

- 1,823 行，75 个 exported Server Action，108 个函数/回调。
- 32 次 `teamAccess()`、81 次 `revalidatePath()`、77 次 `redirect()`、33 个 `catch (error)`。
- 8 次 `insertWorkspaceRow()`、3 次 `updateWorkspaceRow()`、14 次 `assertTeamIds()`。
- 最长函数：`seedDemoWorkspaceAction` 102 行、`uploadMaterialAction` 68 行、`createTeamTaskAction` 59 行、`updateTeamTaskAction` 50 行。

### 混合业务领域

1. Workspace onboarding/profile/demo（`143-527`）；
2. 本地 OPC 项目/任务/知识/Runner（`528-981`）；
3. 团队账号与成员设置（`982-1123`）；
4. 团队项目/任务/组织/协作（`1124-1575`）；
5. 报告与 AI settings（`1576-1705`）；
6. Delivery module（`1706-1823`）。

### 重复判断

- 重复最多的是 controller boilerplate：读取 FormData、`teamAccess`、ID 校验、try/catch → notice、revalidate、redirect。
- 项目里程碑/风险/决策/成员/Delivery action 的结构高度相似，但字段和权限语义不同。适合按 domain 分文件，**不适合做一个万能 CRUD factory**。
- 本地知识库的 “workspace 不得写 Vanya 本地知识” 边界在多个 action 重复出现，当前重复小且安全语义明确；不要为了减少几行而隐藏安全边界。

### Supabase 查询与权限结论

没有发现 `actions.js` 内到处手拼 Supabase URL/query。查询与写入主要复用 `insertWorkspaceRow`、`updateWorkspaceRow`、`updateTaskDetails` 等 backend adapter；权限主要在 `assertWorkspaceAccess`、RLS/RPC 与专用 backend 函数中。这里的问题是 **domain registry 过大和返回流程重复**，不是 75 套独立数据访问实现。

## B. Technical Debt 分级

### Critical

**0 项。** 当前没有证据表明必须停下 P1 验收或进行紧急大重写。Cross-workspace、权限和确认门槛有较强测试保护。

### High

1. `globals.css` 全局 cascade 与追加覆盖链。
2. `TeamWorkspace.js` 同时承载 Today、Projects、Review、Tools、Delivery 和 Task 编辑。
3. `page.js` 个人工作台 God Component 与 `review` 空页漂移。
4. UI 渲染/交互/响应式自动化保护缺失。
5. `actions.js` 75 个 action 的 domain 混装。
6. 个人/团队两套 Task/Project UI 长期并存。
7. `lib/opc.mjs`、`lib/feishu-team.mjs`、`lib/backend/supabase.mjs` 三个超大 service/module。

### Medium

1. timeline builder 双实现。
2. CSS token 不完整、raw spacing/radius/color 泛滥。
3. 3 个确认未引用组件与成组无使用 CSS。
4. `ManagementDashboard.js` 640 行、多个 panel 模板重复。
5. action catch/revalidate/redirect boilerplate。
6. 报告映射在 `feishu-team.mjs` 与 `reporting.mjs` 有重复片段。
7. API route `readJson` 等小型重复。

### Low

1. 未被外部导入的 export surface。
2. 少量只影响整洁度的 class 命名分叉。
3. Demo seed 的长字面量函数；长但低变更、低风险。

## C. Top 20 Technical Debt

影响级别：① 看起来不好但暂无实际影响；② 已增加开发成本；③ 已导致/正在导致 Bug 或 UI 回归；④ 必须立刻重构。

| # | 债务 | 级别 | 影响 | 证据与判断 |
|---:|---|---|---|---|
| 1 | 全局 CSS 单体与 override chain | High | ② | 7,239 行、255 个重复 selector、两套 root token。 |
| 2 | `TeamWorkspace.js` God File | High | ③ | 2,451 行、17 个组件、Today/Project/Review/Tools/Delivery 共存；历史生产 ReferenceError 发生在同一演化面。 |
| 3 | UI 没有真实渲染/交互回归测试 | High | ③ | 测试可全绿但生产仍发现 `canManageWorkflows` ReferenceError。 |
| 4 | `page.js` God Component | High | ② | `HomePage` 1,197 行，认证、数据派生、五个 view 和业务表单混在一起。 |
| 5 | 个人 `review` 导航/页面漂移 | High | ③ | 导航和 allowlist 接受 `review`，但没有对应 section。 |
| 6 | 个人/团队 Task UI 双轨 | High | ② | `TaskCard`、`TaskRow`、`TodayTaskRow` 三套任务表现和行为入口。 |
| 7 | 个人/团队 Project UI 双轨 | High | ② | `page.js` inline project card、`TeamWorkspace` projectCard、Management project card。 |
| 8 | `actions.js` domain registry 过大 | High | ② | 75 个 action、6 个业务域、13 个上游 importer。 |
| 9 | `lib/opc.mjs` 个人 OPC God Module | High | ② | 2,791 行，数据持久化、领域、知识、Runner、蒸馏、内容一起。 |
| 10 | `lib/feishu-team.mjs` 服务 God Module | High | ② | 1,855 行，消息解析、流程、报告、队列、投递、服务生命周期混合。 |
| 11 | `lib/backend/supabase.mjs` adapter 过宽 | High | ② | 1,669 行、17 个 importer；认证、成员、snapshot、通用 CRUD、评论同文件。 |
| 12 | CSS token 只覆盖少量属性 | Medium | ② | 203 种 literal color、34 种 spacing、21 种 radius；无 spacing token。 |
| 13 | timeline builder 重复 | Medium | ② | `app/page.js:373-440` 与 `TeamWorkspace.js:96-186` 有连续 10 行以上相同逻辑。 |
| 14 | `ManagementDashboard.js` panel 模板重复 | Medium | ② | 640 行；project/risk/review/member 卡片的 header/link/layout 重复。 |
| 15 | Action 返回流程重复 | Medium | ② | 81 revalidate、77 redirect、33 catch；修改 notice/return 语义需多点检查。 |
| 16 | CSS 高置信未使用 class 组 | Medium | ② | 至少 20 个 class 在 app/components/lib 无 literal 使用。 |
| 17 | 未使用组件 | Medium | ① | `GapCard`、`LevelBadge`、`ModuleCard` 无 importer。 |
| 18 | UI 测试主要是 source-string contract | Medium | ② | 能防某些标记丢失，不能验证 DOM、点击、dialog、focus、响应式和 cascade。 |
| 19 | 同类选择控件重复 JSX | Medium | ② | TeamWorkspace 中 member/project/department `<option>` 模板重复 5-8 次。 |
| 20 | 未使用 export surface | Low | ① | `requireSupabase`、部分 constants/role exports 等没有外部 importer；多数实现仍在内部使用。 |

**④ 必须立刻重构：0 项。** 需要立刻做的是继续保持变更范围受控；不要在缺少 UI 基线时再向 God Files 追加一轮大改。

## D. God Files

| 文件 | 判定 | 主要职责 | 实际风险 |
|---|---|---|---|
| `app/globals.css` | God Stylesheet | tokens、reset、所有页面、所有组件、所有断点、后续 hotfix | 改一处 selector 无法从文件边界判断影响页面。 |
| `components/TeamWorkspace.js` | God UI File | Today、Project、Review、Tools、Delivery、Task edit、comments、timeline | 当前生产 UI 的最大回归面。 |
| `app/page.js` | God Component | 路由、认证、数据编排、个人五页 UI | 本地/兼容面修改成本高；个人 Review 已漂移。 |
| `app/actions.js` | God Controller Registry | 75 个 server actions / 6 domains | 任何 domain 增量都扩大共享文件 diff。 |
| `lib/opc.mjs` | God Domain/Service | 本地数据、任务、项目、知识、Codex、蒸馏、内容 | 单元测试较强，但职责过宽。 |
| `lib/feishu-team.mjs` | God Integration Service | Feishu command、work/report flow、queue、delivery、service | 20% line coverage；未覆盖区集中在后半服务逻辑。 |
| `lib/backend/supabase.mjs` | Borderline God Adapter | Auth、Workspace、成员、Snapshot、CRUD、评论、通知 | 中央化是优点，但 17 个 importer 让改动爆炸半径大。 |
| `components/ManagementDashboard.js` | Borderline God UI | 指标、项目、风险、成员、结果、复盘、空态 | 仍有清晰单一页面域，暂不需要优先拆。 |

## E. Duplicate Code

重复程度最高 Top 20（exact/连续片段与语义重复混合排序）：

| # | 重复组 | 程度 / 位置 | 判断 |
|---:|---|---|---|
| 1 | `.workspace-shell` | 7 次：`globals.css:564,572,5666,6076,6528,6553,6625` | 明确 override chain。 |
| 2 | `.knowledge-grid` | 6 次 | 跨基础与多个断点重复 grid 规则。 |
| 3 | `.report-settings` | 6 次 | 新旧 report layout 与断点互相覆盖。 |
| 4 | `.member-detail-grid` | 6 次 | 多个 breakpoint 重复 grid-template。 |
| 5 | `.workspace-nav` | 5 次 | desktop、旧 responsive、新 theme、mobile 重复定义。 |
| 6 | `.workspace-nav .nav-links` | 5 次 | flex/grid/display/columns 多次改写。 |
| 7 | `.today-command-surface` | 5 次 | class 已无 literal 使用，但仍保留整组样式。 |
| 8 | `textarea` 基础规则 | 5 次 | min-height、font、radius 多次覆盖。 |
| 9 | management grid families | 4-5 次/类 | project/risk/review/member/result 的布局重复。 |
| 10 | `.card` / card family | 基础 selector 3 次，相关 selector 108 个 | 没有稳定 Card primitive，依赖 class 组合。 |
| 11 | `.button` / button family | 基础 selector 3 次，相关 selector 45 个 | 同上；大量原生 button 直接拼 class。 |
| 12 | Task presenters | `TaskCard` / `TaskRow` / `TodayTaskRow` | 部分差异必要，但共同 status/meta/actions 语义重复。 |
| 13 | Project presenters | 个人、团队、管理三套 card | 数据字段相近，布局和操作各自演进。 |
| 14 | Timeline builder | `page.js:373-440` / `TeamWorkspace.js:96-186` | 连续 10+ 行相同，日期与节点差异又容易漂移。 |
| 15 | Report item mapping | `feishu-team.mjs:1060` / `reporting.mjs:89` | 15 行连续相似，已有语义分叉风险。 |
| 16 | Action catch/notice/redirect | 至少 8 组 7+ 行 clone | controller boilerplate，不应抽成万能 CRUD。 |
| 17 | Member `<option>` 列表 | TeamWorkspace 内约 8 处 | 适合一个很小的 presentational helper，非新框架。 |
| 18 | Delivery action wrappers | `actions.js:1771-1823` 三组 10 行 clone | 可按 delivery domain 收口。 |
| 19 | API `readJson` | auth/team route 各 7 行 | 低风险重复，当前不值得优先抽象。 |
| 20 | Unavailable/error shell | Management/TeamWorkspace 7-14 行相似 | 纯展示重复，影响很低。 |

## F. Dead Code

### 确认未使用

- `components/GapCard.js`：无 importer。
- `components/LevelBadge.js`：无 importer。
- `components/ModuleCard.js`：无 importer。

### 高置信 CSS dead candidates

见 CSS 小节列出的 20 个 class。其中 `today-command-surface` 仍有 5 组 selector、从 `6194` 延伸到 `7206`，但 JSX 无 literal 使用，是典型“新版 UI 替换后旧样式未清理”。

### 未使用 export surface（不等于死实现）

静态 import graph 未发现外部 importer 的示例：`requireSupabase`、`MODULE_LABELS`、`WORK_TYPES/TASK_STATUSES/RESULT_STATUSES`、`readFeishuDirectory`、`FeishuCommandError`、`BUSINESS_ROLES/MORNING_PHASES`、`listWorkspaceIds`、`DEFAULT_WORKSPACE_TIME_ZONE`。其中不少符号仍在原文件内部使用，只是 `export` 多余；应先缩 export，再判断实现是否可删。

### 老版本 UI / 兼容代码

- `app/page.js` 的本地个人工作台不是完全 dead：Supabase 未启用时仍是实际运行路径，所以不能直接删除。
- 旧 `reports/ai` redirect 是已明确保留的兼容逻辑，不应算 dead code。
- `.legacy-*` 样式仍有 JSX 使用，用于历史任务结构化提示，也不能按名字删除。
- 真正可疑的是个人 `review` 入口没有实体页面，以及 CSS 中被新版 Today/Report layout 替代的整组 class。

## G. CSS Architecture Problems

当前 CSS 架构实际是：

```text
两套 :root token
        ↓
一个 globals.css 中的 reset + primitive class + page style + component style
        ↓
按提交时间继续追加 theme / responsive / hotfix override
        ↓
所有页面共享同一 cascade
```

主要问题：

1. token 只覆盖颜色、阴影、少量 radius，没有 spacing/type/layout scale；
2. primitive 与业务样式没有 layer 或文件边界；
3. 同一 selector 在不同设计阶段重复声明；
4. 响应式规则分散，720/960/1100 等断点对同一组件多次覆盖；
5. 页面级 class 全局生效，无法从 import 关系识别使用者；
6. dead CSS 没有工具或测试阻止继续增长。

## H. Component Architecture Problems

理想层级尚未稳定形成：

```text
Design Tokens（部分存在，但被 raw values 绕过）
  ↓
Primitive Components（FormDialog / PendingSubmitButton 少量存在）
  ↓
Business Components（部分存在）
  ↓
Page（仍内嵌大量 Business UI）
```

当前真实结构更接近：

```text
globals.css 全局 class soup
  ├─ 个人工作台：page.js 内嵌 Task / Project / Knowledge / Runs
  └─ 团队工作台：TeamWorkspace.js 内嵌 Today / Project / Review / Tools / Delivery
        ↓
少量共享叶子组件 + 一个集中 actions.js
        ↓
个人 JSON 服务 / 团队 Supabase 服务两套数据路径
```

优点是没有引入庞大 UI 框架，Server Component + 原生 form/action 的运行模型简单。问题是“简单运行模型”没有转化为清晰文件边界。

## 8. Change Risk

### 为什么改一个 UI 经常需要连续修改

1. JSX 与 CSS 没有同域边界：改 `TodayView` 后要在 7,239 行全局 CSS 中寻找并追加覆盖。
2. 同一业务对象有多套 presenter：Task 改动可能同时涉及 `TaskCard`、`TaskRow`、`TodayTaskRow`、Management link。
3. UI action 全部汇入 `actions.js`：字段变化会跨 Component → Action → backend → test。
4. 全局 state snapshot 被大组件广泛读取：字段改名/权限变化影响 TeamWorkspace 多个 view。
5. 自动化测试不执行 DOM/CSS：source-string 测试通过后仍需要生产浏览器才能发现真实渲染/ReferenceError。
6. CSS 后写覆盖已成为默认演进方式：一次修复容易只覆盖当前 viewport，再引出下一个 breakpoint 回归。

### 影响范围最大的文件

| 文件 | 依赖/历史证据 | 风险 |
|---|---|---|
| `globals.css` | 17 次历史变更；与 TeamWorkspace 共同变更 12 次、actions 12 次、page 7 次 | 最大 UI blast radius。 |
| `lib/backend/supabase.mjs` | 17 个 importer，19 次历史变更 | 权限/数据回归面最大，但测试相对强。 |
| `app/actions.js` | 13 个 importer，14 次历史变更 | server action contract 中枢。 |
| `components/TopNav.js` | 13 个 importer | IA/权限/移动端导航共享风险。 |
| `TeamWorkspace.js` | 2,451 行，19 次历史变更 | 当前生产工作台最大风险。 |
| `page.js` | fan-out 14，1,638 行 | 本地个人工作台与团队入口路由风险。 |

### 最容易引发回归的模块

1. Today / daily plan / task drawer；
2. TopNav + mobile bottom navigation；
3. Workspace role-dependent surfaces；
4. Report/Review/Workflow settings 的页面归属；
5. Task presenter 与 action 字段同步；
6. 登录/成员/设置页受 globals CSS 影响的响应式布局。

## 9. 测试覆盖

### 实测

- `npm test`：**116/116 PASS**。
- Node experimental coverage（仅统计实际被测试加载的文件）：line 65.41%、branch 71.02%、function 78.25%。
- `app/` 和 `components/` 没有进入执行覆盖表；这不是 0% 被隐藏，而是测试根本没有 import/render 这些 React 页面。

### 当前主要覆盖

| 类型 | 覆盖判断 | 证据 |
|---|---|---|
| 数据/领域逻辑 | 强 | Task、Today、协作、Review、AI parser、Runner、知识流程有大量直接测试。 |
| Backend/权限 | 中强 | Workspace isolation、RLS contract、成员权限、Supabase adapter 有测试；`supabase.mjs` line coverage 68.78%。 |
| Feishu | 不均衡 | 消息边界和幂等测试较多，但 `feishu-team.mjs` line coverage 20%，后半服务/队列路径大量未执行。 |
| UI 结构 | 弱 | 少量测试读取源码后匹配字符串，能防入口/字段被删。 |
| UI render | 无 | 没有 React render、DOM assertion、snapshot。 |
| Interaction | 无 | 没有 click/input/dialog/focus/navigation 的自动化测试。 |
| CSS / responsive | 无 | 没有 computed style、视觉 diff 或浏览器 viewport regression。 |

### 缺少 regression protection 的核心流程

1. 我的工作 Top 3、任务地图、Task Drawer 的真实 DOM 与交互；
2. collaborator picker 开合、选择、提交与刷新后状态；
3. 个人/团队导航每个 view 都有可见主体；
4. Owner/Admin/Boss/Manager/Member 不同角色下 UI 是否出现/隐藏；
5. FormDialog、Command Palette 的键盘、焦点和关闭行为；
6. 390/1024/1440 viewport 下 authenticated 页面布局；
7. globals CSS cascade 对登录、成员、设置、管理页的连带影响；
8. Feishu Worker 后半 queue/delivery/service 生命周期；
9. `actions.js` notice/redirect 与 UI 当前 view 的完整 round trip。

## I. Refactor Priority

| 优先级 | 范围 | 原因 | 现在是否做 |
|---|---|---|---|
| P0 | 不做大重写；继续守住权限/跨 Workspace/确认门槛 | 当前没有 Critical 架构故障 | 保持现状 |
| P1 | 为当前团队 Today/Task Drawer/Nav 建最小浏览器回归集 | 先建立可安全拆分的保护网 | 下一次大 UI 改动前 |
| P1 | 给 `globals.css` 建所有权清单，冻结文件尾追加 | 最大变更成本来源 | 下一次 UI 改动前 |
| P1 | 按现有函数边界拆 `TeamWorkspace` view 文件 | 当前生产 UI 最大 God File | 有测试后小步做 |
| P2 | 合并 timeline builder；收口共享 Task display model | 已有明确重复且语义会漂移 | P1 后 |
| P2 | 按 domain 拆 `actions.js`，保持原 export contract | 减少共享 diff，不改行为 | P1 后 |
| P2 | 拆个人 `page.js` 五个 Server Component | 个人兼容面维护成本高 | 团队面稳定后 |
| P3 | 拆 `opc/feishu/supabase` God Modules | 风险高，测试保护不均衡 | 只在相关功能再次变化时 |
| P3 | 清理 dead component/export/CSS | 收益主要是降噪 | 依赖图和浏览器确认后 |

## J. 推荐的重构顺序

以下是建议顺序，不是本轮实施计划：

1. **冻结行为基线**：为 Team Today、Task Drawer、TopNav、Review、登录/成员页各保留 390/1024/1440 的最小可运行验收；不改视觉。
2. **先拆 CSS 所有权，不改 selector**：将 token/base、navigation、team-today、projects、review/settings 按现有规则搬出；第一轮不改值、不重命名 class。
3. **拆 `TeamWorkspace.js` 的现成函数**：先搬 `TodayView`、`ProjectsView`、`SecondaryView`、`DeliveryModule`；不引入 context/store，不重写数据流。
4. **合并 timeline builder**：保留一个纯函数，并为个人/团队差异使用少量参数；这是最明确、最小的重复逻辑收口。
5. **收口 Task presenter 的共同显示语义**：只共享 status/meta/member/date 的纯展示，不强行把 Today compact row 和 Project expanded row 做成一个万能组件。
6. **按 domain 拆 actions 文件**：local-opc、team-work、reports、delivery、account；保留现有函数名和 action contract，避免一次性改所有调用方。
7. **再处理个人 `page.js`**：五个 view 变成 Server Components，并补齐/移除漂移的 Review 入口；不要同时重做个人/团队产品模型。
8. **最后清理 dead code 与 export surface**：先证明无运行时动态引用，再删除 3 个组件和无使用 CSS。
9. **仅在再次触碰时拆 backend God Modules**：优先按 Auth/Workspace Snapshot/Mutation、Feishu Message/Outbox/Service、OPC Task/Knowledge/Runner 的现有职责切缝；不做抽象层重写。

## 不建议做的事情

- 不引入新的 UI framework 或 state manager；当前问题不是缺库，而是边界缺失。
- 不创建万能 `CrudService`、万能 `Card` schema、万能 action factory。
- 不把 Server Components 为了“组件化”全部改成 client components/hooks。
- 不在同一 PR 同时拆文件、重命名 class、改视觉、改业务语义。
- 不把本地个人工作台当 dead code 整体删除；它仍是 Supabase disabled 模式的实际路径。

## 最终结论

当前仓库已经出现 **前端架构腐化**，但尚未达到“系统整体不可维护”的程度。最严重的是 UI/CSS 变更隔离失败：团队工作台、个人工作台和管理/设置页共享一个巨型 cascade，当前生产 UI 又集中在一个 2,451 行组件文件中。数据、权限和领域测试仍然是健康支撑，因此正确方向是 **先补 UI 回归保护，再沿现有函数边界小步拆分**，不是大规模重写。

Ponytail audit 结论：可以删/收口的主要是 dead CSS、3 个未使用组件、重复 timeline 与 controller boilerplate；潜在净减量约 **1,000-1,800 行 CSS/JS**，不需要新增依赖。这个数字是审计估算，不是已验证删除清单。
