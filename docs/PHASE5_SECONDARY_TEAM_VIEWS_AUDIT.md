# Phase 5.4A — Review / Tools / Secondary Team Views V5 Migration Contract Audit

日期：2026-08-26  
Branch：`codex/opc-visual-system-v5`  
Base / audited HEAD：`5e2cfee90a25ee00bd19e909a53c5a665a6d49b4`  
Primary direction：`Precision Work OS`  
Audit mode：`DOCS-ONLY / READ-ONLY`

## 1. Verdict

`PHASE 5.4A VERDICT: READY / IMPLEMENTATION SPLIT REQUIRED`

五个页面都已有清楚的产品边界，但Review与其余页面不是同一种迁移：

- Review同时承载derived review、正式提交记录和AI成长建议，存在真实authority hierarchy；当前还跨Globals、Light OS、IA三层取winner，并有1个`!important`。
- Tools、Knowledge、Runs、Content结构简单，除Content需要一个唯一root class外，优先可由Team-root scoped CSS完成。
- 因此不建议一次提交五页。`5.4B`只迁Review；`5.4C`再迁Tools与三个secondary compatibility view。

这不是五页统一模板工程。共同语言只限定typography、spacing、divider、V5 token、surface discipline和action hierarchy。

## 2. Scope and freeze

本审计读取但未修改：

- `components/team-workspace/ReviewView.js`
- `components/team-workspace/ToolsView.js`
- `components/team-workspace/ContentView.js`
- `components/team-workspace/KnowledgeView.js`
- `components/team-workspace/RunsView.js`
- 全部CSS、tests、snapshots、fixture、actions、backend、database和Migration

未来实现继续冻结：

| View | Frozen data / behavior |
|---|---|
| Review | `buildDailyReview(state)`、`buildWeeklyReview(state)`、growth run filter、`workReports`按`periodEnd`倒序、report type label、全部summary/blocker/next/evidence/completed/recurring blocker/report/revision/growth evidence字段 |
| Tools | 两个Sales Assistant env、configured必须同时具备URL与signing secret、`canManageWorkflows`、`canViewManagement`、六类入口href、active/waiting project filter、Sales Assistant API URL |
| Knowledge | `state.knowledge`顺序、visibility/title/status、team/private presentation semantics |
| Runs | `state.runs`顺序、status、`taskId → task.title` lookup、summary、run ID |
| Content | 团队Workspace不读取或共享个人内容素材；CTA copy与`/?view=content`保持 |

不得增加search、filter、editor、upload、AI query、Runner execution/retry/detail/log viewer或团队Content功能。

## 3. Current DOM inventory

### 3.1 Review — 137 source lines

```text
section.workspace-section
├─ div.section-heading
│  └─ div
│     ├─ div.eyebrow "工作证据"
│     ├─ h2 "复盘与成长轨迹"
│     └─ p.section-note
└─ div.team-today-grid
   ├─ section.card.dashboard-focus-panel
   │  ├─ div.dashboard-panel-heading
   │  │  ├─ div > span.panel-index + h2 Daily/date
   │  │  └─ span evidence count
   │  └─ div.review-body
   │     ├─ p summary
   │     ├─ conditional p blockers
   │     ├─ conditional p next actions
   │     └─ ul > li evidence[] OR p.empty-state
   ├─ section.card.dashboard-focus-panel
   │  ├─ heading with Weekly/range/event count
   │  └─ div.review-body > summary + conditional completed/blockers
   ├─ section.card.dashboard-focus-panel.review-history-panel
   │  ├─ heading with record count
   │  └─ div.report-history-list
   │     └─ article[]
   │        ├─ div > span.status-pill + strong type/member
   │        ├─ time period
   │        ├─ pre content
   │        └─ optional small revision count
   │        OR p.empty-state
   └─ section.card.dashboard-focus-panel.review-growth-panel
      ├─ heading with growth count
      └─ div.growth-track-list
         └─ article.growth-track-item[]
            ├─ div > span date + h3 subject
            ├─ p summary
            └─ optional small evidence count
            OR p.empty-state
```

Deterministic populated fixture：4 section、2 article、1 list、1 lifecycle status、4 panel index、0 link。Daily evidence 2、Weekly event 1、submitted report 1、growth run 1。

