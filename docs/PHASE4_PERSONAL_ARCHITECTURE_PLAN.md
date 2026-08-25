# Phase 4 — Personal Workspace Architecture Stabilization

日期：2026-08-24

基线：`6c9b5fda9171e604615af462efd15352043d0c4c`

**PHASE 4 STATUS: `CLOSED / PASS`（2026-08-25）**

正式Closure Audit见`docs/CODE_HEALTH_AUDIT_PHASE4.md`。Final Health Score为`70/100`；HomePage God Component、Personal View/shared leaf边界与project timeline domain ownership均已验收，architecture closure blocker为0。Visual Redesign为`CONDITIONAL READY`，唯一supporting prerequisite是在首次视觉实现/snapshot更新前提交test-only deterministic visual clock。本Closure不授权自动开始Phase 5。

原则：每一阶段只处理一个已确认边界；保持现有业务语义、数据编排、DOM、className 与 CSS，不把产品修复和架构搬迁混在同一阶段。

## 4.0 — Personal Review structural fix

**Status: COMPLETED / PASS（2026-08-24）**

为合法但空白的 Personal `view=review` 增加独立 Server Component，直接复用 `buildDailyReview` / `buildWeeklyReview` 的只读结果。页面仅包含工作证据说明、今日复盘与本周复盘；没有新增提交、编辑、AI 建议、知识复核或团队报告流程。

保护：Personal Review `390×844`、`1024×768`、`1440×900` 三张视觉基线，Personal fixture 纯函数兼容性测试，以及现有 browser/visual runtime、overflow、Task Drawer pointer-click 门禁。

## 4.1 — Personal Content / Runs extraction

**Status: COMPLETED / PASS（2026-08-24）**

将 Personal `view=content` 与 `view=runs` 的现有 JSX 按原 section 边界机械移动到独立 Server Components。HomePage 继续负责 routing、数据读取、派生 href 与 WorkspaceTools orchestration；Content / Runs 只接收实际渲染所需 props。DOM、className、文案、href、action、hidden 行为和 Codex run lifecycle 均未改变。

保护：保留全部 38 张 PNG 与 6 份 computed-style contract，不更新 snapshot；强化 Personal Content / Runs 在 390/1440 的 heading 与主体可见性断言。实现未创建 client boundary、shared framework、dependency hub 或 generic View abstraction。

## 4.2A — Today extraction contract audit

**Status: COMPLETED / READY FOR EXTRACTION（2026-08-24）**

只读 contract audit 详见 `docs/PHASE4_TODAY_EXTRACTION_AUDIT.md`。结论：Hero 与 `#today` 应由单一 `PersonalTodayView` 同时拥有；HomePage 保留 data loading、routing、derived state 与 href construction。`TaskCard`、`NewTaskDialog`、`EmptyState` 必须先/同步机械移动为明确 leaf，不能让新 View 反向 import `app/page.js`。

## 4.2B — Personal Today extraction

**Status: COMPLETED / PASS（2026-08-24）**

按 4.2A 固定边界，将 Personal Hero 与 `#today` 作为两个 sibling root 机械移动到单一 Server Component `PersonalTodayView`；HomePage 继续保留 data loading、routing、derived state、calendar/timeline 和全部 `opcHref` construction。同时将 Today/Projects 共用的 `PersonalTaskCard`、`NewTaskDialog`、`EmptyState` 移入明确 leaf 文件，没有建立 shared hub、Context、barrel 或 generic component。

`app/page.js` 从 `1,514` 行降至 `1,164` 行。Hero + Today 的 87 个原生元素、46 个 className 属性、14 个 Link、8 个 aria 与两个独立 hidden root 的顺序保持一致；TaskCard、NewTaskDialog、EmptyState 的函数体在仅归一化组件名与两处显式 href 注入后逐字等价。Personal Today 390/1024/1440 与 Personal Projects 390/1440 的 38 张 PNG 保持 diff 0，6 份 computed-style contract、dialog 真实开关、compact/full TaskCard runtime assertions 和全量门禁均通过。

Phase 4.3 重新评估：Projects 仍是下一项合理候选，但它包含 Project lifecycle、timeline、dependency、closeout 与完整 TaskCard consumer，必须先做独立 contract audit 并另行批准。4.2B 没有产生阻塞，也不授权直接开始 4.3。

## 4.3A — Projects extraction contract audit

**Status: COMPLETED / READY FOR EXTRACTION（2026-08-24）**

