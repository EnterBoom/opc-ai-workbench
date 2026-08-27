# Phase 5 — Visual System Roadmap

日期：2026-08-25

状态：`PHASE 5.6 IN PROGRESS / 5.6B MANAGEMENT COMPLETE / 5.6C SETTINGS COMPLETE`

Primary direction：`Precision Work OS`

## 1. Scope Lock

Phase 5解决视觉系统与bounded interaction presentation，不重新定义产品。

### P0 MUST CHANGE

- V5 semantic tokens：color/type/spacing/radius/surface/shadow。
- App shell：desktop sidebar、global command/search、workspace context、mobile Bottom Navigation。
- Primitive hierarchy：Primary/Secondary/Tertiary/Danger、inputs、status、divider、canvas/card。
- Team Today：Command Center、Top 3、Quick Capture、Attention、Results。
- Team Projects：Project Workspace、task list/detail、project facts、actions。
- Task Drawer / Result Dialog：shared form/action/overlay contract。
- 390/1024/1440 responsive composition与visual regression protocol。

### P1 SHOULD CHANGE

- Team Review：evidence reading rhythm。
- Team Tools与secondary team views：launcher hierarchy。
- Personal Today/Projects visual parity。
- Personal Knowledge workflow progression与human confirmation emphasis。
- Personal Review/Content/Runs按同一type/surface系统收口。

### P2 NICE TO HAVE

- Members、Workflow Settings、Integrations统一App Chrome与form rhythm。
- Login视觉收口。
- Management在不变成员工监控/BI Dashboard的前提下使用受控command-system pattern。
- hover/press/empty/error polish与icon consistency。

### OUT OF SCOPE

- Task/Project/Knowledge/Review业务语义。
- route/query/权限/role surface变化。
- Server Action、backend、database、Migration、Supabase或Feishu行为。
- Context/state manager/UI framework。
- dark mode、多主题、营销站、复杂动效或AI glow。
- 一次重写全部legacy CSS。
- 因视觉方便清理dead code或拆actions。

## 2. Migration Order

**TEAM FIRST**。Team Workspace是核心生产surface；Personal只能在Team patterns稳定后迁移，避免Personal先形成新系统、Team继续旧视觉。

```text
5.0   Visual Product Direction / Design System Audit       COMPLETE
5.0.5 Deterministic Visual Clock                           COMPLETE / PASS
5.1A  V5 Foundations / Team Shell Contract Audit           COMPLETE / READY
5.1B  V5 Foundations / Team Shell Implementation           COMPLETE / PASS
5.2A  Team Today Migration Contract Audit                  COMPLETE / READY
5.2B  Team Today Command Center Implementation             COMPLETE / PASS
5.3A  Projects + Task Interaction Contract Audit           COMPLETE / SPLIT READY
5.3B  Projects Workspace Canvas                            COMPLETE / PASS
5.3C  Shared Task Drawer + Team Dialog Presentation        COMPLETE / PASS
5.4A  Review / Tools / Secondary Views Contract Audit     COMPLETE / SPLIT READY
5.4B  Team Review Evidence Surface                         COMPLETE / PASS
5.4C  Tools + Knowledge + Runs + Content                   COMPLETE / PASS
5.5A  Personal Parity + Legacy Retirement Contract        COMPLETE / READY
5.5B  Personal Shell + Today                              COMPLETE / PASS
5.5C  Personal Projects + Task                            COMPLETE / PASS
5.5D  Personal Knowledge + Secondary Views                COMPLETE / PASS
5.5E  Personal Closure                                    COMPLETE / PASS
5.6   Settings / Management / Login                       IN PROGRESS
5.6B  Management Evidence-Based Control Room              COMPLETE / PASS
5.6C  Settings Configuration Workbench                    COMPLETE / PASS
5.6D  Auth                                                 NOT STARTED
5.7   Visual Closure Audit                                NOT STARTED
```

## 3. Phase 5.0.5 — Deterministic Visual Clock

### Goal

把当前未提交的process-level clock变成repository-owned、test-only、可在不同日期重复运行的visual server clock。

### Allowed scope

- visual test config / helper。
- 明确的fixed baseline instant。
- server process env/preload wiring。
- clock self-check与visual read-only rerun。

### Forbidden

- fake clock进入product bundle。
- 修改production date semantics。
- 产品视觉snapshot update；仅允许test portability normalization对应的定向baseline更新。
- CSS/JSX/fixture内容变化。

### Acceptance

- 没有外部临时时钟也能得到42 passed / 12 skipped。
- 38 PNG diff 0、6 computed PASS。
- fixture hash不变；跨自然日复跑稳定。
- `Date.now/new Date/Date.parse/Date.UTC`基础contract可用。

