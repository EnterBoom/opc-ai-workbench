# Phase 4 — Personal Workspace Architecture Stabilization

日期：2026-08-24

基线：`6c9b5fda9171e604615af462efd15352043d0c4c`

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

**Status: READY / NOT STARTED**

推荐边界与 props/href/DOM contract 已固定。本轮未执行 4.2B；后续仍需独立批准，并以 38 张 PNG diff 0、三档 Personal Today runtime assertions 和现有全量门禁作为验收。

## 后续建议顺序

| Phase | 范围 | 状态 |
|---|---|---|
| 4.1 | Content / Runs extraction | COMPLETED / PASS |
| 4.2A | Today extraction contract audit | COMPLETED / READY FOR EXTRACTION |
| 4.2B | Today extraction | READY / NOT STARTED |
| 4.3 | Projects extraction | NOT STARTED |
| 4.4 | Knowledge extraction | NOT STARTED |
| 4.5 | Personal orchestration cleanup | NOT STARTED |

后续阶段开始前必须重新核对 `app/page.js` 的实际依赖边界。不得为了减少文件行数提前抽 generic View、Context、state manager 或 shared framework；只有独立验收通过后才能进入下一阶段。

## 固定门禁

1. 不修改 CSS、className、视觉设计、业务逻辑、数据模型、Server Action 或 Migration。
2. `npm test`、`npm run build`、`npm run test:browser`、`npm run test:visual` 全部 PASS。
3. 旧视觉基线不得更新；任何未知 diff、runtime error 或 horizontal overflow 都先停止并定位。
4. 每阶段单独批准、单独 commit；本计划不授权自动执行 4.1–4.5。
