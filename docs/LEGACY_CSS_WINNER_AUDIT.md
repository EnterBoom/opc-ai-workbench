# Frontend Stabilization Phase 3.5A — Legacy CSS Ownership & Winner Audit

日期：2026-08-24

分支：`codex/opc-role-work-loop-ui`

审计基线：`0a82e8933c0613a03df55ddbf2558661d7d77338`

生产稳定基线：`d35b568fb96606ada6fcf296ce63f2777796cfec`

## 1. Verdict

**PHASE 3.5A VERDICT: FREEZE CSS / MOVE TO PERSONAL ARCHITECTURE**

Phase 3.1–3.4 已把具有明确 source-order 边界的 Foundation、Light Operating System、Company Pilot 和 IA override strata 分离出来。剩余 `app/globals.css` 不是一层已经失效的旧主题，而是 Personal Workspace、Team、Management、Settings、Dialog、Timeline、Knowledge 和 responsive behavior 的混合实现层。

在 `390 / 1024 / 1440` 三档上，按 exact selector、property、source order 和 media applicability 复算：legacy 共有 `3,453` 个 selector-property key，其中 `3,354` 个仍在至少一档保留 legacy winner，只有 `99` 个在三档均由后续层赢得。这个统计不把不同 selector 的 specificity 关系伪装成 exact match，因此结论只用于证明“legacy 仍大量贡献最终值”，不用于自动删除 CSS。

当前没有一个同时满足以下条件的高收益 bounded family：物理连续、单一 consumer、无 shared primitive、无跨 breakpoint dependency、已有完整 visual/browser protection。继续为了缩短 `globals.css` 搬文件，收益低于回归风险。

下一阶段建议进入 **Phase 4 — Personal Workspace Architecture Stabilization**。第一项产品修复应是 Personal `view=review` 的结构缺口；它是当前已经确认的用户可见空白路由，不是 CSS 问题。

## 2. Audit scope and measurement

本轮只读分析以下级联顺序：

1. `app/styles/foundation.css`
2. `app/globals.css`
3. `app/styles/light-operating-system.css`
4. `app/styles/company-pilot.css`
5. `app/styles/work-os-ia-overrides.css`

当前 `globals.css`：

| Metric | Current |
|---|---:|
| Lines | 5,970 |
| Bytes | 105,839 |
| SHA-256 | `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265` |
| Rule nodes | 980 |
| Selector entries | 1,206 |
| Unique selectors | 1,002 |
| Duplicate exact selectors inside legacy | 166 |
| Extra duplicate occurrences inside legacy | 204 |
| Declarations | 3,057 |
| Media blocks | 9 |

五层聚合仍为 `1,219` rule、`1,542` selector entry、`1,151` unique selector、`256` duplicate exact selector、`3,626` declaration、`18` media block 和 `13 !important`。

Winner audit 的静态算法只比较 exact selector 的相同 property，按实际文件顺序、`!important` 和当前三档 width media applicability 选 winner。不同 selector 的 specificity、继承和 DOM matching 由源码检查与现有 computed-style / screenshot contract 补充。它不会把 `.workspace-nav .nav-link` 与 `.nav-link` 当成同 specificity，也不会因为同名 selector 存在就声称整条 legacy rule 已失效。

## 3. Legacy ownership inventory

同一 physical range 可能同时属于业务 owner 和 shared primitive；表中保留这种真实重叠，不强行制造互斥目录。