**PHASE 5.0.5 STATUS: `COMPLETED / PASS（2026-08-25）`**。

Repository-owned clock固定为`2026-08-24T12:00:00+08:00` / `Asia/Shanghai`。只有Team与Personal visual Next server加载`tests/visual/fixed-time.cjs`；visual mock只通过`OPC_VISUAL_FIXTURE_DATE=2026-08-24`固定fixture业务日期，不加载clock。普通browser mock/Next、`npm start`与production runtime继续使用真实时间。

Date Proxy contract覆盖`new Date()`、`Date.now()`、`Date()`、explicit constructor、`Date.parse()`、`Date.UTC()`、prototype与`instanceof`；未设置env时no-op，非法时间fail-fast。Personal Content路径在visual DOM normalization层转换为repo-relative文本，定向更新2张portability-only baseline；产品UI、fixture数据与CSS未修改。

标准`npm run test:visual`连续两次均为`42 passed / 12 skipped`；38 PNG diff 0、6 computed PASS、runtime/overflow guards 0。

## 4. Phase 5.1 — V5 Foundations / Tokens / Shell

### Phase 5.1A contract status

`docs/PHASE5_SHELL_MIGRATION_AUDIT.md`已完成current DOM、五层selector/property winner、responsive matrix、legacy retirement、snapshot与computed migration contract。Verdict：`READY FOR V5 SHELL IMPLEMENTATION`。

5.1B只允许新增`v5/tokens.css`与`v5/team-shell.css`，并给正常TeamWorkspace root增加唯一`team-workspace-app`class。该class是隔离Team与共享同一`.workspace-nav/.workspace-shell`的Personal、Management、Workflow Settings所必需；不增加component/provider/framework。全站primitives、Today body与其他View不在5.1B。

### Target

- 新V5语义token，不覆盖旧变量名。
- Team Shell实际消费的surface/type/spacing/radius/motion roles；全局Button/input/status primitive继续冻结。
- Team Desktop/Tablet/Mobile App Chrome。
- Support shell统一方案先限定Team routes，不顺带迁Personal页面。

### Risk

Shell与primitive跨全部页面，blast radius最高。不得同时重做Today内容。

### Acceptance

- 390/1024/1440 shell before/after批准。
- Login/Personal/Management等untouched page content不发生非预期diff。
- nav role/permission/route不变。
- mobile Bottom Nav与Drawer layering继续通过。

### Phase 5.1B closure

Implementation commit：`288c3627f440be6dc9e6767a0ddf4f9e9e697634`。

- 正常TeamWorkspace root已增加唯一`.team-workspace-app`，DOM、route、permission与交互未变。
- 新增57个`--v5-*`变量；Team Shell共59 rule / 64 selector，root-scoped 100%，裸Shell selector 0，`!important` 0。
- 退役8个Team-only legacy rule occurrence / 17 declarations；共享legacy rules继续服务Personal/Management/Settings。
- 1440/1024保持224px persistent rail与1168/764px canvas；390保持5列fixed Bottom Navigation、16px gutter与safe-area bottom spacing。
- ScopeBanner已降为无完整border/radius的context rail；WorkspaceTools成为Team-scoped tertiary utility。业务View body、global Button/Form/Card、Drawer/Dialog本体均未迁移。
- 定向更新9张`TEAM_SHELL`与2张`OVERLAY_BACKDROP_ONLY` PNG；25张untouched PNG diff 0；Team computed仅`workspaceShell/workspaceNav/navLinks`变化，Personal/Management computed diff 0。
- `npm test 126/126`、build、browser `15/15`与连续两次visual `42 passed / 12 skipped`全部通过；runtime/overflow guards 0。

**PHASE 5.1B STATUS: `COMPLETED / PASS — APP CHROME READY`**。

**PHASE 5.2 READY: `YES — NOT STARTED`**。

## 5. Phase 5.2 — Team Today Command Center

### Target

- 一个清楚的page primary。
- Top 3成为main canvas。
- Quick Capture成为utility rail/sheet。
- Plan status、Task Map、Attention、AI Evidence、Results用hierarchy/divider取代Card Soup。
- Drawer功能与视觉暂时保持5.1 contract，完整overlay redesign留给5.3。

### Must preserve

- Today sorting、Top 3、collaborator/waiting_on、daily plan、results。
- Task Drawer真实pointer click。
- DOM/behavior change如非视觉必需则禁止。

### Visual acceptance

- Team Today三档；Team Today card/border count下降有证据。
- Untouched Projects/Review/Tools diff 0。

### Phase 5.2A contract closure

`docs/PHASE5_TODAY_MIGRATION_AUDIT.md`已冻结当前587行TodayView的DOM、业务derivation、9个form节点、全部action/hidden/visible field、Daily Plan八状态、responsive与snapshot/computed contract。

