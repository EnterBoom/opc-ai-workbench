# Phase 5 — Zhufeng Precision Work OS Design System Target

日期：2026-08-25

状态：`PHASE 5.6 IN PROGRESS / 5.6B MANAGEMENT COMPLETE / 5.6C SETTINGS COMPLETE`

本文件定义Phase 5目标语义，不是最终CSS值清单，不授权修改产品、DOM、className或业务行为。

## 1. Product Visual Language

珠峰 AI Work OS 的视觉语言是：

> A quiet, precise operating surface for real work, collaboration evidence and human judgment.

它不是CRM、OA、BI Dashboard，也不通过紫色渐变、玻璃、霓虹或AI sparkle表达智能。AI的存在感来自command、automation、knowledge context、evidence suggestion和human confirmation。

主方向：`Precision Work OS`。

核心原则：

1. 一个context只有一个primary action。
2. 主工作使用canvas/list/row；Card只表达真实边界或升层。
3. 状态颜色只表达状态，不表达模块身份。
4. Desktop与Mobile保持相同优先级，不强求相同布局。
5. Drawer处理持续对象工作；Dialog处理短事务。
6. AI建议必须可追溯、低于human confirmation、不得冒充系统结论。

## 2. Target Token Architecture

V5采用小型semantic token set。不要创建上百变量，不按每个组件创建token。

### Color roles

```css
--color-bg-app
--color-bg-canvas
--color-bg-subtle
--color-bg-elevated
--color-bg-overlay

--color-text-primary
--color-text-secondary
--color-text-tertiary
--color-text-inverse

--color-border-subtle
--color-border-strong

--color-accent-primary
--color-accent-hover
--color-accent-soft

--color-status-success
--color-status-warning
--color-status-danger
--color-status-info
```

规则：

- App background与canvas必须形成轻微但可感知的层次；不让每张Card用白色抢层级。
- Primary accent只用于当前active、primary action与关键确认。
- Status默认使用低饱和text + subtle surface；critical才允许高对比。
- Role、scope、category不使用status色。
- 不混用冷灰和暖灰；在5.1通过实际页面对比确定最终neutral family。

### Spacing roles

推荐bounded scale：

```text
space-1 = 4
space-2 = 8
space-3 = 12
space-4 = 16
space-5 = 24
space-6 = 32
space-7 = 48
```

角色建议：control internal 8/12；row 12/16；card/panel 16/24；section gap 24/32；page rhythm 32/48。只在光学对齐有实证时允许例外，并把例外归到owner，不新增全局token。

### Radius roles

```css
--radius-control
--radius-card
--radius-panel
--radius-overlay
--radius-full
```

建议区间：control 6–8；card 8–10；panel 10–12；overlay 12–16。`radius-full`只用于真正的pill/round control，不用于所有badge。

### Type roles

```css
--type-display
--type-h1
--type-h2
--type-h3
--type-body
--type-small
--type-label
--type-metric
```

目标区间：

| Role | Size | Weight | Line height | Use |
|---|---|---|---|---|
| Display | 36–44 | 700 | 1.05–1.12 | Management/TODAY特殊标题，低频 |
| H1 | 28–34 | 700 | 1.08–1.2 | Page title |
| H2 | 20–24 | 650–700 | 1.2–1.35 | Major section |
| H3 | 16–18 | 600–650 | 1.35–1.5 | Object/section subsection |
| Body | 14–16 | 400 | 1.5–1.65 | Main content |
| Small | 12–13 | 400–500 | 1.45–1.6 | Metadata/caption |
| Label | 12–13 | 600 | 1.35–1.5 | Form/status labels |
| Metric | 24–32 | 650–700 | 1.0–1.15 | Decision metrics |

数字使用`font-variant-numeric: tabular-nums`。中文body继续系统sans；本Phase不为“高级感”引入新的远程字体依赖。

### Shadow and motion

```css
--shadow-overlay
--shadow-popover
--motion-fast
--motion-base
```

普通Card默认无shadow。Shadow只表达overlay/popover/dragging或明确elevation；方向与色调必须一致。Interaction motion控制在140–220ms，并遵守`prefers-reduced-motion`。

## 3. Surface Model

| Surface | Meaning | Border | Shadow | Example |
|---|---|---|---|---|
| App | application background | none | none | workspace backdrop |
| Canvas | current primary work area | optional subtle edge | none | Today focus / Project workspace |
| Subtle | grouped utility/read-only data | divider preferred | none | status rail / metadata |
| Interactive | selectable/hoverable row | only when needed | none | task row / nav item |
| Elevated | temporary object above canvas | subtle | popover only | command/search/popover |
| Overlay | modal/sheet/drawer | strong enough for edge | overlay | Task Drawer / Dialog |
| Selected | current object/state | accent edge or soft fill | none | selected task/project |

完整border只在control、object boundary、selected/interactive boundary与overlay使用。普通section优先顺序：spacing → alignment → typography → divider → background contrast → border → shadow。

## 4. Container Rules

### Keep a container when

- 内容可整体选择、拖动、折叠或打开。
- 内容属于独立对象并需要清晰边界。
- 内容临时升层，如Drawer、Dialog、Popover。
- 背景/权限/状态与周围内容真正不同。