| Owner | Current physical range | Selector family | Actual consumer | Runtime consumer | Cross-surface | Later strata | Final winner | Migration risk |
|---|---|---|---|---|---|---|---|---|
| Desktop compatibility shell | `17–170` | `.desktop-*` | `app/desktop/page.js` | **Live route** `/desktop` | 否 | 无 exact later owner | Legacy | Medium；单路由但没有 visual baseline |
| Personal / shared shell | `176–249`, `588–1201`, responsive `5629–5737`, `5881–5968` | `.page-shell`, `.shell`, `.opc-hero`, `.workspace-section`, heading/metric families | `app/page.js`, `TopNav`, Settings、Management shells | Live | 是 | Light OS | Mixed；shell width/max-width 主要由 Light，legacy 继续提供 width/margin/padding、hero/dashboard structure | Critical |
| Auth / Login legacy | `213–269`, shared form `707–821` | `.brand-*`, `.auth-shell`, `.auth-card`, input/button | Login、password、workspace chooser | Live | 与 shared primitives 相交 | Light OS；Company ≤620 | Mixed；desktop sizing 由 Light，≤620 Auth sizing 由 Company，legacy 保留布局、margin 和 primitive | High |
| Navigation legacy | `190–209`, `273–587`, responsive `5577–5641`, `5836` | `.top-nav*`, `.nav-*`, `.workspace-nav*`, switcher/menu/sidebar | `components/TopNav.js`，全部主要页面 | Live | Team / Personal / Management / Settings | Light OS；IA mobile nav columns | Mixed；Light 赢尺寸/mobile placement，IA 赢 ≤720 columns，legacy 保留 fixed/flex/menu/sidebar behavior | Critical |
| Primitives | `595–822`, `1495–1746`, `4956–5165`, `5205–5485` | `.card`, `.hero-card`, `.button`, form controls, status/notice/dialog/task form | 全部 app/components | Live | 是 | Light OS；Company scoped Auth；IA scoped workflow | Property-level composite；没有单一 canonical winner | Critical |
| Personal dashboard | `1031–1494`, `2072–2349`, responsive `5743–5769`, `5881–5933` | `.opc-hero`, `.metric-grid`, `.dashboard-*`, planning/calendar | `app/page.js`, `DashboardPlanningBoard`, `MonthCalendar` | Live；Personal Today baseline | 主要 Personal，部分 panel primitive 被 Management/Team 复用 | Light OS panel/heading/command | Legacy structure + Light presentation | High |
| Task | `1495–1746`, `2419–2469`, `2585–2789`, `2965–3629`, `5205–5485`, responsive `5829–5968` | `.task-*`, `.team-task-*`, `.today-*`, checklist/metric/collaboration | Personal `TaskCard`，Team Today/Projects，form/dialog components | Live | Personal / Team | Light OS；IA Today command/daily plan | Mixed；current Today semantic block 主要仍由 legacy 赢，Team row skin 由 Light 赢 | Critical |
| Project | `1749–1912`, `2072–2450`, `2585–2785`, `3931–4309`, `5169–5437` + responsive | `.project-*`, `.team-project-*`, dependency/closeout/progress | Personal Projects、Team Projects、Delivery、Management links | Live | Personal / Team / Management | Light OS Team cards；Company Delivery | Mostly legacy；Team card spacing由 Light，Delivery 由 Company | Critical |
| Timeline / calendar | `1749–1912`, `2072–2349`, `2393–2418`, `3931–4133` + responsive | `.timeline-*`, `.month-*`, planning families | `ProjectTimeline`, `DashboardPlanningBoard`, `MonthCalendar` | Live | Personal / Team planning | 无 later canonical owner | Legacy | Critical；多段且多个 breakpoint |
| Content | status fragment `1623–1657`, main `4310–4359` | `.content-*`, `.content-flow`, `.flow-step` | Personal Content section | Live；390/1440 baseline | 主要 Personal | 无 relevant later exact owner | Legacy | Medium；但与 shared card/status 相交 |
| Knowledge | `4342–4954`, `5486–5575`, responsive `5668–5736`, `5848–5958` | `.knowledge-*`, review/document/intake/distillation/proposal | Personal Knowledge、team compatibility Knowledge、Knowledge dialogs | Live；Personal baseline | Personal / Team / Settings-like review forms | Light only changes `.knowledge-grid` gap | Legacy except grid gap | Critical；largest single Personal view family |
| Runner | `1202`, `1398–1494`, `4950–5015`, `5438–5485` | `.run-*`, `.codex-run-*`, run status | Personal Runs、Team Runs、Today recent runs | Live；Personal baseline | Personal / Team | Light only changes `.run-list` gap | Legacy except list gap | High |
| Management | `3630–3930`, responsive `5742–5830` | `.management-*`, schedule suggestions | `components/ManagementDashboard.js` | Live；三档 screenshot + computed contract | Management shell/primitives shared | Light OS | Legacy grid/display/borders + Light padding/gap/columns | High |
| Account / Members / Workspace settings | `2796–2964`, `4528–4619`, responsive `5728`, `5785–5797`, `5945–5958` | `.account-*`, `.member-*`, `.workspace-settings-*`, management rows | Settings routes、member forms、workspace administration | Live | Settings / Team administration | Light widths/member grid；IA workflow-only family | Mixed | High |
| Integration | `2350–2392` plus shared settings/form rules | `.integration-*`, `.feishu-*` | `/settings/integrations` | Live；390/1440 baseline | Settings + shared primitive | Company scoped Auth/tool/delivery；IA AI provider margin | Mostly legacy | Medium-High |
| Dialog / form infrastructure | `692–821`, `1691–1746`, `2419–2469`, `4274–4309`, `4528–4619`, `4872–5165`, `5205–5485` | `.form-dialog`, `.dialog-*`, `.stack-form`, `.inline-form`, `.field-label`, editor rows | All create/edit/review/settings flows | Live | 是 | Light form sizing；Company Auth form；IA workflow form | Property-level composite | Critical |
| Responsive ownership | `528–586` min 961；`2938–2942` max 1100；`2944–2963` max 720；`3503–3522` max 1180；`3524–3547` max 820；`3549–3588` max 560；`5576–5740` max 960；`5742–5772` max 1100；`5774–5968` max 620 | Shell/nav/Today/Management/Knowledge/form grids | All major surfaces | Live | 是 | Light 1100/960/720；Company 900/620；IA 1100/720 | Depends on selector and breakpoint | Critical；不能按 breakpoint 自动搬运 |
| Unknown/shared | scattered | generic grids and no-evidence families | 未确认 | Mixed | 可能 | Mixed | Unknown | High until runtime confirmation |