- JSX verdict：`NO CHANGE REQUIRED`。现有顺序已经是Plan → Top 3 → Quick Capture → Task Map → Attention → Results。
- Page primary按report state自然变化：未提交时默认open的Plan workflow提供primary；submitted时不制造永久CTA，Top 3成为主视觉。
- submitted baseline在390/1024/1440均有6个full-outline/rounded Today body surfaces；目标为2个，Plan open时最多3个。Task row divider、form control、Drawer/Dialog不计Card Soup。
- 新V5 owner必须为`app/styles/v5/team-today.css`且100% `.team-workspace-app` scoped；Globals/Light/IA current Today-only rules同commit退役，shared primitive/Drawer/dead selector保持。
- Direct snapshot只允许Today 3张；overlay最多4张backdrop-only；Projects/Review/Tools + 全部non-Team共31张必须diff 0。
- Existing Shell、Button、Drawer/Dialog、Project computed diff 0；只增加有限Today-specific guards。
- Audit baseline：unit 126/126、build PASS、browser final 15/15、visual final42/12且38 PNG diff0、6 computed PASS。两次不同untouched surface的一次性React hydration `#418`在完整复跑均未复现，记录为must-watch harness flake，不属于Today blocker。

**PHASE 5.2A STATUS: `COMPLETED / READY FOR TODAY COMMAND CENTER IMPLEMENTATION`**。

Phase 5.2A audit gate当时结论：`PHASE 5.2B READY = YES`；随后由下节implementation closure完成。

### Phase 5.2B implementation closure

- 新`app/styles/v5/team-today.css`完整取得Team Today presentation ownership；620 lines、100 rules、132 selectors、283 declarations，root-scoped 100%，bare/`!important`/`:has`/new token均0。
- `TodayView.js`SHA保持不变；Top 3成为856px primary canvas，Quick Capture成为280px utility；Plan、Map、Attention、Results由Card改为divider-led work surface。
- 390/1024/1440 submitted Card Soup从`6/6 → 2/2`，Plan open为`3/3`，shadow 0，pill-like semantic surface收口为1。
- 同commit从Globals/Light/IA退役92个current legacy rule occurrence、133个selector entry与238个declaration；shared primitive、Drawer/Dialog与historical dead selector不动。
- 只更新3张Today direct与1张desktop Drawer backdrop；31张untouched PNG diff 0。3份Team computed增加Today guards，Shell/Button/Drawer/Dialog/Project frozen fields diff 0。
- #418已定位为visual helper直接改写date input与React hydration竞争；删除重复的test-only input mutation后，完整visual连续两次`42 passed / 12 skipped`，不使用retry/错误豁免。
- Unit 126/126、build、browser 15/15、computed 6/6与runtime/overflow guards全部PASS。

**PHASE 5.2B STATUS: `COMPLETED / PASS — TODAY COMMAND CENTER READY`**。

**PHASE 5.3 READY: `YES — NOT STARTED`**。

## 6. Phase 5.3 — Team Projects + Task Interaction

### Target

- Project Card转为Project Workspace canvas。
- facts rail合并；task row/detail分层。
- milestone/risk/decision形成同一project object navigation。
- permanent forms降为bounded inspect/edit presentation。
- Task Drawer、Result Dialog、create dialogs和forms使用统一action/footer规则。

### Risk

这是Phase 5最大风险：Projects同时连接Project、Task、collaboration、forms、Drawer/Dialog与mobile responsive；任何视觉迁移都可能误伤Server Action字段、hidden values和权限surface。

### Acceptance

- 所有action/formAction/field/hidden/URL/permission contract静态保持。
- Projects与Drawer 390/1024/1440真实interaction PASS。
- Pageerror/console/ReferenceError/overflow为0。

### Phase 5.3A contract closure

`docs/PHASE5_PROJECTS_INTERACTION_AUDIT.md`已完成1,226行ProjectsView、Today Drawer、FormDialog、CommentThread、17个direct Projects actions + Comment action、全部field/hidden/returnView/ID/aria与真实RLS/RPC权限清单。

结论：`READY / IMPLEMENTATION SPLIT REQUIRED`。

- Project target=`WORKSPACE CANVAS`；不是更大的Card。
- Current card soup=fixture page `9/9`、per active Project `7/7` full-outline/rounded、shadow 0、Task nested boundary depth 2；5.3B target为page最多`2/2`、per Project最多`1/1`、depth最多1。
- Current permanent Task editor=5 visible fields + 1 collaborator disclosure + 1 Save；Task Row为1440/1024/390的264/314/692px；5.3C target为0 permanent form controls。
- `SHARED TASK DRAWER=RECOMMENDED`，但必须作为5.3C。Projects已有task query与action redirect，TeamWorkspace已有focusTaskId，允许bounded plumbing，不需要新route/store。
- 5.3B file=`app/styles/v5/team-projects.css`；5.3C file=`app/styles/v5/task-overlay.css`。不创建generic primitives/overlays/framework。
- Delivery=`OUTER ONLY`；FormDialog global JSX/API保持冻结，避免影响10 files / 29 direct call sites。
- Current Projects PNG只有390/1440；没有1024。Projects overlay pointer/PNG coverage当前为0，必须在相应implementation phase补齐，不能虚报。