### Flatten a container when

- 只是标题 + 说明 + 一组数字。
- 内部已经包含多个Card。
- 只为制造视觉分组而加border/radius。
- 相邻sections可用heading、spacing或divider表达。

禁止：card inside card inside bordered section；同一页面连续三层白色圆角surface。

## 5. Action Hierarchy

| Role | Visual weight | Rule |
|---|---|---|
| Primary | filled accent | 每Page/Drawer/Dialog context最多一个 |
| Secondary | neutral border or subtle surface | 支持primary，不抢焦点 |
| Tertiary | text/ghost | toolbar、inline、低频动作 |
| Danger | danger text/subtle background; confirm when destructive | 不与primary并排同色 |
| Icon-only | compact neutral | 必须有accessible name/tooltip |

Page primary用于“创建/开始/提交当前核心工作”；对象内部的保存不自动成为Page primary。Toolbar不得出现五个等权按钮。

## 6. Status System

Status应分四类：

1. Lifecycle：planned/in progress/waiting/review/done。
2. Severity：info/warning/danger/success。
3. Scope/role：team/personal/owner/member；使用neutral label，不借用status色。
4. Metadata：department/category/count；优先plain text。

Badge只在需要快速扫描时使用。默认低饱和、较小surface；critical状态使用色彩 + icon/text，不只靠颜色。

## 7. Shell and Navigation Contract

### Desktop

- 固定App Chrome包含：brand/workspace、primary work modules、command/search、notification、context/account。
- Sidebar宽度保持约208–232px；不为追求新颖改成浮动岛。
- Active state使用一处accent edge/soft fill；inactive items保持低噪。
- Team/Personal可以拥有不同模块，但视觉结构相同。
- Settings/Integrations/Members必须回归同一App Chrome；不可继续一部分top nav、一部分sidebar。

### Tablet

- 1024仍可保留sidebar，但复杂toolbars需折叠为context menu或两行明确分组。
- 内容宽度约760px可接受；禁止小字缩放来容纳desktop controls。

### Mobile

- Bottom Navigation只保留3–5个最高频入口；overflow/secondary modules进入More。
- App context/scope压缩成一行或可展开区域，不能占据首屏大块。
- 页面Primary action在标题区或sticky contextual footer出现，但不能遮挡内容。
- Timeline/table使用semantic summary + drill-in，而不是把desktop grid压成窄条。

本spec不授权改变route、权限或模块IA；如入口数量需要产品决策，先记录为IA task。

## 8. Form, Drawer and Dialog Contract

### Form

- Label使用Label role，不低于12px/600；required/help/error有固定位置。
- field group使用16/24 vertical rhythm；相关短字段可grid，不相关字段不为填满一行强制并排。
- Error inline显示；focus ring清晰；disabled/read-only视觉可区分。
- Footer只包含当前context动作，primary靠右/全宽取决于viewport和surface。

### Task Drawer

- Desktop：右侧420–520px，保留背后list context。
- Mobile：full-screen sheet，header与action footer可sticky，中间body独立scroll。
- 信息顺序：identity/status → essential fields → collaboration → result/evidence → comments/history。
- 默认primary由当前任务阶段决定；“保存任务”与“提交工作结果”不得同时看起来都是primary。
- Drawer成为Task inspect/edit/work-result的canonical pattern；不修改Server Action和task semantics。

### Dialog

- 用于创建、确认、短提交；复杂持续编辑转Drawer或page detail。
- Desktop max-width按内容分small/medium；mobile保持17px边距或full-screen sheet。
- 一个primary；close有accessible name；danger确认不使用普通primary色。

## 9. Pattern Targets

| Pattern | V5 target |
|---|---|
| Section header | eyebrow可选；H2 + concise note + one action；不重复index/icon/badge |
| Toolbar | filters left, object actions right, overflow menu last |
| Task row | title/status/owner/deadline/next action可扫读；详情按需展开 |
| Project workspace | header + facts rail + object navigation + main task surface |
| Metric | number + meaning + delta/evidence；不做装饰性大数字 |
| Empty state | 说明当前状态 + one next action；不套虚线Card再套Card |
| AI suggestion | evidence → interpretation → recommended action；明确advisory |
| Review evidence | timeline/reading flow，少border，多divider/measure |

## 10. CSS Compatibility and Migration Decision

### Options

| Option | Verdict | Reason |
|---|---|---|
| A. 第六层visual override | REJECT | 继续EOF append会复制Phase 3已冻结的cascade war。 |
| B. 直接逐View重写旧owner CSS | PARTIAL | owner正确，但没有先建立共享token/primitive会继续漂移。 |
| C. V5 tokens/foundation + bounded View migration | **ADOPT** | 小语义层 + 明确owner，允许一View一View收回legacy selector。 |
| D. 一次重写7,242行 | REJECT | blast radius过大，无法区分设计变化与回归。 |

### Target ownership

建议未来文件边界：