## 4. Winner map

### 4.1 Requested primitives and shell selectors

| Selector | Legacy contribution | Later contribution | Actual winner / evidence |
|---|---|---|---|
| `.card` | background、border、transition、padding | Light: border-color、radius、shadow | Composite。Team project computed: `padding 22px / radius 12px / background rgb(252,253,249)`；padding来自 `.team-project-card`, background来自 legacy `.card`, radius来自 Light |
| `.hero-card` | background、border、padding、transition | Light: border-color、radius、shadow | Composite；legacy padding/background remain live。没有独立 hero-card computed guard |
| `.button` | display/alignment/background/color/padding/font-weight/interaction | Light: min-height/radius/font-size；Company scopes Auth min-height | Composite。三档 primary computed均为 `padding 9px 12px / radius 8px / font 14px` |
| `input`, `select` | width/border/padding/background/color/transition | Light: min-height/radius/font-size；Company scoped Auth | Composite。Personal input computed为 `padding 10px 11px / radius 8px / font 14px` |
| `textarea` | 与 input 相同，另有 `resize: vertical` | Light: min-height 88/radius/font-size | Composite；legacy resize/width/border/padding/background remain live |
| `.workspace-shell` | legacy base及旧 ≤960 定义 | Light base + 1100/960/720 | Light 赢 width/margin/padding/max-width。Computed widths：390=`390px`, 1024=`764px`, 1440=`1168px` |
| `.workspace-nav` | position/fixed base、border/menu shell；旧 ≤960 sticky | Light width/padding/background及 ≤720 bottom-nav | Desktop position仍来自 legacy；mobile placement/z-index来自 Light。Computed z-index：390=`60`, 1024/1440=`30` |
| `.workspace-nav .nav-links` | flex column/base、旧 ≤960 row | Light gap + ≤720 grid；IA ≤720 auto-fit columns | Mobile columns最终由 IA；desktop display仍由 legacy flex。390 computed为 grid，1024/1440为 flex |
| `.nav-link` | generic interaction/color | `.workspace-nav .nav-link` specificity更高；Light后写尺寸/mobile | Generic legacy与scoped Light共同生效，不能以同名判断覆盖 |
| `.shell` | width/margin/padding；≤960 width | Light only adds max-width | Composite；legacy仍是主要 layout contributor |
| `.section-heading` | display/alignment/gap；legacy responsive stacking | Light margin-bottom、heading size | Composite；legacy结构仍是 winner |