**PHASE 5.3B STATUS: `COMPLETE / PASS — PROJECT WORKSPACE CANVAS READY`**。

Implementation closure：新`app/styles/v5/team-projects.css`为100% Team-root scoped owner；Project page/full-outline从`9/9 → 1/1`、单Project从`7/7 → 1/1`、Task depth`2 → 1`、pill-like `7 → 1`、shadow 0。只更新Projects 390/1440两张direct PNG与三份Team computed中的有限Project guards；36张untouched PNG diff 0。ProjectsView的action/form/field/hidden/details/FormDialog/CommentThread静态contract保持，permanent Task editor仍为5 fields + disclosure + Save。完整记录见`docs/PHASE5_PROJECTS_IMPLEMENTATION_REVIEW.md`。

**PHASE 5.3C STATUS: `COMPLETE / PASS — TASK INTERACTION CLOSED`**。

### Phase 5.3C closure

- Shared `TaskEditDrawer`直接服务Today与Projects；URL query仍是selected Task source of truth，没有新route、store或Context。
- Projects永久Task controls从`5 fields + disclosure + Save`降为0；Task Row只有1个inspect Link。三档Task高度为`111.88 / 111.88 / 178.25px`（1440/1024/390），信息完整、overflow 0。
- Today field/action/history-note parity与Projects hidden/edit capability均由source contract锁定；readonly actor可以inspect并继续访问Result/Comment。
- `task-overlay.css`100% Team-root scoped，legacy Task Drawer owner已从Globals/Light精确退役；shared global Dialog rules继续服务non-Team consumer。
- 新增Projects Drawer 2张与7类Dialog × 2 viewport共14张；定向更新Projects main、Today Drawer/Result与Team computed。Current 54 PNG / 6 computed contracts，最终连续两轮`58 passed / 20 skipped`、diff 0。
- Browser扩为`24/24 PASS`，覆盖三档Projects Drawer/Result/close anchor、七类Dialog和readonly direct search URL；runtime/hydration/overflow error均0。
- 完整证据见`docs/PHASE5_TASK_OVERLAY_IMPLEMENTATION_REVIEW.md`。

## 7. Phase 5.4 — Team Secondary Views

- Review使用evidence/reflection/decision reading rhythm。
- Tools使用priority launcher，不再六张等权Card。
- Content/Knowledge/Runs兼容路由只做视觉收口，不改Team IA。
- Owner/Member surface保持。

### Phase 5.4A contract closure

`docs/PHASE5_SECONDARY_TEAM_VIEWS_AUDIT.md`已完成五个View的完整DOM、data/permission/href freeze、Globals/Light/Company/IA/V5 winner、三档Card Soup、snapshot/computed与runtime coverage审计。

结论：`READY / IMPLEMENTATION SPLIT REQUIRED`。

- Review target=`EVIDENCE READING SURFACE`；权威顺序为observed/submitted evidence > derived daily/weekly synthesis > AI growth suggestion。
- Current Review不是4张真实Card：4个semantic Card class已由IA flatten，唯一完整圆角边界是AI growth item。5.4B目标为Review body `1/1/0 → 0/0/0`，移除AI的错误升层。
- Tools target=`UTILITY LAUNCHER`；current `7/7/1`降为`1/1/0`，六个shortcut成为compact rows，external capability独立保留边界。
- Knowledge=`RESOURCE INDEX`、Runs=`EXECUTION TRACE`、Content=`PRODUCT BOUNDARY STATE`；不增加功能，不统一为generic page/card/list。
- CSS file split：5.4B `team-review.css`；5.4C `team-secondary.css`。两者100% Team root scoped，`!important`/`:has`/route selector/new token均0。
- JSX：Review只加stable presentation classes；Content只加一个root class；Tools/Knowledge/Runs CSS-only。
- Existing direct PNG只有Review与Tools各390/1440。5.4C建议有限新增Knowledge 2、Runs 2、Content mobile 1，共5张；1024由browser/computed保护。
- Implementation必须保持Today、Projects、Task overlays和全部non-Team baseline diff0。

**PHASE 5.4A STATUS: `COMPLETE / SPLIT READY`**。