```text
app/styles/v5/tokens.css
app/styles/v5/primitives.css
app/styles/v5/shell.css
app/styles/v5/team-today.css
app/styles/v5/team-projects.css
app/styles/v5/overlays.css
app/styles/v5/team-secondary.css
app/styles/v5/personal.css
app/styles/v5/support.css
```

这是ownership建议，不要求一次创建全部文件。只有当对应Phase开始并确有样式时创建。

Phase 5.1A已将第一批实际文件收敛为`app/styles/v5/tokens.css`与`app/styles/v5/team-shell.css`；`primitives.css`延后到出现第二个稳定V5 consumer时。Team Shell必须使用`team-workspace-app`唯一root，避免影响Personal/Management/Settings；完整selector、retirement、responsive、snapshot与computed contract见`docs/PHASE5_SHELL_MIGRATION_AUDIT.md`。

### Phase 5.1B implemented first pass

`app/styles/v5/tokens.css`现已成为repository-owned V5 token foundation，只定义全新`--v5-*`变量，不覆盖legacy token：

| Role | Implemented values |
|---|---|
| Surface | app `#f4f5f2`; canvas `#fbfcf9`; subtle `#eef1ed`; elevated `#ffffff`; selected `#e4eee8` |
| Text | primary `#18211c`; secondary `#5f6963`; tertiary `#7b847f` |
| Border | subtle `#dce2dd`; strong `#bcc8c0` |
| Accent | base `#245f49`; hover `#1c4d3b`; soft `#e4eee8` |
| Status | success `#2f6a52`; warning `#9a671f`; danger `#a84737`; info `#456b83` |
| Spacing | `4 / 8 / 12 / 16 / 24 / 32 / 48px` |
| Radius | control `8`; card `10`; panel `12`; overlay `14`; full `999px` |
| Type | Display `40/700/1.08`; H1 `32/700/1.15`; H2 `22/680/1.28`; H3 `17/650/1.4`; Body `14/400/1.6`; Small `12/450/1.5`; Label `12/650/1.4`; Metric `28/700/1.1` |
| Elevation / motion | popover `0 12px 30px rgba(24,33,28,.1)`; overlay `0 24px 64px rgba(24,33,28,.18)`; `140ms / 180ms ease` |

本阶段只消费Shell所需roles；未为使用已定义token而迁移Button、Form、Card、Today/Projects body或overlay。加载顺序位于既有Foundation、Globals、Light OS、Company Pilot与IA之后：`tokens.css` → `team-shell.css`。所有59个V5 Team Shell rule / 64个selector均由`.team-workspace-app`root限定，裸Shell selector与`!important`均为0。

当前ownership是bounded compatibility bridge：跨Personal/Management/Settings的legacy shared rules继续存在，Team由唯一semantic root取得winner；8个已被V5完整接管的Team-only rule occurrence、17个declaration已从legacy owners删除。待其他surface迁移后，shared rules才有进一步retirement机会。

### Phase 5.2A Team Today contract

Phase 5.2B目标模型已经冻结为：Page Identity → Operating Plan State → Top 3 Primary Canvas → Quick Capture Utility → Remaining Work Map → Attention / AI Evidence → Results Evidence Footer。

现有Today DOM顺序已经满足该层级，因此产品JSX预期diff `NONE`。状态与业务派生继续由当前`TodayView.js`拥有；V5只通过新`app/styles/v5/team-today.css`取得presentation ownership。

关键设计contract：

- Page primary是state-aware的：未提交时由默认open的Plan workflow提供primary；submitted时不制造永久CTA，Top 3成为主视觉。
- Top 3是唯一primary work canvas；Quick Capture保留可见但降为utility。
- Plan Status是flat operating bar，不是Card；Daily Plan只在open时保留conditional workflow surface。
- Task Map是metadata + group heading + rows，不伪装成tabs。
- Waiting/Collaboration是operational signal；AI Evidence是低于真实状态的annotation。
- Results使用divider与compact list成为自然evidence footer。
- submitted baseline的full-outline/rounded structural surfaces从`6/6`降至`2/2`；Plan open时最多`3/3`；Today body shadow继续0。
- `today-task-status/status-pill=STATUS`、`today-task-kind=TYPE`、`scope-chip=SCOPE`、section数字=`COUNT`，不得混成pill soup。
- 390顺序保持Plan → Top 3 → Quick Capture → Map → Attention → Results；不新增Client折叠状态，不改变Bottom Nav/Shell。

完整DOM、9个form节点、Daily Plan八状态、CSS winner/retirement、responsive、snapshot与computed contract见`docs/PHASE5_TODAY_MIGRATION_AUDIT.md`。

### Phase 5.2B implemented Team Today owner

`app/styles/v5/team-today.css`现为Team Today唯一V5 presentation owner：620 lines、100 rules、132 selector entries、283 declarations，132/132均以`.team-workspace-app`root开头；bare selector、`!important`、`:has()`、route/href selector与新增token均为0。

实现保持`TodayView.js`SHA不变。Top 3在1440使用856px primary canvas，Quick Capture使用280px subtle utility；Plan Status、Task Map、Attention与Results改为divider-led continuous work surface。submitted closed三档full-outline/rounded均从`6/6`降至`2/2`，Plan open为`3/3`，shadow保持0，常驻pill-like semantic surface收口为1个真实status。