只读 contract audit 详见 `docs/PHASE4_PROJECTS_EXTRACTION_AUDIT.md`。准确边界为 `app/page.js:475–716` 的完整 Projects section。Phase 4.2B 的 `PersonalTaskCard`、`NewTaskDialog`、`EmptyState` 已消除 reverse dependency blocker；推荐 4.3B 只新增一个 `PersonalProjectsView`，不再创建 shared leaf。

HomePage 必须继续拥有 project scope/selection、selected-content new-task defaults、dependency analysis、timeline/suggestion construction 与全部 direct `opcHref` construction。当前 closing/done/archived、retrospective 和 date-conflict suggestion 缺少 deterministic browser fixture coverage，属于 High Risk static-contract surface，但没有发现需要修改行为才能搬迁的 blocker。

## 4.3B — Projects extraction

**Status: COMPLETED / PASS（2026-08-25）**

沿 4.3A 固定边界，将完整 Personal Projects section 机械移动到单一 Server Component `PersonalProjectsView`。HomePage 继续拥有 project scope/selection、new-task defaults、dependency analysis、timeline/suggestions、backend loading 与五类 direct href map；View 直接复用既有 leaf 和六个 Server Action，没有新增 client boundary、shared hub 或 generic abstraction。

`app/page.js` 从 `1,164` 行降至 `954` 行。Projects 的 126 个原生元素、53 个 className、7 个 direct action occurrence、12 个 hidden input、3 个 aria 与 closing/done/archived、retrospective、date-conflict branch contract 均保持。Personal Projects 390/1440 增加 active/waiting path、Create Project/NewTask dialog 真实开关和 proposed-run href 断言；38 张 PNG 未更新且 diff 0。

Phase 4.4 Knowledge extraction 仍是下一项可审计候选，但本轮没有开始，也不授权直接实施。应先重新核对 Knowledge 的 data/href/action 边界和现有 runtime coverage。

## 4.4A — Knowledge extraction contract audit

**Status: COMPLETED / READY FOR EXTRACTION（2026-08-25）**

只读 contract audit 详见 `docs/PHASE4_KNOWLEDGE_EXTRACTION_AUDIT.md`。准确边界为 `app/page.js:516–939` 的完整 Knowledge root，覆盖 overview、organize、distill、review及 local/workspace两套知识语义。结论为单一 `PersonalKnowledgeView`，`NEW REQUIRED SHARED LEAVES: NONE`。

Knowledge 有 11 个 direct action occurrence、9 个 unique actions和18个 Link occurrence；batch apply、document confirm/revise、question answer、intake promote、workspace update及 local/workspace split均为 High Risk static-contract surface。当前 visual fixture只覆盖 local overview，因此 4.4B 必须以静态 branch comparison保护其余路径，禁止提交任何知识写操作或新增 snapshot。

Phase 4.4B 需要独立批准；本轮未执行 extraction。

## 4.4B — Personal Knowledge extraction

**Status: COMPLETED / PASS（2026-08-25）**

按 4.4A 固定边界，将完整 Personal Knowledge root机械移动到单一 Server Component `PersonalKnowledgeView`。HomePage继续拥有 searchParams、knowledge/review/document mode validation、workspace/data loading、active batch、locked-source/available-intake derivation和全部 direct href construction；View只消费 bounded domain groups。

`app/page.js` 从 `954` 行降至 `540` 行。Knowledge的 230 个 native elements、114 个 className、18 个 Link、11/9 action contract、全部 form fields/hidden values和 local/workspace条件保持；Knowledge-only `documentReviewGroup` 与 validated-state display filtering作为 file-local pure logic原样移动。单条 intake promote 的 pre-existing workspace latent mismatch明确保留，未修复。

Personal Knowledge 390/1440 增加 heading、overview、action grid、inventory、confirmed module count和四个 exact href只读断言；不提交任何 action，38 张 PNG与6个 computed contract保持 diff 0。

Phase 4.5 重新评估：HomePage当前已主要承担 loading、routing、business derivation、href construction和 View dispatch。没有需要立即抽取的产品 UI大块；Phase 4.5 不应直接做 generic orchestration framework。若继续，应先做独立 closure/ownership audit，再决定是否存在一个可量化的 bounded cleanup。本轮未开始。

## 4.5A — HomePage orchestration ownership & closure audit

**Status: COMPLETED / `BOUNDED CLEANUP RECOMMENDED`（2026-08-25）**