**PHASE 5.4B READY: `YES — REVIEW ONLY / SEPARATE APPROVAL REQUIRED`**。

### Phase 5.4B implementation closure

- Review authority落实为`observed/submitted evidence > daily/weekly synthesis > AI growth`；Daily、Weekly、History、Growth业务顺序、算法、字段、排序、文案、route、permission保持不变。
- 新`app/styles/v5/team-review.css`为265 lines / 38 rules / 47 selectors / 139 declarations；root-scoped 100%，bare/important/has/route/new token均0。
- IA精确退役8个完整rules、16个Review selector arms、18个declarations与1个`!important`；Workflow mixed consumers保留。Globals/Light shared Personal/Management owners保留到Phase 5.5/5.6对应migration。
- Review三档Card Soup从`1/1/0 → 0/0/0`，nested outline depth 0，Daily/Weekly在1440为两列、1024/390自然单列，History/Growth full-width，overflow 0。
- 只定向更新Review 390/1440两张PNG；三份Team computed JSON新增`reviewWorkspace/reviewPrimary/reviewHistory`；其他52张PNG diff0。
- Unit `136/136`、build、browser `27/27`与连续两轮visual `58 passed / 20 skipped`全部PASS；runtime/hydration/overflow guards为0。完整证据见`docs/PHASE5_REVIEW_IMPLEMENTATION_REVIEW.md`。

**PHASE 5.4B STATUS: `COMPLETE / PASS — EVIDENCE READING SURFACE READY`**。

### Phase 5.4C implementation closure

- Tools已从6个等权shortcut Card + 1个shadow external Card收口为compact utility rows + 1个external capability boundary；三档Card Soup为`7/7/1 → 1/1/0`。
- Knowledge继续是resource index，Card Soup保持`0/0/0`；Runs成为divider-led execution trace，`1/1/0 → 0/0/0`；Content继续是克制的product boundary state，保持`0/0/0`。
- 新`app/styles/v5/team-secondary.css`为282 lines / 37 rules / 39 selectors / 158 declarations；root-scoped 100%，bare/important/has/route/href/new token均0。
- Tools/Knowledge/Runs source diff均NONE；Content只增加一个root class。全部env、permission、href、data、ID、lookup、copy与empty state不变；没有generic secondary framework。
- Light OS / Company Pilot精确退役9个Team Tools full rules、12个selector arms、24个declarations并split 3个mixed arms。Knowledge/Run shared legacy继续服务Personal；`.tool-kicker`继续服务Projects Delivery。
- 只更新Tools 390/1440两张PNG；新增Knowledge 2、Runs 2、Content mobile 1。最终59 PNG；其他52张existing PNG及Review/Today/Projects/Overlay/non-Team均diff0。
- Unit `138/138`、build、browser `30/30`与连续两轮visual `63 passed / 24 skipped`全部PASS；6 computed contracts、runtime/hydration/overflow guards均PASS。完整证据见`docs/PHASE5_SECONDARY_TEAM_IMPLEMENTATION_REVIEW.md`。

**PHASE 5.4C STATUS: `COMPLETE / PASS — SECONDARY TEAM SURFACES READY`**。

**PHASE 5.4 STATUS: `CLOSED — NO PHASE 5.4D`**。

## 8. Phase 5.5 — Personal Workspace Parity

### Phase 5.5A contract closure

`docs/PHASE5_PERSONAL_PARITY_AUDIT.md`已完成Shell、Today、Projects、PersonalTaskCard、Content、Knowledge全部submode、Runs、Review、Dialog/Form、hidden-mounted composition、URL、legacy owner、snapshot/computed和三档runtime审计。

结论：`READY / IMPLEMENTATION SPLIT REQUIRED`。

- Personal不是Team duplicate product；批准visual language/ownership parity，不批准feature parity、DOM合并或Team Drawer复用。
- 5.5B增加additive `.personal-workspace-app`root，所有Personal V5 selector必须100% root scoped；Team/Management/Settings/Login继续冻结。
- Target：Personal Operating Shell / Personal Operating Home / Personal Project Workspace / independent Personal Task Object / Personal Content Workflow / Human-confirmed Knowledge Workbench / Execution Evidence + Candidate Acceptance / Personal Evidence Review。
- 当前三档Card Soup：Today `7/7/0 depth 1`；active Projects `4/4/0 depth 1`；Content `2/2/0 depth 1`；Knowledge overview `6/6/0 depth 0`（另8个partial-border resource rows）；Runs `1/1/0`；Review visual boundary `0/0/0`。
- Current Personal PNG为14：Today 3、Projects 2、Content 2、Knowledge overview 2、Runs 2、Review 3；Personal Task与Dialog direct PNG均0。建议三次implementation最多新增13张高风险baseline，不创建状态组合爆炸。
- Current hidden-mounted route实测为约1,180个main descendants、20 forms、10 dialogs；Projects隐藏子树仍有607 descendants/18 forms/9 dialogs。5.5不改变render architecture，CSS必须按Personal root与object/view双重限定。
- CSS owner固定为5个：`personal-shell.css`、`personal-today.css`、`personal-projects.css`、`personal-knowledge.css`、`personal-secondary.css`；不创建generic/personal primitives framework。
- Knowledge和Projects不得同slice修改。PersonalTaskCard保留native details和metrics/checklists/dependencies/Codex/comments/candidate全能力。
- 42个deterministic viewport × route/mode runtime组合HTTP 200；pageerror/console/ReferenceError/hydration #418/overflow均0。