Globals、Light OS与IA中V5已完整接管的92个current legacy rule occurrence、133个selector entry与238个declaration已同commit退役；shared Button/Form/Empty/Status/MemberPicker、Drawer/Dialog与historical dead Today selector未动。完整review见`docs/PHASE5_TODAY_IMPLEMENTATION_REVIEW.md`。

### Phase 5.3A Projects + Task interaction contract

Project的目标对象正式冻结为`PROJECT WORKSPACE CANVAS`，不是更大的Project Card。目标层级为Project Identity → Operational Facts → Collaboration → Project Work → Project Governance → Optional Delivery Outer Bridge。

当前deterministic fixture在390/1024/1440均有9个full-outline/rounded Projects structural surfaces，其中每个active Project占7个；Task上下文嵌套full-outline depth为2，shadow为0。5.3B目标为fixture page最多2个、每Project最多1个明确boundary、Task depth最多1且shadow继续0。

当前每个Projects Task永久显示5个select/input/textarea、1个collaborator disclosure和1个Save，并同时显示Result/Comment；fixture Task Row为desktop 264px、tablet 314px、mobile 692px。目标是scan first、URL-addressable inspect、edit on demand；永久Task form controls目标为0，不能用CSS隐藏功能。

`SHARED TASK DRAWER = RECOMMENDED`，但实施必须与Projects Canvas拆开：

- `5.3B`只建立`app/styles/v5/team-projects.css`和Project Canvas/facts/control/governance/Delivery outer presentation。
- `5.3C`机械提取Today TaskEditDrawer，接入Projects已存在的`task` query和`returnView=projects`，并由`app/styles/v5/task-overlay.css`成为Today+Projects两个稳定consumer的Team-scoped owner。

FormDialog当前有10个consumer files、29个direct call sites，无footer node。5.3不授权global FormDialog JSX/API重写；5.3C只可在现有native dialog DOM上做Team-scoped presentation。Delivery只迁outer bridge，cohort/group/learner/day-plan/exception internals延后。

完整DOM/action/field/hidden/permission、CSS owner、snapshot与runtime matrix见`docs/PHASE5_PROJECTS_INTERACTION_AUDIT.md`。

### Phase 5.3B implemented Team Projects owner

`app/styles/v5/team-projects.css`现为Team Projects唯一V5 presentation owner：670 lines、106 rules、128 selector entries、325 declarations；128/128均以`.team-workspace-app`root开头，bare selector、`!important`、`:has()`与新增token均为0。

`ProjectsView.js`只增加presentation class、小型grouping wrapper与read-only facts hierarchy；17个action、87个named field、31个hidden name、22个required、17个form、11个native details/summary、12个FormDialog、2个CommentThread与2个ID的静态contract保持一致。Project Identity → Lifecycle → Facts/Collaboration → Work → Governance → Optional Delivery Outer Bridge成为当前阅读顺序；New Task是Project context primary，Owner/Scope Save降为settings action。

390/1024/1440的Projects page structural full-outline/rounded均从`9/9 → 1/1`，单Project从`7/7 → 1/1`，Task nested depth从`2 → 1`，shadow保持0，pill-like semantic从`7 → 1`。MemberPanel已flatten；Delivery只迁outer bridge，enabled internals未做visual acceptance。

Task permanent editor保持`5 fields + 1 collaborator disclosure + 1 Save`；1440/1024/390 Task高度为255/328/650px。5.3B没有用CSS隐藏控件，也没有开始shared Drawer；最终scan-first interaction仍属于单独的5.3C。

Globals、Light OS与Company Pilot中被V5完整接管的Project/Delivery selector arms已同commit精确退役或split；Report/Tools/shared consumers和dormant `.task-collaboration-grid`保留。完整source、CSS、visual、computed与runtime evidence见`docs/PHASE5_PROJECTS_IMPLEMENTATION_REVIEW.md`。

### Phase 5.3C implemented shared Task overlays

`components/team-workspace/TaskEditDrawer.js`现为Today与Projects共用的Task object surface。Today保留完整既有编辑字段与历史说明；Projects继续只编辑assignee/collaboration/waiting/priority/status/blocker，title/summary/workType/projectId仍为hidden values与read-only inspect metadata。Permission predicate、Result、Comment、latest result、returnView与task query/anchor contract均保持既有语义。

Projects Task Row已完成`SCAN FIRST → INSPECT → EDIT ON DEMAND`：永久controls从`5 fields + disclosure + Save → 0`，显式action为1个Link。1440/1024/390高度从`255/328/650 → 111.88/111.88/178.25px`；Card Soup继续page 1、Project 1、depth 1、shadow 0，信息没有被clipping或删除。

`app/styles/v5/task-overlay.css`为333 lines、40 rules、53 selector entries、185 declarations；53/53均以`.team-workspace-app`开头，bare selector、`!important`、`:has()`、route selector与new token均为0。Desktop Drawer为540px right-side 100dvh surface、mobile为100%/100dvh edge-owned surface，panel独立滚动并只有sticky header；sticky footer没有实现或声明。Team FormDialog为560px/358px bounded short transaction；global shared FormDialog owner继续服务non-Team consumers。