### 3.2 Tools — 101 source lines

```text
section.workspace-section
├─ div.section-heading.workspace-page-heading
│  └─ eyebrow + h1 + section-note
├─ div.tool-shortcuts
│  ├─ conditional Link.tool-shortcut Management
│  ├─ Link.tool-shortcut Members
│  ├─ Link.tool-shortcut Integrations
│  ├─ conditional Link.tool-shortcut Workflows
│  ├─ Link.tool-shortcut Knowledge
│  └─ Link.tool-shortcut Runs
└─ article.card.tool-library-card
   ├─ div > span.tool-kicker + h2 + p
   └─ div.tool-project-links
      ├─ configured: Link.button per active/waiting Project
      └─ not configured: span.notice.notice-warning
```

Owner fixture：6 internal links、1 external-capability article、1 configuration warning。Member fixture隐藏Management与Workflows，仅4个shortcut。当前fixture未配置Sales Assistant，所以没有真实外部launch link；source contract保留该branch。

### 3.3 Content — 20 source lines

```text
section.workspace-section
└─ div.section-heading
   ├─ div > eyebrow + h2 + section-note
   └─ Link.button.ghost href="/?view=content"
```

它是product boundary state，不是error、empty dashboard或landing page。

### 3.4 Knowledge — 30 source lines

```text
section.workspace-section
├─ div.section-heading > eyebrow + h2 + section-note
└─ div.knowledge-grid
   ├─ article.knowledge-card[]
   │  ├─ span visibility
   │  └─ div > h3 title + p status
   └─ p.empty-state
```

Fixture有1个team-visible knowledge item；0 link、0 action、0 lifecycle status pill。

### 3.5 Runs — 37 source lines

```text
section.workspace-section
├─ div.section-heading > eyebrow + h2 + section-note
└─ div.run-list
   ├─ article.card.run-card#team-run-{id}[]
   │  ├─ span.status-pill.status-{status}
   │  ├─ h3 task title fallback "团队任务"
   │  └─ p summary fallback "暂无摘要"
   └─ p.empty-state
```

Fixture有1个accepted growth run；run ID、status、task lookup和summary均正常渲染。

## 4. Target models

### Review — EVIDENCE READING SURFACE

保持现DOM顺序：Page Identity → Daily → Weekly → Submitted History → Growth。目标不是重排业务内容，而是重建authority：

1. observed evidence与正式submitted record；
2. daily/weekly derived synthesis；
3. AI growth suggestion。

Daily是CURRENT EVIDENCE SUMMARY，应最易扫描；Weekly是PERIODIC SYNTHESIS；History是AUDIT TRAIL，以chronological document rows呈现；Growth是evidence-backed annotation，不使用AI gradient、sparkle或hero card。

关键发现：源码有4个`card dashboard-focus-panel` class，但runtime并非4张完整Card。IA已把4个外层全部flatten为divider section；当前唯一完整圆角边界反而落在`.growth-track-item`。因此问题不是简单“4→1计数”，而是AI建议成为唯一完整Card，视觉权力高于正式记录。

Target：Review body full-outline `0`、rounded structural `0`、shadow `0`；Daily可用subtle background/measure形成primary evidence surface，但不做完整Card。History保持document rows，Growth保持plain annotation rows。

### Tools — UTILITY LAUNCHER

六个shortcut改为compact command/utility rows：目的地、secondary description、明确affordance。Sales Assistant独立为EXTERNAL CAPABILITY，保留数据边界说明和configured warning。Navigation Utility、External Launch、Configuration State不得共享同一primary button语言。

Target：六个shortcut full-outline `6→0`；整个Tools body `7/7/1 → 1/1/0`（full-outline/rounded/shadow），唯一边界保留给external capability section。

### Knowledge — RESOURCE INDEX

每条knowledge是document/resource row；visibility是VISIBILITY metadata，不是Task lifecycle。保留title/status/顺序，不加search/filter/editor。

Target：`0/0/0 → 0/0/0`；由row spacing/divider强化索引语义，不制造Card。

### Runs — EXECUTION TRACE / LOG