### Recommended implementation order

1. **5.5B — Personal Shell + Today**：semantic root、`personal-shell.css`、`personal-today.css`。
2. **5.5C — Personal Projects + Task**：`personal-projects.css`；不得采用Team Drawer。
3. **5.5D — Personal Knowledge + Content/Runs/Review**：先独立完成`personal-knowledge.css`checkpoint，再完成`personal-secondary.css`。
4. **5.5E — Personal closure**：只做legacy residue、snapshot/computed/runtime和frozen-surface复审。

- 复用已经验证的token/pattern，不复制Team DOM或业务语义。
- Personal Projects timeline在mobile改为summary + drill-in presentation；不改timeline domain结果。
- Knowledge保留全部mode/action/human confirmation contract。
- Personal与Team视觉同源，但允许功能密度不同。

### Phase 5.5B implementation closure

- additive `.personal-workspace-app`、`personal-shell.css`与`personal-today.css`已落地；Personal≠Team feature parity contract保持。
- Today三档Card Soup `7/7/0 → 2/2/0`、metric full-outline `4 → 0`、depth 1、overflow 0。
- Globals精确退役16 rules / 18 selectors / 48 declarations；Review/Management/Settings仍需要的shared owners保留。
- Existing Personal 14张按manifest定向更新，新增New Task Dialog 390/1440两张；最终61 PNG / 6 computed。
- Unit `142/142`、build PASS、browser `33/33`、visual连续两次`65 passed / 25 skipped`；Team/Management/Settings/Login diff0。

**PHASE 5.5B STATUS: `COMPLETE / PASS — PERSONAL OPERATING HOME READY`**。

**PHASE 5.5B CLOSURE: `COMPLETE / PASS`；其后独立批准的5.5C已按下节完成。**

### Phase 5.5C implementation closure

- `personal-projects.css`已成为Personal Projects + rich Personal Task的root-scoped owner；Personal Task保持native details，不采用Team Drawer。
- Projects三档关键structural surface为`4/4/0`，Project identity、timeline、facts、Task、closing/done governance层级明确，overflow 0。
- PersonalProjectsView只增加两个presentation hook；PersonalTaskCard、ProjectTimeline、Today、actions、domain helper与原Today fixture保持source diff 0。
- Globals精确退役41 rules / 49 selectors / 130 declarations及1个`!important`；Today仍消费的timeline/task base按KEEP/SPLIT保留。
- 新增独立Projects fixture与7张target PNG，最终68 PNG / 6 computed；unit `143/143`、build PASS、browser `36/36`、visual连续两次`72 passed / 30 skipped`。

**PHASE 5.5C STATUS: `COMPLETE / PASS — PERSONAL PROJECT WORKSPACE READY`**。

### Phase 5.5D Checkpoint A implementation closure

- Personal Knowledge已成为`HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`；11 forms、5 FormDialog与11 action occurrences / 9 unique actions保持，AI proposal/intake/revision均不等于confirmed truth。
- `personal-knowledge.css`为674 lines / 99 rules / 130 selectors / 343 declarations，130/130 root scoped；bare/important/has/route-href/new token均0。
- Overview、Organize/Distill与Document Review最终Card Soup均`1/1/0`，outlined nesting最大1；390 overflow 0。
- Globals退役99 rules / 119 selectors / 304 declarations；Light OS split 1个mixed arm；Knowledge legacy residue 0。
- 最终72 PNG / 6 computed；unit `148/148`、build PASS、browser `81/81`、visual连续两次`76 passed / 38 skipped`、全部diff0。
- Supported-product hydration contract PASS；rapid hard-nav intermittent `#418`继续作为`KNOWN NON-PRODUCT FRAMEWORK RELIABILITY DEBT`记录，不视为产品修复。

**CHECKPOINT A STATUS: `COMPLETE / PASS`**。

Checkpoint B subsequently received separate authorization and is closed below.

### Phase 5.5D Checkpoint B implementation closure