Globals精确退役12个完整Task Drawer rules / 14 selector entries / 49 declarations，Light OS退役1/1/1；legacy Task Drawer residue为0。完整implementation、permission、density、visual、CSS retirement与runtime evidence见`docs/PHASE5_TASK_OVERLAY_IMPLEMENTATION_REVIEW.md`。

### Phase 5.4A Team secondary views contract

五个secondary surface必须保持不同信息对象：Review=`EVIDENCE READING SURFACE`，Tools=`UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY`，Knowledge=`RESOURCE INDEX`，Runs=`EXECUTION TRACE / LOG`，Content=`PRODUCT BOUNDARY STATE`。共同语言只包括type、spacing、divider、V5 token、surface discipline和action hierarchy；禁止一套generic Card/List/Page套五页。

Review authority冻结为`observed evidence + submitted record > derived daily/weekly synthesis > AI growth suggestion`。当前源码虽有4个`card dashboard-focus-panel` class，runtime只有growth item仍是完整圆角边界，导致AI建议成为唯一Card。5.4B目标是Review body full-outline/rounded/shadow均为0，Daily成为subtle primary evidence surface，History是document rows，Growth是plain annotation。

Tools当前为6个等权shortcut Card + 1个带shadow external Card，目标为compact utility rows + 1个external capability boundary，整体`7/7/1 → 1/1/0`。Knowledge保持resource rows且visibility不变成status；Runs从per-run Card改trace rows；Content保持克制boundary message。

实施必须拆分：

- `5.4B`只允许Review，新增`app/styles/v5/team-review.css`并仅做bounded presentation class；
- `5.4C`再处理Tools/Knowledge/Runs/Content，新增`app/styles/v5/team-secondary.css`，Content只允许一个unique root class，其他三页优先CSS-only。

两个V5 owner都必须100% `.team-workspace-app` scoped，bare selector、`!important`、`:has()`、route selector和new token均为0。Team-only legacy arms同commit退役；Personal/Management shared owner保留到Phase 5.5/5.6。完整DOM、winner、card count、snapshot/computed和runtime contract见`docs/PHASE5_SECONDARY_TEAM_VIEWS_AUDIT.md`。

### Phase 5.4B implemented Team Review evidence surface

Team Review现已按冻结顺序形成`Page Identity → Daily Evidence → Weekly Pattern → Submitted History → Growth Evidence`。Daily为subtle current-evidence summary，Weekly为periodic synthesis，History为full-width document audit rows，Growth为低权重plain annotation；业务算法、字段、排序、文案、route与permission均未改变。

`app/styles/v5/team-review.css`为265 lines、38 rules、47 selector entries、139 declarations；47/47 selector均以`.team-workspace-app`开头，bare/`!important`/`:has()`/route selector/new token均0。IA层精确退役8个完整Review rules、16个Review selector arms、18个declarations和1个`!important`；Workflow mixed arms保留。Globals/Light shared owners继续服务Personal/Management，退出条件明确为Phase 5.5/5.6对应consumer migration。

390/1024/1440 Review body Card Soup从`1/1/0 → 0/0/0`，nested outline depth 0、overflow 0。只定向更新Review 390/1440两张PNG并在三份Team computed contract中增加`reviewWorkspace/reviewPrimary/reviewHistory`；其他52张PNG diff0。完整implementation evidence见`docs/PHASE5_REVIEW_IMPLEMENTATION_REVIEW.md`。

### Phase 5.4C implemented Team secondary surfaces

Tools、Knowledge、Runs、Content已分别落实为`UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY`、`RESOURCE INDEX`、`EXECUTION TRACE / LOG`与`PRODUCT BOUNDARY STATE`；它们共享V5 type、spacing、divider和token纪律，但没有被抽象成generic secondary framework。

`app/styles/v5/team-secondary.css`为282 lines、37 rules、39 selector entries、158 declarations；39/39 selector均以`.team-workspace-app`开头，bare/`!important`/`:has()`/route selector/href selector/new token均0。Tools、Knowledge、Runs均为CSS-only；Content只增加`team-content-boundary` root class。业务数据、env、permission、href、ID、copy、route与empty state均未改变。

Tools三档Card Soup从`7/7/1 → 1/1/0`；Knowledge保持`0/0/0`；Runs从`1/1/0 → 0/0/0`；Content保持`0/0/0`。Light OS与Company Pilot精确退役9个Team Tools rules / 12 selector arms / 24 declarations，并机械split 3个mixed arms；Personal Knowledge/Runs与Projects Delivery等真实shared consumers继续保留legacy owner及明确退出条件。

### Phase 5.5A Personal parity contract

Phase 5.5的收敛目标冻结为`VISUAL SYSTEM PARITY + CSS OWNERSHIP CONVERGENCE + LEGACY RETIREMENT`，不是Team feature parity或两套产品DOM合并。Personal现有Today、Projects、Task、Content、Knowledge、Runs、Review、FormDialog能力、全部Server Action、human confirmation和query语义保持不变。