### 4.2 Business families

| Family | Exact cross-layer evidence | Current conclusion |
|---|---|---|
| Task | 210 entries / 155 unique；6 exact cross-layer selectors | Legacy owns current `.today-*`, editor and task structure；Light owns Team task row skin and mobile drawer z-index；IA owns command/daily plan patch。不能整体迁移 |
| Project | 137 entries / 122 unique；5 exact cross-layer selectors | Timeline、detail、closeout仍由 legacy；Light只覆盖Team card/health spacing，Company拥有Delivery。不是单 owner |
| Knowledge | 107 entries / 83 unique；只有 `.knowledge-grid` exact跨层 | 几乎全部 final structure/winner仍在 legacy；Light只改 grid gap。迁移 blast radius 高 |
| Run | 22 entries / 20 unique；只有 `.run-list` exact跨层 | Run card/details/status仍由 legacy；Light只改 gap |
| Management | 111 entries / 74 unique；12 exact跨层 | Legacy保留 display/grid/border/overflow；Light赢 padding/gap/部分 columns。Computed management panel为 `padding 18px / radius 12px`，grid三档为 1/3/3 columns |
| Auth | 37 entries / 25 unique；6 exact跨层 | Legacy保留 shell/card structure和shared form；Light赢desktop width/padding/heading size；Company在≤620最终赢 Auth sizing |
| Settings | 112 entries / 75 unique；5 exact跨层 | Legacy拥有 account/member/workspace structures，Light改宽度/grid，IA是独立 workflow owner。不能把 Settings 当成一个连续 block |

现有 computed contracts直接保护：Team/Personal/Management shell，nav，primary/ghost button，Team task row/drawer/dialog/project card，Personal hero/card/input，Management metric grid/panel/report command。Auth、Knowledge、Runs 和 Settings 的完整页面有 screenshot diff protection，但没有逐元素 computed winner contract；报告不把 screenshot coverage夸大为property-level证明。

### 4.3 Fully shadowed fragments

按三档 exact-selector/property matrix，有 `21` 个 legacy selector-rule occurrence 的全部声明在其适用 viewport 中均被后续 exact selector遮蔽：

- base：`.auth-card`、`.workspace-shell`、`.hero-card` 的独立 shadow rule、`.card:hover`、`.hero-card:hover`、`.team-today-grid`、`.team-project-card`、`.team-task-row`；
- responsive：`.member-detail-grid` 的 1100/720 rules、legacy `.workspace-shell` ≤960、`.team-today-grid` ≤960；
- Management responsive：metric/member/risk/project/review/result grids 的旧 1100/620 columns；
- `.workspace-nav .nav-index` ≤620 display rule。

这些规则分散在多个 owner 与 media block 中，只是未来 cleanup candidate，不构成一个值得执行的 Phase 3.5B migration block。删除前仍需 DOM/specificity/runtime confirmation，本轮没有删除。

## 5. Duplicate selector reclassification

分类优先级：responsive → known same-context accidental candidate → cross-stratum boundary → internal/unknown。总数保持 Phase 3.0 的 `256`。