每条run是execution record；status仍是STATUS，但必须compact，不能在mobile扩成整条绿色横条。保留ID/task lookup/summary。

Target：fixture `1/1/0 → 0/0/0`；多条run通过divider形成trace list。

### Content — PRODUCT BOUNDARY STATE

只解释团队为何不承载个人Content并提供返回入口。不是营销Hero、错误或空数据Card。

Target：`0/0/0 → 0/0/0`，保持一个克制说明与一个secondary/tertiary CTA。

## 5. Card Soup baseline

计数口径：只计各View body中的structural `section/article/link/div`；四边都有可见border为full-outline，任一corner radius>0为rounded，`box-shadow != none`为shadow；control、scope banner与Bottom Nav不计。三档fixture结果一致：

| View | 1440 current | 1024 current | 390 current | Max nested outline depth | Target |
|---|---:|---:|---:|---:|---:|
| Review | `1 / 1 / 0` | `1 / 1 / 0` | `1 / 1 / 0` | 1 | `0 / 0 / 0` |
| Tools | `7 / 7 / 1` | `7 / 7 / 1` | `7 / 7 / 1` | 1 | `1 / 1 / 0` |
| Knowledge | `0 / 0 / 0` | `0 / 0 / 0` | `0 / 0 / 0` | 0 | `0 / 0 / 0` |
| Runs | `1 / 1 / 0` | `1 / 1 / 0` | `1 / 1 / 0` | 1 | `0 / 0 / 0` |
| Content | `0 / 0 / 0` | `0 / 0 / 0` | `0 / 0 / 0` | 0 | `0 / 0 / 0` |

Semantic surface分类：Review report status=STATUS；Run status=STATUS；Knowledge visibility=VISIBILITY；Tools warning=CONFIGURATION STATE；panel counts=COUNT；Growth=DERIVED EVIDENCE。不能统一套status-pill。

## 6. CSS ownership and winner audit

当前加载顺序：Foundation → Globals → Light OS → Company Pilot → IA → V5 Tokens → Team Shell → Team Today → Team Projects → Task Overlay。

当前五个secondary View没有独立V5 owner。候选class family的静态owner规模如下（`rules / selector arms / declarations`；数字包含同名shared consumer，不能直接作为删除数量）：

| View family | Globals | Light OS | Company Pilot | IA | Current V5 |
|---|---:|---:|---:|---:|---:|
| Review | `11/15/23` | `14/20/27` | 0 | `14/29/34` + 1 `!important` | 0（Projects中的限定heading rule不匹配Review） |
| Tools | 0 | `5/6/15` | `8/11/20` | 0 | 0 |
| Knowledge | `12/15/26` | `1/3/1` | 0 | 0 | 0 |
| Runs | `4/6/9` | `1/3/1` | 0 | 0 | 0 |
| Content heading/note | `8/10/21` | `4/6/7` | 0 | 0 | 0 |

### Current winner chains

- Review outer panel：Globals `.card` shadow/border → Light `.card` removes shadow → IA `.team-today-grid > .dashboard-focus-panel` removes full border/radius/background and leaves bottom divider。
- Review History：IA `report-history-list` owns row grid; 720 media collapses it。`.review-history-panel,.review-growth-panel` uses the only relevant `!important`。
- Growth：Light `.growth-track-item` still owns the only full card boundary; class is shared byManagement。
- Tools shortcuts：Light owns 3-column cards and collapses them to 1 column at `<=1100`。
- Tools external：Company Pilot owns flex layout, gradient and the only shadow；`<=900` stacks it。
- Knowledge：Globals owns 8→4→2 grid and item presentation；same classes are used byPersonal Knowledge。
- Runs：Globals owns list/card；Light shared `.card` removes shadow；same classes are used byPersonal Runs。
- Content：Globals/Light shared heading/note/button owners；no Content-specific selector exists。

## 7. Legacy retirement plan

### 5.4B — Review