5.5B应给当前`page-shell workspace-app`增加 additive `.personal-workspace-app`semantic root；不删除旧class，不把`.team-workspace-app`扩大为generic `.workspace-app`。未来Personal V5 selector要求root-scoped 100%，bare/`!important`/`:has()`/route selector/new Personal token均0，直接复用现有`--v5-*`。

Personal目标模型冻结为：

- Shell = `PERSONAL OPERATING SHELL`；
- Today = `PERSONAL OPERATING HOME`，权力顺序为Immediate Work > Operational Attention > Planning > Project Context > Codex Evidence > Summary Metrics；
- Projects = `PERSONAL PROJECT WORKSPACE`；
- Task = independent rich Personal Task object，5.5只做visual migration，保留native details，不采用Team Drawer；
- Content = `PERSONAL CONTENT WORKFLOW`；
- Knowledge = `HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`；
- Runs = `EXECUTION EVIDENCE + CANDIDATE ACCEPTANCE`；
- Review = `PERSONAL EVIDENCE REVIEW`；
- Dialog = existing FormDialog DOM/API下的Personal-scoped V5 transaction overlay。

建议owner为`personal-shell.css`、`personal-today.css`、`personal-projects.css`、`personal-knowledge.css`、`personal-secondary.css`，由5.5B/5.5C/5.5D三次implementation交付，5.5E只做closure。完整产品能力、Knowledge submode、CSS legacy exit、Card Soup、59 PNG/6 computed inventory和三档runtime contract见`docs/PHASE5_PERSONAL_PARITY_AUDIT.md`。

### Phase 5.5B implemented Personal Shell + Today

Personal root已additive增加`.personal-workspace-app`；`personal-shell.css`与`personal-today.css`分别成为Personal App Chrome/FormDialog和Personal Today的明确V5 owner。两份CSS合计115 rules / 140 selector entries / 397 declarations，140/140 root scoped，bare/important/has/route/href/new token均0。

Personal Today保持原DOM与全部对象，但视觉authority收口为Immediate Work → Attention → Planning → Projects → Codex → Metrics。Card Soup三档从`7/7/0 → 2/2/0`，metric full-outline从4降到0，outlined nesting维持1。Globals同步退役16 rules / 18 selector entries / 48 declarations；Review/Management/Settings仍使用的shared owner明确保留。

新增Personal New Task Dialog 390/1440两张PNG，最终61 PNG；三份Personal computed contract增加shell/Today primary/dialog guards。Team、Management、Settings与Login snapshot diff0。完整证据见`docs/PHASE5_PERSONAL_SHELL_TODAY_IMPLEMENTATION_REVIEW.md`。

### Phase 5.5C implemented Personal Projects + Task

`app/styles/v5/personal-projects.css`现为Personal Projects与rich Personal Task的明确V5 owner：643 lines、103 rules、135 selector entries、301 declarations；135/135均以`.personal-workspace-app`root限定，bare/`!important`/`:has()`/route/href selector/new token均为0。

PersonalProjectsView只增加`.personal-projects-workspace`与`.personal-project-object`两个presentation hook；PersonalTaskCard、ProjectTimeline、Today、actions、domain helper与原Personal fixture均保持source diff 0。Personal Task继续使用native details与既有FormDialog，不采用Team Drawer；checklist、metrics、dependency、Codex、candidate、comment、schedule、run及project lifecycle能力不变。

Globals精确退役41 rules / 49 selector entries / 130 declarations及1个`!important`。Timeline与generic Task base仍有Personal Today真实消费者，因此按`KEEP` / `SPLIT`处理，不做破坏性清理。新增独立Personal Projects deterministic fixture，不污染Today；新增7张PNG，最终68 PNG / 6 computed，连续两次visual full run diff0。完整证据见`docs/PHASE5_PERSONAL_PROJECTS_TASK_IMPLEMENTATION_REVIEW.md`。

### Phase 5.5D Checkpoint A implemented Personal Knowledge

Personal Knowledge 已成为 `HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`。Overview、Organize、Distill、Questions、Documents与Intakes继续保持原路由、表单、Action与human confirmation语义；11 forms、5 FormDialog、11 action occurrences / 9 unique actions保持。AI Proposal、Intake、Question answer与Document revision均不会自动取得confirmed authority。

`app/styles/v5/personal-knowledge.css`为674 lines、99 rules、130 selector entries、343 declarations；130/130 root scoped，bare/`!important`/`:has()`/route-href selector/new token均0。Overview、Organize/Distill、Document Review最终均为`1/1/0` Card Soup，maximum outlined nesting 1。

Globals最终退役99 rules / 119 selector entries / 304 declarations；Light OS仅split 1个mixed `.knowledge-grid` arm。Knowledge legacy residue为0；仍有真实消费者的app-wide foundation/Dialog/Form owner保留到对应surface migration。最终72 PNG / 6 computed，browser `81/81`，两轮visual均`76 passed / 38 skipped`、diff0。完整证据见`docs/PHASE5_PERSONAL_KNOWLEDGE_SECONDARY_IMPLEMENTATION_REVIEW.md`。

### Phase 5.5D Checkpoint B implemented Personal secondary surfaces