| Category | Count | Evidence / examples |
|---|---:|---|
| Legacy internal duplicate | 34 | 非 responsive、仅在 globals 重复，扣除5个 likely accidental；例如 status/timeline composition |
| Legacy → Light OS override | 43 | 非 responsive，exact selector跨 globals/light；`.card`, `.button`, form controls, Team/Management families |
| Light OS → Company override | 4 | 非 responsive；report action/feed/card/content families |
| Company → IA override | 0 | 当前没有 exact selector跨 Company 与 IA；二者通过不同 scoped families接力 |
| Responsive intentional | 162 | 任一 occurrence 位于 media；shell/nav/grids/Today/Management为主 |
| Likely accidental / consolidation candidate | 5 | `.desktop-capture form > div button`, `.task-edit-drawer-panel > header`, `.subsection-heading span`, `.text-button`, `.task-card-meta-row` |
| Unknown / other same-layer-theme | 8 | Foundation→Light 2；Light internal 1；Company internal 2；IA internal 3，需逐项判断 |
| **Total** | **256** | 没有删除、合并或重排 |

`likely accidental` 表示同一 context存在可合并的重复 declaration，不表示当前没有视觉作用。例如 `.subsection-heading span` 两处值相同，`.text-button` 两段共同形成最终属性；只有在独立 cleanup 和全量 baseline下才可处理。

## 6. Dead and dormant CSS audit

静态 import graph 从 `17` 个 App Router page roots和Root Layout出发，`85` 个 app/components/lib JS-family文件中有 `73` 个可达。`globals.css` 包含 `471` 个 unique class token。分类结果：

| Category | Count | Evidence |
|---|---:|---|
| A. Confirmed live | 402 | 可达产品源码中的exact token；扣除单独列出的desktop compatibility classes |
| B. Dynamically live | 24 | 由 `status-*`, `priority-*`, `kind-*`, `content-*`, `reason-*`, `result-*`, `is-*` 等当前template产生 |
| C. Compatibility / legacy | 11 | `.desktop-*` classes；`/desktop` route仍在production build中，不能按“旧样式”删除 |
| D. Likely dead | 8 | `.level-badge`, `.module-card`, `.module-card-head`, `.module-icon`, `.gap-card`, `.gap-high`, `.gap-medium`, `.gap-low` |
| E. Unknown | 26 | 无exact/dynamic/test evidence但仍可能由条件路径、历史compatibility或未识别拼接产生 |
| **Total** | **471** | test-only class token为 `0` |

Likely-dead证据：`LevelBadge.js`, `ModuleCard.js`, `GapCard.js` 当前没有任何 import/JSX consumer；对应class只有不可达组件或其动态priority suffix。仍标为 likely，而不是在本轮删除。

Unknown重点候选：

- old team/member presentation：`.team-member-list`, `.permission-note`, `.ai-today-tip`, `.insight-list`, `.today-items-panel`, `.member-panel-actions`, `.member-row-actions`；
- calendar/timeline：`.focus-calendar`, `.calendar-date-list`, `.timeline-task-list`, `.timeline-milestone`；
- old settings/onboarding：`.account-member-summary`, `.start-link`, `.onboarding-footnote`, `.form-rail`；
- generic：`.grid-4`, `.hero-metrics`, `.workspace-card`, `.centered-card`, `.list-reset`, `.section-heading-actions`；
- intake：`.intake-list`, `.intake-item`。

静态无 consumer 不等于 dead。以上都需要真实 route/DOM confirmation后才能升级为 cleanup candidate。

## 7. Personal Review structural gap

证据：

- `OPC_VIEWS` 包含 `review`；
- Personal TopNav生成 `view=review`；
- `HomePage` 接受该值为 `currentView`；
- 当前可见section只处理 `today / projects / content / knowledge / runs`；
- `app/page.js` 没有 `hidden={currentView !== "review"}` 或 `id="review"` 的实体section。