- Same commit retire Team-only IA arms for `.review-history-panel`, `.review-growth-panel` and Team-only `.report-history-list` rules; split mixed Workflow selector lists rather than deleting Workflow owners。
- Keep `.team-today-grid`, `.dashboard-focus-panel`, `.dashboard-panel-heading`, `.review-body` legacy rules because Personal Today/Review and Management still consume them。Team Review gets a bounded `.team-workspace-app` V5 winner；retirement point is Phase 5.5 Personal Review/Today or the relevant owner migration。
- Keep `.growth-track-item` legacy owner because Management consumes it；Team Review overrides only under `.team-workspace-app`。Future retirement point is Management migration in Phase 5.6。
- Eliminate the current Review `!important`; new V5 file must use none。

### 5.4C — Tools / Knowledge / Runs / Content

- Retire Team-only `.tool-shortcuts`, `.tool-shortcut`, `.tool-library-card`, `.tool-project-links` arms from Light OS/Company Pilot in the same commit；split mixed `.report-action-card` rules。
- Keep shared `.tool-kicker` because Projects Delivery still consumes it；Team Tools gets a root-scoped winner。
- Keep `.knowledge-grid/.knowledge-card` globally for Personal Knowledge；future retirement point Phase 5.5 Personal Knowledge。
- Keep `.run-list/.run-card` globally for Personal Runs；future retirement point Phase 5.5 Personal Runs。
- Keep shared `.section-heading/.section-note/.button` owners；Content gets a unique Team-root scoped boundary class。

No legacy global removal may affect Personal/Management/Settings. No old Team-only owner plus permanent stronger V5 duplicate chain is acceptable。

## 8. JSX classification

| View | Classification | Exact permitted presentation change |
|---|---|---|
| Review | `BOUNDED PRESENTATION JSX` | Add a Review workspace class and stable Daily/Weekly section classes to existing nodes; no new state, no reorder, no report move/delete, no algorithm change |
| Tools | `CSS ONLY` | Existing unique classes already separate utility group and external capability |
| Knowledge | `CSS ONLY` | Existing `.knowledge-grid/.knowledge-card` can be safely bounded by `.team-workspace-app` |
| Runs | `CSS ONLY` | Existing `.run-list/.run-card` can be safely bounded by `.team-workspace-app` |
| Content | `BOUNDED PRESENTATION JSX` | Add one unique boundary class to the existing root section so styling cannot leak to other `.workspace-section` consumers |

不要创建`GenericSecondaryPage`、`UniversalList`、generic Card、Context、registry或component schema。默认不抽新组件。

## 9. Responsive contract

### 1440

- Review：Daily/Weekly可保持两列，但Daily必须先读；History与Growth连续全宽；AI不升层。
- Tools：utility rows有适中密度，不保留3×2 marketing tile wall。
- Knowledge/Runs：行式扫描；Content保持短boundary。

### 1024

Runtime已检查五页，canvas 764px、overflow 0。目标不得把Tools简单降为六张单列大Card；Review不得把report正文挤成窄列；Knowledge/Run保持可扫读。

### 390

- Review保持Daily → Weekly → History → Growth纵向顺序。
- Tools使用compact utility rows；外部工具独立。
- Knowledge/Run为resource/trace rows。
- Content说明与CTA自然换行。
- Bottom Nav不得遮挡内容，horizontal overflow必须为0。

## 10. Snapshot contract

Current repository：54 PNG、6 computed JSON。

已有Team secondary PNG：

- Review：`review-mobile-390.png`、`review-desktop-1440.png`
- Tools：`tools-mobile-390.png`、`tools-desktop-1440.png`
- Content / Knowledge / Runs：0 Team PNG
- 五页均无1024 direct PNG

### Direct targets

- 5.4B只允许更新Review 390/1440两张；其余52张existing PNG必须diff 0。
- 5.4C只允许更新Tools 390/1440两张，并新增下面批准的有限baseline；其余52张existing PNG必须diff 0。

### New snapshots recommended for 5.4C

- Knowledge 390 + 1440：2张，保护独立resource-index pattern。
- Runs 390 + 1440：2张，保护独立execution-trace pattern。
- Content 390：1张，保护boundary copy/CTA mobile composition；desktop结构过于简单，由browser + computed覆盖，不增加第二张。

合计建议新增5张，不新增1024 PNG。1024由browser render/overflow和三档computed保护。