Content、Runs与Review分别落实为`PERSONAL CONTENT WORKFLOW`、`EXECUTION EVIDENCE + CANDIDATE ACCEPTANCE`与`PERSONAL EVIDENCE REVIEW`。三个既有section各只增加一个bounded root hook；Content五阶段与项目交接、Runs四态/native details/显式accept、Review daily/weekly只读builders均保持原业务contract。

`app/styles/v5/personal-secondary.css`为447 lines、68 rules、79 selector entries、226 declarations；79/79 root scoped，bare/`!important`/`:has()`/route-query-href selector/new token均0。Card Soup最终为Content `1/1/0`、Runs `0/0/0`、Review `0/0/0`，maximum outlined nesting 1。

本Checkpoint相对`b26844a`额外从Globals / Light OS / Company Pilot / IA退役`13/5/0/3 rules`、`19/6/0/5 selector entries`与`46/7/0/9 declarations`，`!important` delta均0。Personal Review不再取得旧Team Today/card presentation；`dashboard-panel-heading`与shared foundation因Management等真实消费者`KEEP UNTIL 5.6`。

已有Content 2、Runs 2、Review 3张PNG定向更新，PNG仍72且新增0；三份既有computed JSON只增加`personalRunRow`，computed仍6。Browser新增9个三档supported cases并把Projects browser fixture隔离到test-only copy；`90/90` PASS，supported `#418`/runtime/overflow均0。完整证据仍见`docs/PHASE5_PERSONAL_KNOWLEDGE_SECONDARY_IMPLEMENTATION_REVIEW.md`。

### Phase 5.5E Personal ownership closure

Personal Workspace最终形成one-owner-per-surface：Shell=`personal-shell.css`，Today=`personal-today.css`，Projects + rich Personal Task=`personal-projects.css`，Knowledge=`personal-knowledge.css`，Content/Runs/Review=`personal-secondary.css`。`task-overlay.css`严格为Team Task overlay owner；Personal FormDialog继续使用shared native dialog foundation，不复制overlay系统。

五个Personal owner共483 selector entries，483/483 root scoped；harmful dual presentation owner、temporary product layer、new token definitions、`!important`、ID、`:has()`与route/href/query selector均为0。Personal Review退休四组old Team/dashboard/card presentation hooks；Globals额外退休2 rules / 5 selectors / 3 declarations，Light OS split 1个Management mixed arm。`workspace-shell`、section typography、Task/status/form/dialog继续作为shared foundation；Management/Settings/Login真实presentation residue明确`KEEP UNTIL 5.6`。

普通Personal browser fixture现使用test-only output副本；72 PNG与6 computed前后hash一致、snapshot modification 0。Unit `151/151`、build PASS、browser `90/90`、visual两轮均`76 passed / 38 skipped`且diff0。完整consumer graph、A/B/C/D classification、collision/specificity与deferred table见`docs/PHASE5_PERSONAL_CLOSURE_AUDIT.md`。

### Phase 5.6B implemented Management control room

Management已从Dashboard Card Wall收口为`EVIDENCE-BASED MANAGEMENT CONTROL ROOM`，authority固定为Observed Evidence > Derived Management Summary > AI Recommendation。Attention成为首要介入队列；report compliance、Growth、AI annotation、metric scan、Risk index以及Project/Member/Review evidence继续保持原业务顺序、链接和只读语义。

新增唯一`app/styles/v5/management.css`：858 physical lines / 22,377 bytes / 135 rules / 155 selectors / 430 declarations；155/155 root scoped，bare/important/has/ID/route-query-href/new token均0，maximum specificity=`0,4,1`。三档Card Soup从`15/15/1/depth1`降为`5/5/0/depth1`。

Globals退役67 rules / 82 selectors / 172 declarations，Light OS退役19/35/33，Company Pilot与IA无变化。Management已退出`dashboard-panel-heading`和`panel-index`，但Team Projects/Review、Personal Today与DashboardPlanningBoard仍为真实consumer，最终状态为`SPLIT`。

最终74 PNG / 6 computed；更新existing Management三档PNG，新增populated Management 390/1440两张；全部非Management snapshot diff0。Unit `152/152`、build PASS、browser `93/93`、visual连续两次`78 passed / 39 skipped`，supported #418/runtime/overflow为0。完整证据见`docs/PHASE5_MANAGEMENT_IMPLEMENTATION_REVIEW.md`。

定向更新Tools 390/1440两张PNG，新增Knowledge 2、Runs 2、Content mobile 1，共59张PNG；其他52张existing PNG diff0。三份Team computed增加6组secondary guards，既有Review及Core V5 guards diff0。完整implementation evidence见`docs/PHASE5_SECONDARY_TEAM_IMPLEMENTATION_REVIEW.md`。

### No cascade war rules

1. `tokens.css`使用全新V5语义变量，不覆盖旧`--bg/--panel/...`同名变量。
2. 每个View migration commit必须列出target root、旧selector owner、V5 owner和responsive contract。
3. 同一selector不得在legacy与V5重复长期共存；迁移时移动/删除目标旧owner declaration，或通过唯一View root完成有截止期的短期桥接。
4. 禁止在`globals.css`或任一V5文件EOF追加无owner hotfix。
5. 不重排未迁移的18个media blocks。
6. Phase 3 winner contract继续保护untouched surfaces；intentional winner变化必须写入change manifest。
7. 一次只迁移一个bounded surface，untouched screenshots必须diff 0。