因此 Personal `view=review` 会隐藏全部主要view body，只剩shell级内容。这是实际产品结构债务，不应被截图固化为空白正确状态。

**Recommendation: YES — 它应成为 Personal Workspace架构治理阶段的第一项产品修复。**

这不是机械 extraction：需要明确Personal Review展示哪些已有结果/复盘证据，并新增对应 browser + visual baseline。不得在CSS阶段顺手实现。

## 8. `app/page.js` reassessment

| Metric | Current |
|---|---:|
| Lines | 1,638 |
| Bytes | 95,251 |
| Top-level functions | 11 |
| React components | 4 (`TaskCard`, `EmptyState`, `NewTaskDialog`, `HomePage`) |
| `HomePage` range | `442–1638`，1,197 lines |
| React hooks | 0；它是async Server Component |

`HomePage` 同时负责：team/personal routing与auth redirect、personal dashboard读取和normalization、Today/Projects/Content/Knowledge/Runs全部view model、search/notification orchestration，以及约977行render tree。它仍属于 **God Server Component**。

现有个人view物理边界：

- Today hero `675–709` + Today body `711–816`；
- Projects `818–1057`；
- Content `1059–1119`；
- Knowledge `1121–1544`；
- Runs `1546–1634`；
- Review：不存在。

这些现有view可以机械拆成Server Components，不需要Context、state manager或client conversion。建议shell继续拥有routing/auth/data loading和search/notification orchestration；view只接收当前需要的precomputed data。不要第一步同时重做view-model abstraction或把`TaskCard`变成万能组件。

建议拆分顺序：

1. Phase 4.0：单独定义并修复 Personal Review visible surface，同时建立390/1024/1440 browser/visual protection；
2. Phase 4.1：机械移动 Content和Runs（边界最小，依赖少）；
3. Phase 4.2：移动Today body，保留shared planning/task helper直到consumer稳定；
4. Phase 4.3：移动Projects；
5. Phase 4.4：最后移动Knowledge，因其review/distillation子模式和Server Actions最多。

## 9. Change isolation candidates

| Candidate | Benefit | Risk / blast radius | Existing protection | Behavior change | Priority |
|---|---|---|---|---|---|
| A. Extract `/desktop` legacy family `17–170` | 小幅减少 globals，owner相对明确 | Medium；route无visual baseline，且收益只影响compatibility page | Unit/build；无专属browser/visual | NONE | 3；不建议现在做 |
| B. Personal Review structural fix | 修复导航可达但无主体的真实产品缺口；建立完整Personal IA | Medium；Personal nav/review evidence与copy，需要明确产品contract | 当前无Review baseline，必须随该阶段新增；其他Personal views已有baseline | **YES**，受控且显式 | **1 — 下一刀推荐** |
| C. Personal view Server Component extraction | 显著降低1,638行God Component和change coupling | Medium；props/wiring多，但现有五个view已有35 PNG整体矩阵的一部分 | Personal Today三档，Projects/Content/Knowledge/Runs 390/1440，3 computed contracts | NONE | 2 |

只推荐一个下一刀：**Candidate B — Personal Review structural fix，作为 Phase 4.0。** 完成其行为contract和回归保护后，再开始机械view extraction。

## 10. Verification

- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer真实pointer click、pageerror/console error/ReferenceError/horizontal overflow guards全部通过。
- `npm run test:visual`: `39 passed / 12 skipped`；35 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`。

## 11. Modification boundary

- Product source modification: `NONE`
- CSS modification: `NONE`
- Visual modification: `NONE`
- Behavior modification: `NONE`
- Migration: `NONE`
- Snapshot update: `NONE`
- Aliyun deployment: `NOT_PERFORMED`
- `main` merge: `NOT_PERFORMED`
- Phase 3.5B: `NOT_EXECUTED / NOT_RECOMMENDED`