只读审计详见 `docs/PHASE4_ORCHESTRATION_AUDIT.md`。`app/page.js` 当前 540 行，HomePage 已是 team/personal route、data/derived state、href/props 与 View dispatch 的 composition root，不再是业务 UI God Component；Page imports全部有消费者，View→Page reverse import和 circular dependency均为 0。

唯一推荐的 4.5B 是把 `dateKey/dateFromKey/buildProjectTimeline` 封闭 cluster机械移动到 `lib/projectTimeline.mjs`，增加固定 reference date 的直接纯函数单测，并删除从初始提交起就等价于常量 30 的 dead ternary。不得借此抽 view-model、Context、registry、shared framework，或改变 hidden View DOM contract。

Phase 4 architecture closure 当前只有这 1 个 bounded candidate；产品 release blocker为 0。Visual harness 的日期 portability和 workspace single-intake promote mismatch明确延期为 known debt，不与 4.5B混做。本轮未修改产品源码、测试、CSS、fixture或snapshot，未执行 4.5B，也未执行正式 Closure Audit。

## 4.5B — Project Timeline domain helper extraction

**Status: COMPLETED / PASS（2026-08-25）**

将 `dateKey`、`dateFromKey`、`buildProjectTimeline` 作为完整 cluster 从 `app/page.js` 机械移动到 `lib/projectTimeline.mjs`。Builder 保持原 inputs/outputs、30 天窗口、local-time noon、offset/clamp、progress、overdue、task bar/conflict和 node语义，仅在末尾新增可选 `referenceDate = new Date()`；内部先复制 `new Date(referenceDate)`，不修改调用方对象。HomePage继续不传 reference date，并把 initial commit起一直恒等的 `currentView === "today" ? 30 : 30` 明确为 `30`。

新增 `tests/projectTimeline.test.mjs` 三个固定日期 pure-function tests，覆盖 window/today marker/custom length、reference不变性、50% project/task progress、active/done overdue、task bar范围、dependency conflict、Today累计 due task和非 Today exact due task。`npm test`从117增至120且全绿；build、15/15 browser、38 PNG/6 computed visual gate均保持PASS，snapshot update为NONE。

`app/page.js`从540行降至461行；新 module 81行。静态函数体比较显示两个 date helper逐字一致，builder除 export/referenceDate API和 todayDate来源外无算法差异。`lib/projectTimeline.mjs → app/page.js` reverse import为0，完整 `app/components/lib` import graph circular dependency为0；new dependency/client boundary/generic date abstraction均为0。

Phase 4.5A记录的唯一 architecture closure blocker现为 `RESOLVED`。当前状态为 `READY FOR PHASE 4 CLOSURE AUDIT`；本轮没有执行正式 Closure Audit。Visual clock portability、single-intake workspace mismatch和既有 dead code继续是明确延期的 known debt。

## 后续建议顺序

| Phase | 范围 | 状态 |
|---|---|---|
| 4.1 | Content / Runs extraction | COMPLETED / PASS |
| 4.2A | Today extraction contract audit | COMPLETED / READY FOR EXTRACTION |
| 4.2B | Today extraction | COMPLETED / PASS |
| 4.3A | Projects extraction contract audit | COMPLETED / READY FOR EXTRACTION |
| 4.3B | Projects extraction | COMPLETED / PASS |
| 4.4A | Knowledge extraction contract audit | COMPLETED / READY FOR EXTRACTION |
| 4.4B | Knowledge extraction | COMPLETED / PASS |
| 4.5A | HomePage orchestration ownership audit | COMPLETED / BOUNDED CLEANUP RECOMMENDED |
| 4.5B | Timeline derivation bounded cleanup | COMPLETED / PASS |

Phase 4.5B 已完成独立批准与验收。下一步只能是另行批准的正式 Phase 4 Closure Audit；不得自动清理其他 dead code、修改 visual clock、修 intake mismatch，或开始新的产品重构。

Phase 4 Closure Audit现已完成并判定`CLOSED / PASS`。后续不得继续以Phase 4名义做cleanup；任何Phase 5.0视觉方向审计、visual clock prerequisite、RC deployment或main PR均需单独批准。

## 固定门禁

1. 不修改 CSS、className、视觉设计、业务逻辑、数据模型、Server Action 或 Migration。
2. `npm test`、`npm run build`、`npm run test:browser`、`npm run test:visual` 全部 PASS。
3. 旧视觉基线不得更新；任何未知 diff、runtime error 或 horizontal overflow 都先停止并定位。
4. 每阶段单独批准、单独 commit；本计划不授权自动执行 4.1–4.5。