## 11. Visual Regression Protocol

Phase 5允许intentional diff，但必须按以下protocol：

1. 使用Phase 5.0.5已完成的repository-owned deterministic clock。
2. 在改动前记录target surfaces、viewports、expected properties与untouched surfaces。
3. 首次实现只更新已批准target screenshots；禁止全量`--update-snapshots`后直接接受。
4. 生成before/after/diff并做人工视觉review。
5. Untouched PNG必须diff 0；runtime/overflow guards保持0。
6. Computed contract只在设计意图明确改变时更新，并逐项说明old→new。
7. Snapshot与对应CSS/visual change同commit，commit message注明intentional visual migration。
8. 更新后立即只读复跑一次，new baseline second-run diff 0。
9. 390/1024/1440至少覆盖shell；目标surface按风险覆盖390/1440，复杂responsive加1024。
10. 任何日期、fixture path、font raster噪声先归一化，不能作为视觉变化接受。

## 12. Accessibility Baseline

Phase 5不得为了视觉降噪删除：visible focus、accessible name、semantic heading、form label、status text、contrast、touch target和reduced motion。颜色不能是状态的唯一信号；Mobile interactive target建议不小于44px。

## 13. Implementation Gate

`Phase 5.0.5 — Repository-owned deterministic visual clock`、Phase 5.1–5.4与Phase 5.5A–5.5E均已关闭。Personal Workspace V5=`CLOSED`，Phase 5.5=`COMPLETE`；Phase 5.6=`IN PROGRESS`，5.6B Management=`COMPLETE / PASS`，5.6C Settings=`COMPLETE / PASS`，5.6D Auth=`READY / NOT STARTED`。

Product source modification：`5.5B PERSONAL ROOT/TODAY HOOKS + 5.5C TWO BOUNDED PROJECT PRESENTATION HOOKS + 5.5D CHECKPOINT A FIVE BOUNDED KNOWLEDGE PRESENTATION HOOKS + CHECKPOINT B THREE BOUNDED SECONDARY ROOT HOOKS + 5.5E SAFE REVIEW PRESENTATION HOOK RETIREMENT + 5.6B BOUNDED MANAGEMENT PRESENTATION HOOKS + 5.6C ONE SETTINGS SEMANTIC ROOT PER PAGE / BUSINESS CONTRACT UNCHANGED`。

CSS modification：`ROOT-SCOPED PERSONAL SHELL/TODAY/PROJECTS/KNOWLEDGE/SECONDARY OWNERS + ROOT-SCOPED MANAGEMENT OWNER + ROOT-SCOPED SETTINGS OWNER + APPROVED PERSONAL/MANAGEMENT/SETTINGS LEGACY RETIREMENT`。

Phase 5.5C snapshot change：existing Projects 390/1440定向更新；新增Projects 1024、expanded Task 390/1440、Edit Dialog 390/1440、closing 1440、done 390共7张；三份Personal computed contract新增有限Project/Task guards。全部untouched baseline diff 0。

Phase 5.5D Checkpoint B snapshot change：existing Content 390/1440、Runs 390/1440、Review 390/1024/1440共7张定向更新；新增PNG 0；三份existing Personal computed只增加`personalRunRow`。全部untouched baseline diff 0。

Phase 5.5E snapshot change：`NONE`；72 PNG与6 computed contracts前后SHA-256 manifest一致，Team/Management/Settings/Login diff0。

Phase 5.6B snapshot change：existing Management 390/1024/1440三张定向更新；新增populated Management 390/1440两张；三份existing Management computed只更新target object并增加一个`managementMain` guard。全部非Management baseline diff 0。

Phase 5.6C snapshot change：existing Members、Workflow Settings、Integrations 390/1440共6张定向更新；新增Workflow Settings 1024、Local Workspaces 390/1440、Local Workspaces danger 390共4张。Computed contract未修改；全部非Settings baseline diff 0。

Settings owner contract：`app/styles/v5/settings.css`为933 lines / 22,638 bytes / 146 rules / 197 selector entries / 424 declarations；197/197 selector以`.settings-page`开头，bare/`!important`/`:has()`/ID/route-href/new token均为0，max specificity=`0,4,0`。四页分别保持People/Role Administration、Rule Configuration、Connection Truth + Configuration与Local Workspace Lifecycle Administration。

Verification：`npm test 153/153 PASS`；build PASS；browser `96/96 PASS`；visual连续两次`82 passed / 44 skipped`；78 PNG与6 computed contracts PASS；supported-product hydration、final runtime/console/ReferenceError/horizontal overflow均为0。

Stop point：Phase 5.6B与5.6C均已`COMPLETE / PASS`。Phase 5.6=`IN PROGRESS`；Settings现已FROZEN，5.6D Auth=`READY / NOT STARTED`。未merge main、未部署阿里云。