- `personal-secondary.css`成为Content / Runs / Review唯一root-scoped V5 owner；三个surface分别保持workflow、execution evidence + candidate acceptance、evidence reading grammar。
- 三个产品View各只增加一个bounded root hook；Content五阶段/项目交接、Runs四态/native details/显式accept Action、Review daily/weekly只读语义全部冻结。
- CSS实际447 lines / 68 rules / 79 selectors / 226 declarations，79/79 root scoped；bare/important/has/route-query-href/new token均0。
- Card Soup：Content `1/1/0`、Runs `0/0/0`、Review `0/0/0`，maximum outlined nesting 1。
- Checkpoint B额外退役Globals `13/19/46`、Light OS `5/6/7`、Company Pilot `0/0/0`、IA `3/5/9` rules/selectors/declarations；important delta均0。
- 既有Content 2、Runs 2、Review 3张PNG定向更新；最终仍72 PNG / 6 computed，新增PNG 0。三份computed只增加`personalRunRow`。
- Browser `90/90`，unit `150/150`，build PASS，visual连续两次`76 passed / 38 skipped`、diff0；supported #418/runtime/overflow均0。

**PHASE 5.5D STATUS: `COMPLETE / PASS — ALL PERSONAL MAIN SURFACES V5`**。

### Phase 5.5E ownership closure

- 五个Personal V5 owner合计`483/483` selector entries以`.personal-workspace-app`root限定；`!important`、ID、`:has()`、route/href/query selector与new token definitions均为0。
- Personal Review退休旧`.team-today-grid`、dashboard/card/index presentation hooks，并由bounded `.personal-review-*` hooks承接同值presentation；390/1024/1440 computed diff均0。
- Globals额外退休2 rules / 5 selector entries / 3 declarations；Light OS split 1个Management mixed selector arm；Company Pilot与IA无变更。Personal `.project-layout`/`.project-list`旧global owners已退出。
- Harmful dual presentation owner=0，temporary product layer=0。`workspace-shell`、section typography、Task/status/form/dialog primitives按shared foundation保留；Management/Settings/Login真实consumer明确延后到5.6。
- 普通Personal browser fixture改用`output/playwright`副本，tracked visual fixture writeback为0；72 PNG与6 computed SHA-256 manifest前后完全一致。
- Unit `151/151`、build PASS、browser `90/90`、visual连续两次`76 passed / 38 skipped`、diff0；supported `#418`/runtime/overflow均0。完整证据见`docs/PHASE5_PERSONAL_CLOSURE_AUDIT.md`。

**PHASE 5.5E STATUS: `COMPLETE / PASS — PERSONAL OWNERSHIP CLOSED`**。

**PHASE 5.5 STATUS: `COMPLETE`；PERSONAL WORKSPACE V5: `CLOSED`**。

**PHASE 5.6: `IN PROGRESS`；5.6B Management=`COMPLETE / PASS`；5.6C Settings=`COMPLETE / PASS`；5.6D Auth=`READY / NOT STARTED`**。

## 9. Phase 5.6 — Support Surfaces

- Members/Workflow/Integrations回归统一App Chrome。
- Settings forms使用同一label/field/footer/danger contract。
- Login保持可信、克制，不变成marketing hero。
- Management采用Precision Work OS主语言，只在metric/attention pattern吸收Executive Command特征。

### Phase 5.6B Management implementation closure

- Management grammar=`EVIDENCE-BASED MANAGEMENT CONTROL ROOM`；Observed Evidence > Derived Summary > AI Recommendation，read-only与全部server permission语义保持。
- 新`management.css`为858 physical lines / 135 rules / 155 selectors / 430 declarations；155/155 root scoped，bare/important/has/ID/route-query-href/new token均0。
- 三档Card Soup从`15/15/1/depth1`降为`5/5/0/depth1`；Attention主导，Growth无score/rank，AI降权，Proposed保持candidate authority。
- Globals退役67/82/172 rules/selectors/declarations，Light OS退役19/35/33；Company Pilot与IA无变化。`dashboard-panel-heading`与`panel-index`因冻结surface真实consumer按`SPLIT`保留。
- Snapshot最终74 PNG / 6 computed：定向更新3张existing Management，新增populated Management 390/1440两张；所有非Management snapshot diff0。
- Unit `152/152`、build PASS、browser `93/93`、visual连续两次`78 passed / 39 skipped`；supported #418/runtime/overflow为0。完整证据见`docs/PHASE5_MANAGEMENT_IMPLEMENTATION_REVIEW.md`。

**PHASE 5.6B STATUS: `COMPLETE / PASS — MANAGEMENT CONTROL ROOM READY`**。

Phase 5.6继续`IN PROGRESS`；5.6C Settings现已完成并冻结，下一授权点为5.6D Auth。