严禁更新Today、Projects、Task Drawer、Dialogs、Personal、Management、Settings、Login、Members或Integrations baseline。

## 11. Computed-style targets

保留当前6份contract。只在现有三份Team viewport JSON增加有限keys：

| Key | Selector role | Guard properties |
|---|---|---|
| `reviewWorkspace` | Review owner/root | display、grid-template-columns、gap、border-top-width、overflow |
| `reviewPrimary` | Daily evidence surface | padding、border widths、border-radius、background、font-size |
| `reviewHistory` | submitted record row | display、grid-template-columns、padding、border-bottom-width |
| `toolsWorkspace` | shortcut group | display、grid-template-columns、gap |
| `toolShortcut` | one utility row | display、padding、border widths、border-radius、background、font-size |
| `toolExternal` | external capability section | display、padding、border-radius、background、box-shadow |
| `knowledgeRow` | one resource row | display、padding、border-bottom-width、border-radius、background、font-size |
| `runRow` | one trace row | display、padding、border-bottom-width、border-radius、background、font-size |
| `contentBoundary` | product boundary root | display、padding、max-width、border widths、border-radius、background |

不记录全部computed属性，不创建巨型secondary snapshot。

## 12. Runtime coverage audit

| View | Visual PNG | Browser render | Pointer/action | Computed current | Gap |
|---|---|---|---|---|---|
| Review | 390/1440 | TopNav三档render/heading | Read-only，无action | 0 | 缺Review-specific computed；无1024 PNG但runtime已审计 |
| Tools | 390/1440 | 三档render；Owner/Member visibility | 未click utility/external；只验证Management/Workflow可见性 | 0 | href与四类permission/config branch需静态+browser contract |
| Knowledge | 0 | 无repository browser case | 无action | 0 | 需390/1440 PNG + render/content assertion |
| Runs | 0 | 无repository browser case | 无action | 0 | 需390/1440 PNG + ID/status/task lookup assertion |
| Content | 0 | 无repository browser case | CTA未click/href未assert | 0 | 需390 PNG + boundary copy/href assertion |

本审计用deterministic fixture只读打开五页并核对390/1024/1440：pageerror/console/ReferenceError/horizontal overflow均0。该人工证据不替代未来repository-owned regression test。

Tools不要真实跳转外部Sales Assistant；只保护href、configured warning和permission visibility。

## 13. Implementation split and exact file plan

### Phase 5.4B — Review only

Expected files：

```text
components/team-workspace/ReviewView.js        # presentation class additions only
app/styles/v5/team-review.css                  # new Review owner
app/styles/work-os-ia-overrides.css            # exact Team-only Review retirement/splits
app/layout.js                                  # import after team-projects.css, before task-overlay.css
tests/browser/frontend-stabilization.spec.mjs  # Review render/content contract only
tests/visual/visual-baseline.visual.spec.mjs   # Review computed guards only
tests/visual/__snapshots__/review-*.png         # only two direct intentional updates
tests/visual/__snapshots__/computed-styles-*.json
docs/...
```

`team-review.css` selectors必须100%以`.team-workspace-app`开头；bare/`!important`/`:has()`/route selector/new token均0。

### Phase 5.4C — Tools + Knowledge + Runs + Content

Expected files：

```text
components/team-workspace/ContentView.js       # one presentation root class only
app/styles/v5/team-secondary.css               # Tools/Knowledge/Runs/Content grouped by owner
app/styles/light-operating-system.css           # exact Team-only Tools retirement/splits
app/styles/company-pilot.css                    # exact Team-only Tools retirement/splits
app/layout.js                                   # import after team-review.css, before task-overlay.css
tests/browser/frontend-stabilization.spec.mjs
tests/visual/visual-baseline.visual.spec.mjs
tests/visual/__snapshots__/tools-*.png
tests/visual/__snapshots__/{knowledge,runs,content}-*.png # only approved five new files
tests/visual/__snapshots__/computed-styles-*.json
docs/...
```

不要创建五个小CSS文件、`primitives.css`、generic list/card framework，也不要把secondary owner塞入`team-projects.css`。

## 14. Failure conditions

任一条件触发即FAIL：

