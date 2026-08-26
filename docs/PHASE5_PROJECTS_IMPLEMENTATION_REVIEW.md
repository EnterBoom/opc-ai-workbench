# Phase 5.3B — Team Projects Workspace Canvas Implementation Review

日期：2026-08-26

状态：`PASS / PROJECT WORKSPACE CANVAS READY`

Branch：`codex/opc-visual-system-v5`

Base：`9fd4c588ad6e34daae784a6c2a10650a931acd97`

Implementation commit：`d2904dd965599e67bc28f8991ed82efdb135db22`

Primary direction：`Precision Work OS`

本阶段只迁移Team Projects workspace canvas。Shared Task Drawer、Team Dialog redesign、Task permanent editor removal、Server Action、权限、数据结构、Delivery internals均未开始。

## 1. Frozen source and behavior contract

实施前六个Phase 5.3A frozen source hash全部一致，没有上游漂移：

| File | Frozen SHA-256 |
|---|---|
| `components/team-workspace/ProjectsView.js` | `288e9540743cfda27bfaae9a065a53e7aa8e0b21ef66171a7fa8e631f0c296ee` |
| `components/team-workspace/TodayView.js` | `1485a290318b1e5bb2d5ae499a219566ee39b68f82f9fa047d578d58c8f8acc3` |
| `components/FormDialog.js` | `7b725398fe0ce95c3ce7e632d20bf5600e0ba8c42096ae172f2bb237ed1e1d1b` |
| `components/team-workspace/CommentThread.js` | `5c6218838280ce0c257bd0c45ba3d5ee182799c4576e26e10ea47ff76cf0e2f3` |
| `components/team-workspace/MemberCheckboxPicker.js` | `87b5c1f8f77761357207f1049ef1fd820fd124544a118fcdb91a752288aec349` |
| `app/actions.js` | `1eb313af03adcb6683b5ad3bdbcecaf8591974e69c79d9760767a1e2cc2ae7e3` |

新增静态presentation contract逐项比较base与implementation source。结果：17/17 direct action references、87/87 named fields、31/31 hidden field names、22/22 required fields、17/17 forms、11/11 native `details`/`summary`、12/12 `FormDialog`、2/2 `CommentThread`、2/2 IDs和action顺序全部一致。没有新增client state、route、query、permission或business derivation。

`ProjectsView.js` raw diff为421 additions / 393 deletions；忽略机械格式变化后为67 additions / 39 deletions。变化仅是presentation class、小型grouping wrapper和既有read-only facts的视觉分组：

- `team-project-identity`：Project name与goal成为最高层级identity/description。
- `team-project-lifecycle`：只保留status为永久彩色lifecycle surface；scope与deadline为plain metadata。
- `team-project-facts`：owner、stage、deadline、milestone、risk、members、departments、waiting进入一个coherent facts hierarchy。
- `team-project-actions`与`team-project-settings`：New Task成为Project context primary；Add Member、Comment和Owner/Scope Save分离为secondary/tertiary/settings角色。
- `project-work-section`与`project-governance`：Task保持核心work section；Milestone/Risk/Decision保持native details并使用divider-led hierarchy。
- `project-member-panel`：保留成员、数量、部门、settings href和role copy，仅降低视觉权重。
- `project-delivery-bridge` / `project-delivery-module`：只接管Delivery outer bridge；内部cohort/group/learner/day-plan/exception结构与action未改。

## 2. V5 CSS ownership

新增`app/styles/v5/team-projects.css`，在`team-today.css`之后加载。

| Metric | Result |
|---|---:|
| Lines | 670 |
| Bytes | 16,068 |
| Rule nodes | 106 |
| Selector entries | 128 |
| Declarations | 325 |
| `.team-workspace-app` scoped | 128 / 128 = 100% |
| Bare selectors | 0 |
| `!important` | 0 |
| `:has()` | 0 |
| New tokens | 0 |

所有颜色、spacing、radius、type和status表达只消费现有`--v5-*`token。Project object保留一个subtle border/radius，没有shadow；内部facts、work和governance依靠spacing、typography、background contrast与divider，不以更强selector覆盖仍存的旧Project owner。

### Legacy retirement

以下数字按base→implementation的实际CSS diff计数；`rules`表示被完整移除或被机械split的legacy owner rule occurrence，`selector entries`只计从legacy owner退役的Project/Delivery selector arms：

| Legacy owner | Rules processed | Selector entries retired | Declaration footprint migrated | Kept |
|---|---:|---:|---:|---|
| `app/globals.css` | 38 | 47 | 122 | dormant `.task-collaboration-grid` 1 rule / 1 selector / 4 declarations；mixed `.scope-banner` arm |
| `light-operating-system.css` | 11 | 12 | 24 | `.report-feed`、`.run-list`、`.knowledge-grid`、`.team-collaboration-summary`四个non-Project arms |
| `app/styles/company-pilot.css` | 21 | 26 | 52 | 12个Report/Tools selector arms |

Phase 5.3A的Globals token inventory为37/47/120；implementation diff另外覆盖了Project页内两个MemberPanel presentation owners，因此实际diff rule/declaration footprint略高。没有广义dead-code cleanup。`.task-collaboration-grid`明确保留。Company Pilot的mixed selector lists逐条拆分，只移走Delivery-specific arms；Report/Tools declaration和顺序保留。