### Phase 5.6C Settings implementation closure

- 四页共同语法=`CONFIGURATION WORKBENCH`；Members=`PEOPLE / ROLE ADMINISTRATION`，Workflows=`RULE CONFIGURATION`，Integrations=`CONNECTION TRUTH + CONFIGURATION`，Workspaces=`LOCAL WORKSPACE LIFECYCLE ADMINISTRATION`。
- 每个Settings `<main>`仅增加`.settings-page`，唯一owner为`app/styles/v5/settings.css`；197/197 selector root scoped，bare/`!important`/`:has()`/ID/route-href/new token均为0。
- Card Soup三档：Members维持`2/2/0/depth1`，Workflows维持`0/0/0/depth0`，Integrations从`8/8/0/depth1`降到`2/2/0/depth1`，Workspaces维持`3/3/0/depth1`。
- Snapshot最终78 PNG / 6 computed：定向更新6张existing Settings PNG，新增Workflow 1024、Workspaces 390/1440和danger 390共4张；computed未修改；全部非Settings baseline diff0。
- Unit `153/153`、build PASS、browser `96/96`、visual连续两次`82 passed / 44 skipped`；supported #418/runtime/overflow为0。

**PHASE 5.6C STATUS: `COMPLETE / PASS — SETTINGS CONFIGURATION WORKBENCH FROZEN`**。

Phase 5.6继续`IN PROGRESS`；下一授权点为5.6D Auth。Management与Settings在5.6D均冻结，除非release blocker。

## 10. Phase 5.7 — Visual Closure

最终只读复审：

- 全部target/untouched snapshot change manifest。
- 390/1024/1440 browser/visual gates。
- intentional diff已批准、untouched diff 0。
- computed contracts与新spec一致。
- CSS owner/cascade/circular/dependency audit。
- Card Soup、type、spacing、radius、action与shell consistency复测。
- product/IA/permission/data semantics未被visual phase偷改。

## 11. Snapshot Migration Protocol

每一implementation phase必须：

1. 声明target PNG和computed contracts。
2. 先生成before evidence。
3. 只更新target baseline。
4. 人工审阅before/after/diff。
5. Untouched baseline diff 0。
6. 更新snapshot与CSS/visual change同commit。
7. 立即只读复跑，新baseline diff 0。
8. 记录fixture hash、runtime guards与horizontal overflow。

禁止全量update后以“Phase 5本来就会改视觉”为理由接受所有diff。

## 12. Decision Gates

| Gate | Required before | Current |
|---|---|---|
| Visual direction approved | 5.0.5 | COMPLETE / PASS |
| Repository visual clock | first visual implementation/snapshot update | COMPLETE / PASS |
| V5 token/shell change manifest | 5.1 | COMPLETE / PASS |
| Team Today before/after approval | 5.2 snapshot commit | COMPLETE / PASS |
| Project action/field contract inventory | 5.3 | COMPLETE / Phase 5.3A |
| Personal parity owner map | 5.5 | COMPLETE / Phase 5.5A |
| Production deployment decision | after visual closure/RC | NOT AUTHORIZED |

## 13. Current Verification Baseline

- `npm test`: 153/153 PASS。
- `npm run build`: PASS。
- `npm run test:browser`: 96/96 PASS。
- `npm run test:visual`: 连续两次82 passed / 44 skipped；78 PNG current diff 0；6 computed PASS。
- Phase 5.4C snapshot change：定向更新Tools 390/1440两张PNG，新增Knowledge 2、Runs 2、Content mobile 1；三份Team computed增加secondary guards；其他52张existing PNG与non-Team computed diff 0。
- 390px Today/Projects Task Drawer与Result Dialog真实pointer click：PASS。
- Runtime/console/ReferenceError/hydration #418 recurrence/horizontal overflow：0。

Phase 5.4A audit baseline：unit `134/134`、build、browser `24/24`均PASS。Visual隔离worktree首次因缺少当前baseline使用的本机环境而只在Integrations 390/1440出现配置状态diff，未更新snapshot；复用同一只读环境后完整复跑`58 passed / 20 skipped`，54 PNG diff0、6 computed PASS。目标五页三档runtime的pageerror/console/ReferenceError/overflow均0。

## 14. Stop Point

Phase 5.4已关闭，不创建5.4D。Phase 5.5A–5.5E均已关闭；Personal Workspace V5=`CLOSED`，Phase 5.5=`COMPLETE`。Phase 5.6=`IN PROGRESS`，5.6B Management=`COMPLETE / PASS`；5.6C Settings=`COMPLETE / PASS`，5.6D Auth=`READY / NOT STARTED`，需单独授权。

MAIN MERGE：`NOT EXECUTED`。

ALIBABA DEPLOY：`NOT EXECUTED`。