- Review仍让AI growth成为唯一完整Card或最强surface；
- 改动Daily/Weekly算法、report排序、report/growth内容或顺序；
- Tools保留六张大tile、做成App Store，或改变权限/env/href；
- Knowledge/Run每项一个大Card；Content变成Hero/empty dashboard；
- 五页共享generic page/card/list组件；
- legacy Team-only owner与V5永久双写，或新增`!important`/route selector；
- Today/Projects/Task overlays或任何non-Team snapshot发生未批准diff；
- 1024/390 horizontal overflow或Bottom Nav遮挡；
- 增加业务功能、action、backend、database、Migration变化。

## 15. Verification baseline

- `npm test`: `134/134 PASS`
- `npm run build`: `PASS`
- `npm run test:browser`: `24/24 PASS`
- `npm run test:visual` first isolated run：`56 passed / 20 skipped / 2 failed`，仅Integrations 390/1440因隔离worktree缺少当前baseline使用的本机`.env.local`而呈现不同配置状态；未更新任何snapshot。
- 同一只读本机环境完整复跑：`58 passed / 20 skipped`
- Existing 54 PNG：final diff 0
- 6 computed contracts：PASS
- Snapshot update：`NONE`
- 390/1024/1440 audit runtime：pageerror 0、console error 0、ReferenceError 0、horizontal overflow 0
- Product source / CSS / test / fixture / snapshot / behavior / database / Migration modification：`NONE`

## 16. Final contract

```text
PHASE 5.4A VERDICT:
READY / IMPLEMENTATION SPLIT REQUIRED

REVIEW TARGET:
EVIDENCE READING SURFACE

TOOLS TARGET:
UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY

KNOWLEDGE TARGET:
RESOURCE INDEX

RUNS TARGET:
EXECUTION TRACE / LOG

CONTENT TARGET:
PRODUCT BOUNDARY STATE

REVIEW AUTHORITY HIERARCHY:
OBSERVED EVIDENCE + SUBMITTED RECORD
> DERIVED DAILY/WEEKLY SYNTHESIS
> AI GROWTH SUGGESTION

JSX CHANGES:
Review BOUNDED PRESENTATION JSX
Tools CSS ONLY
Knowledge CSS ONLY
Runs CSS ONLY
Content BOUNDED PRESENTATION JSX (ONE ROOT CLASS)

V5 CSS FILE PLAN:
5.4B app/styles/v5/team-review.css
5.4C app/styles/v5/team-secondary.css

LEGACY RETIREMENT PLAN:
RETIRE TEAM-ONLY REVIEW/TOOLS ARMS SAME COMMIT;
KEEP SHARED PERSONAL/MANAGEMENT OWNERS WITH EXPLICIT PHASE 5.5/5.6 RETIREMENT

CARD SOUP BASELINE:
Review 1/1/0; Tools 7/7/1; Knowledge 0/0/0; Runs 1/1/0; Content 0/0/0

CARD SOUP TARGET:
Review 0/0/0; Tools 1/1/0; Knowledge 0/0/0; Runs 0/0/0; Content 0/0/0

DIRECT SNAPSHOT TARGETS:
Review 390/1440 in 5.4B; Tools 390/1440 in 5.4C

NEW SNAPSHOTS RECOMMENDED:
Knowledge 390/1440; Runs 390/1440; Content 390 (5 total)

UNTOUCHED SNAPSHOTS:
5.4B 52 existing PNG; 5.4C 52 existing PNG

COMPUTED TARGETS:
Review 3; Tools 3; Knowledge 1; Runs 1; Content 1

RUNTIME COVERAGE GAPS:
NO REPOSITORY PNG/BROWSER/COMPUTED FOR TEAM CONTENT/KNOWLEDGE/RUNS;
NO TOOL SHORTCUT POINTER OR EXTERNAL LAUNCH EXECUTION

RECOMMENDED IMPLEMENTATION SPLIT:
5.4B REVIEW ONLY
5.4C TOOLS + KNOWLEDGE + RUNS + CONTENT

PHASE 5.4B READY:
YES — REVIEW ONLY / SEPARATE APPROVAL REQUIRED
```

本轮未开始implementation、未merge main、未部署阿里云。