最终三个legacy文件中没有current `team-project*`、`team-task*`、`project-collaboration*`、Project MemberPanel、Project Delivery owner残留；V5 owner不是EOF duplicate override chain。

## 3. Project canvas result

阅读顺序现在是：

```text
Project Identity
→ Lifecycle
→ Operational Facts / Collaboration
→ Project Actions / Settings
→ Project Work
→ Project Governance
→ Optional Delivery Outer Bridge
```

人工对比了Projects 1440与390的before/after，以及1024真实浏览器布局：Project name第一眼主导；goal是description；status是唯一真实pill；facts不再以health card与collaboration card等权重复；New Task是Project primary；Save降为settings action；Tasks属于Project Work；Milestone/Risk/Decision呈现为连续governance；MemberPanel为secondary context；Delivery只呈现outer bridge。没有把Project变成更大的floating card，也没有用shadow替代border。

## 4. Card Soup and responsive measurements

计数继续采用Phase 5.3A口径：排除form-control border、row divider、focus ring、Shell和overlay。

| Viewport | Page full-outline / rounded | Per active Project | Task nested depth | Structural shadow | Pill-like semantic |
|---|---|---|---:|---:|---:|
| 1440×900 | 9/9 → 1/1 | 7/7 → 1/1 | 2 → 1 | 0 → 0 | 7 → 1 |
| 1024×768 | 9/9 → 1/1 | 7/7 → 1/1 | 2 → 1 | 0 → 0 | 7 → 1 |
| 390×844 | 9/9 → 1/1 | 7/7 → 1/1 | 2 → 1 | 0 → 0 | 7 → 1 |

Current deterministic fixture的Delivery为disabled且其enable row已flatten，因此当前page只有Project Object一个structural boundary；enabled Delivery允许未来成为第二个outer boundary，但本阶段没有声称其internals已做visual acceptance。

三档horizontal overflow均为0。1024 facts/controls wrap，Task editor使用四列密度；390 identity优先、facts纵向清楚、controls占满可用宽度，native details仍可用。

## 5. Task density boundary

| Viewport | Before | After |
|---|---:|---:|
| 1440×900 | 264px | 255px |
| 1024×768 | 314px | 328px |
| 390×844 | 692px | 650px |

1024高度增加14px来自明确wrap，不使用小字、fixed height或clipping压缩控件。390减少42px，但仍不是最终scan-first。

```text
PERMANENT TASK FORM CONTROLS
before: 5 fields + 1 collaborator disclosure + 1 Save
after:  UNCHANGED
```

Result与Comment入口继续存在。Interaction density仍被permanent editor限制，最终`scan first → inspect/edit on demand`明确延后到单独授权的Phase 5.3C。Shared Task Drawer未开始。

## 6. Snapshot, computed and runtime review

Initial no-update visual在隔离worktree缺少ignored `.env.local`时先暴露2个Integrations环境差异；恢复与基线相同的local env后，差异严格收敛为2个批准Projects PNG和3个Team computed Project字段，36张untouched PNG diff 0。没有bulk update。

只定向更新：

- `projects-desktop-1440.png`
- `projects-mobile-390.png`
- 三份Team computed JSON中的有限Projects guards

新增computed guards：`projectsWorkspace`、`projectObject`、`projectFacts`、`projectControls`、`projectTaskList`、`projectTaskRow`。只保护display/width/padding/overflow/grid/gap/border/radius/background。Shell、Today、Button、Drawer/Dialog、Personal和Management guards保持diff 0；6/6 computed contracts PASS。

一次完整visual验收尝试曾在两个untouched Personal navigation load捕获React hydration `#418`：Personal Knowledge 390与Personal Projects `?view=projects&create=task` 1024；均为pageerror，console未出现新的独立错误。未加retry、sleep或suppression，也未改产品。随后用60个全新production browser context与仓库Visual配置50个目标执行实例进行隔离压力复现，均为0；两次完整final visual run也均为0 recurrence。该事件保留为harness watch item，不作为已定位产品回归隐去。

## 7. Verification

| Gate | Result |
|---|---|
| `npm test` | 128 / 128 PASS |
| `npm run build` | PASS |
| `npm run test:browser` | 15 / 15 PASS |
| Visual run #1 | 42 passed / 12 skipped; current baseline diff 0 |
| Visual run #2 | 42 passed / 12 skipped; current baseline diff 0 |
| Computed contracts | 6 / 6 PASS |
| 390 Today Drawer → Result Dialog pointer | PASS |
| Final pageerror / console error / ReferenceError | 0 / 0 / 0 |
| Final horizontal overflow 1440 / 1024 / 390 | 0 / 0 / 0 |

## 8. Scope closure

- Product semantics modification：`NONE`
- Business/data/action/permission modification：`NONE`
- FormDialog modification：`NONE`
- TodayView modification：`NONE`
- Shared Task Drawer：`NOT STARTED`
- Delivery internals visual acceptance：`NOT CLAIMED`
- Projects write submission runtime acceptance：`NOT CLAIMED`
- Migration：`NONE`
- Main merge：`NOT EXECUTED`
- Alibaba deploy：`NOT EXECUTED`

Phase 5.3B可以关闭。Phase 5.3C在技术边界上READY，但必须单独授权；它需要机械提取Today Task Drawer、接入Projects task query、增加Projects overlay pointer/snapshot matrix，并保持本阶段Canvas基线不变。
