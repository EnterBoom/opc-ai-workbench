# Phase 5.2A — Team Today Command Center Migration Contract Audit

日期：2026-08-25

状态：`READY FOR TODAY COMMAND CENTER IMPLEMENTATION`

Branch：`codex/opc-visual-system-v5`

Base：`26495436985c923328c017078f5d7d91d6886207`

Primary direction：`Precision Work OS`

本轮为`DOCS-ONLY / READ-ONLY AUDIT`。产品JS/JSX、CSS、tests、fixture、snapshots、actions、backend、database与Migration均未修改。

## 1. Verdict

Phase 5.2B可以开始，但必须限定为Team Today presentation migration：

- `TodayView.js`业务derivation、DOM hierarchy、DOM顺序、form/action、field、route、permission和Drawer/Dialog保持不变。
- 新增唯一owner：`app/styles/v5/team-today.css`，所有selector从`.team-workspace-app`开始。
- 同commit退役已经由V5完整接管的current Team Today-only legacy selector；shared primitive、Drawer/Dialog和无当前consumer的旧dead selector不动。
- submitted fixture下Today body的6个full-outline rounded structural surfaces，目标降至2个；Daily Plan展开时最多3个。
- 只更新Today 3张direct PNG、必要的backdrop-only overlay PNG和3份Team computed JSON；其余31张PNG保持diff 0。

没有发现需要改变产品行为或数据语义才能实现Command Center的问题。

## 2. Evidence and counting method

审计读取：

- `components/team-workspace/TodayView.js`完整587行。
- `app/actions.js`中全部Today action实现。
- `CommentThread.js`、`MemberCheckboxPicker.js`与`FormDialog.js`。
- Foundation、Globals、Light OS、Company Pilot、IA overrides、V5 tokens与V5 Team Shell的真实加载顺序和Today selector occurrence。
- 当前38张visual PNG、6份computed contracts与deterministic Team fixture。
- 真实浏览器390/1024/1440 computed style与pointer flow。

Card Soup继续使用Phase 5.0的面积口径：`.today-workspace`内rendered且面积大于4,000px²的`section/article/aside/div/details`。本轮把“有任意divider”进一步区分为“上下左右均有非零border的full-outline structural surface”；form control border、task row divider、collapsed content、Shell和Overlay不计入Today body full-outline。

## 3. Frozen business derivation

以下代码继续由TodayView按当前顺序和含义执行，5.2B不得移动、重算、合并或改名：

- `tasksForMember(state)` → `mine`。
- `tasksWaitingOnMember(state)` → `waitingOnMe`。
- `tasksMemberIsWaitingFor(state)` → `waitingForOthers`。
- `collaboratingTasksForMember(state)`减去`waitingOnMeIds` → `collaborating`。
- `tasksPlannedForMember(state, today)` → `todayItems`。
- `routineTasks`、`overdue`、`dueToday`、`todayResults`。
- Daily Policy/Report lookup、`reportPhase`与`reportPhaseLabel`。
- Top 3候选：`waitingOnMe → todayItems → overdue → dueToday`去重，按`high/normal/low`排序，`.slice(0, 3)`。
- `blocked`、`remaining`、`remainingProject/Routine/Adhoc`、`attention`。
- `focusTaskId → selectedTask`、`canEditTask`权限与URL-addressable Drawer。

`projectTasks`与`adhocTasks`当前是已知unused locals，但dead-code cleanup不属于5.2；本阶段不删除。

## 4. Current DOM structure and surface audit

```text
section.workspace-section.today-workspace                     461–585
├─ header.today-page-header                                  462–468
├─ section.today-plan-status                                 470–477
├─ details.today-plan-detail#today-plan-detail               479–487
│  └─ DailyPlanPanel → section.daily-plan-panel              212–337
├─ div.today-primary-grid                                    489–544
│  ├─ section.today-focus-surface                            490–504
│  │  ├─ header.today-section-heading
│  │  └─ div.today-task-list → TodayTaskRow[]
│  └─ aside.today-quick-add                                  506–543
│     ├─ form Quick Capture
│     └─ details.routine-duty-entry → form Routine Duty
├─ section.today-task-map                                    546–563
│  ├─ header.today-section-heading.task-map-heading
│  └─ section.task-map-group[] / empty-state
├─ section.today-attention-strip                             565–576
│  ├─ div.attention-item
│  └─ div.attention-item.ai-evidence
├─ section.today-result-strip                                578–583
└─ TaskEditDrawer → aside.task-edit-drawer                   84–210
```

### Current surface matrix

| Block | Responsibility | Current weight | Border / radius / background | Current padding | Actions / forms | 5.2 target surface |
|---|---|---|---|---|---:|---|
| `.today-workspace` | Today body rhythm | neutral canvas container | none / 0 / transparent | inherited section `14 0 12` | 0 / 0 | KEEP canvas, no surface |
| `.today-page-header` | page identity/date/scope | medium | none / 0 / transparent | 0 | 0 / 0 | KEEP plain identity row |
| `.today-plan-status` | plan state + four metrics + CTA | high card | 1px full / 10px / white .72 | desktop `0 18`; ≤1180 `10 18` | 1 link / 0 | KEEP as flat operating bar, remove full outline/radius |
| `.today-plan-detail` | open/collapse workflow | medium when open | bottom divider / 0 / transparent | summary `8 2 14` | state-dependent / max 1 form branch | KEEP independent workflow layer |
| `.daily-plan-panel` | report workflow body | high when open | 1px full / 10px / white | 18px | state-dependent | KEEP conditional surface only while open |
| `.today-primary-grid` | Top 3 + utility composition | structural | none | 0 | child-owned | KEEP layout only |
| `.today-focus-surface` | Top 3 primary work | high, but currently visually equal to Quick Capture | 1px full / 10px / white .78 | heading/rows own padding | up to 3 row links / 0 | KEEP as primary canvas |
| `.today-quick-add` | create Today item + routine entry | high utility card | 1px full / 10px / white .78 | bottom14; inner margin14/16 | 2 buttons / 2 forms | KEEP bounded utility; lower visual weight |
| `.today-task-map` | remaining work segmentation/list | medium card | 1px full / 10px / white .78 | child-owned | row links / 0 | FLATTEN to heading + divider + rows |
| `.today-attention-strip` | waiting/collaboration + AI evidence | medium card | 1px full / 10px / white .78 | item14/18 | 0 / 0 | FLATTEN to operational signal area |
| `.today-result-strip` | daily evidence footer | medium card | 1px full / 10px / white .78 | item12/18 | 0 / 0 | FLATTEN to evidence footer |
| `.task-edit-drawer` | task inspect/edit/result/comments | overlay | panel 460px desktop / 390px mobile; radius0; shadow | 22 desktop / 18×16 mobile | 3 buttons / 3 forms | NO CHANGE; Phase 5.3 owner |

## 5. TodayTaskRow contract

`TodayTaskRow`当前已经是row而不是Card：full border 0、radius 0、shadow 0，使用bottom divider。5.2B只可修改row的Team-scoped presentation。

DOM/content顺序必须保持：

1. `.today-priority`，含`aria-label="{priority} 优先级"`。
2. `.today-task-copy > strong + small`：title与summary/project fallback。
3. `.today-task-kind`：project/routine/adhoc显示语义。
4. `.today-task-status.status-*`。
5. non-compact deadline `<time>`。
6. `.today-task-more`，`aria-hidden=true`。

可编辑任务继续是`Link.today-task-row`，href必须保持`href(workspaceId, "today", { task: task.id })`和`scroll={false}`；只读任务继续是`article.today-task-row.readonly`。不得扩大/缩小permission surface或删除字段。

## 6. Form and action contract

所有form使用React Server Action function作为`action/formAction`，没有显式`method`属性；运行语义为Server Action POST。5.2B不得增加wrapper action、重命名field或改变redirect。

### Daily Plan forms

| Branch | Action | Hidden names and value source | Visible fields | Buttons | Current return behavior |
|---|---|---|---|---|---|
| NO REPORT | `generateTeamReportAction` | `teamWorkspaceId=state.workspaceId`; `reportType=daily_plan`; `returnView=today` | none | `开始今天的计划` | action读取returnView并回Today |
| AWAITING CONFIRMATION | `confirmTeamReportPlanAction` | fixed `teamWorkspaceId`; `reportId=report.id`; per candidate `candidateTaskId`, `candidateEvidence` | per candidate `candidateTitle` required, `candidateSummary`, `candidateKind`, `candidateProjectId` | `确认今日计划并同步任务` | action固定回Today；没有returnView field |
| DRAFT / AI UNAVAILABLE | form `submitTeamReportAction`; secondary `formAction=saveTeamReportDraftAction` | `teamWorkspaceId`; `reportId`; `returnView=today` | `content` textarea required | secondary `保存草稿`; primary `正式提交并同步任务` | submit按returnView回Today；save draft固定回Today |
| REVISION | `submitTeamReportAction` | `teamWorkspaceId`; `reportId`; `returnView=today`; `mode=revision` | `content` textarea required | `确认修订` | allowRevision=true，回Today |

### Quick Capture and routine

| Form | Action | Hidden names and value source | Visible fields | Button | Return |
|---|---|---|---|---|---|
| Quick Capture | `createTeamTaskAction` | `teamWorkspaceId=state.workspaceId`; `returnView=today`; `plannedDate=workspaceDateKey(new Date())`; `assigneeId=state.userId` | `title` textarea required; `workType` default `adhoc`; `projectId` default empty/active projects; `collaboratorIds[]` from MemberCheckboxPicker | `加入今天` | Today with notice；plannedDate remains today |
| Routine Duty | `saveRoutineDutyAction` | `teamWorkspaceId`; `returnView=today`; `userId=state.userId`; no `taskId` in this entry | `title` required; `summary` | `保存为持续职责` | Today with notice |

### Drawer and comments — frozen for Phase 5.3

| Form | Action | Hidden fields | Visible fields | Button / trigger | Return |
|---|---|---|---|---|---|
| Edit Task | `updateTeamTaskAction` | `teamWorkspaceId`; `taskId`; `returnView=today` | `title`, `summary`, `workType`, `projectId`, `assigneeId`, `waitingOnUserId`, `collaboratorIds[]`, `priority`, `status`, `blocker` | `保存任务` | Today retains `task` query |
| Work Result | `submitTeamWorkResultAction` | `teamWorkspaceId`; `taskId`; `returnView=today` | `summary` required; `issues`; `nextAction` | trigger `提交工作结果`; submit `提交结果` | Today retains `task` query |
| Comment | `addTeamCommentAction` | `teamWorkspaceId`; `targetType=task`; `targetId=task.id` | `body` required | trigger `评论`; submit `发布评论` | current action固定redirect Projects task anchor；无returnView |

Comment从Today提交后回Projects是当前既有contract。它可能值得未来产品复核，但5.2B不得借视觉迁移修改。

源码包含9个form节点、1个`formAction` override；Daily Plan分支互斥，Drawer/Dialog按URL和interaction出现。

## 7. Daily Plan state matrix

| State | Current branch / DOM | Primary action | Secondary | Required fields | Warning / label | 5.2 presentation rule |
|---|---|---|---|---|---|---|
| NO POLICY | `!policy → p.empty-state` | none | none | none | “当前账号还没有分配…”；phase通常“尚未开始” | informative workflow state，不伪造可操作CTA |
| NO REPORT | `policy && !report → generate form` | `开始今天的计划` | none | none | status “尚未开始” | incomplete plan may be page-most-visible action |
| AWAITING PLAN CONFIRMATION | `phase=awaiting_plan_confirmation` | `确认今日计划并同步任务` | none | candidate title/kind；ambiguous project需选择 | candidate error/evidence；label“等待确认任务” | candidate list保持可读，不做hero或AI card |
| DRAFT | fallback draft form | `正式提交并同步任务` | `保存草稿` | `content` | label“草稿待提交”或对应phase | workflow surface可明显，但不改变Top 3 ownership |
| AI UNAVAILABLE | fallback draft + `.notice-warning` | `正式提交并同步任务` | `保存草稿` | `content` | 当前原文已保存且未改任务 | warning明确、AI低权，不改提交语义 |
| SUBMITTED | `submitted → pre + meta + revision details` | no page-level filled action | `修订今日计划` link / collapsed details | none until revision opens | status pill“已提交” | plan降为轻量read/revision layer，Top 3成为主视觉 |
| LATE | same submitted branch | no page-level filled action | revision | none until revision | status pill“迟交” | severity可见但不过度告警 |
| REVISION | submitted/late内`.daily-plan-revision`打开 | `确认修订` | none | `content`; hidden `mode=revision` | 保留上一版和来源说明 | 仍是Plan context，不产生第二个page primary |

`awaiting_feedback`与`awaiting_progress_confirmation`目前只改变label，实际落入fallback draft form；这个现状必须保持。

`details.today-plan-detail`继续`open={!submitted}`：未提交默认open，submitted/late默认closed。5.2B不能改`open`表达式，也不增加Client state。

## 8. Target information hierarchy

审计认可用户给出的层级；不需要业务重排：

| Level | Target | Current DOM mapping |
|---:|---|---|
| 0 | Shell context | Phase 5.1B `.team-workspace-app` |
| 1 | Page identity | `.today-page-header` |
| 2 | Operating state | `.today-plan-status` + conditional `.today-plan-detail` |
| 3 | Primary work canvas | `.today-focus-surface` / Top 3 |
| Utility | Quick Capture | `.today-quick-add`，在DOM中已位于Top 3之后 |
| 4 | Remaining work | `.today-task-map` |
| 5 | Attention / evidence | operational `.attention-item` + lower-authority `.ai-evidence` |
| 6 | Results | `.today-result-strip` evidence footer |

Quick Capture不是Level 3的第二个主面板；它是同一primary grid中的utility rail。Daily Plan是state-aware workflow layer，不属于永久主canvas。

## 9. One-primary model

- **PAGE PRIMARY**：不创建永久按钮。计划未完成时，默认展开的Plan workflow内部primary是页面最明显行动；计划已提交时不强制page CTA，Top 3成为视觉主导。
- **PLAN PRIMARY**：按状态分别为开始计划、确认计划、正式提交、确认修订；保存草稿永远secondary。NO POLICY与SUBMITTED closed state没有Plan primary。
- **QUICK CAPTURE PRIMARY**：`加入今天`，只在utility context内。保持global Button computed contract，不重做全站button。
- **DRAWER PRIMARY**：`保存任务`。`提交工作结果`和`评论`是secondary overlay launchers；Result Dialog内部`提交结果`是该Dialog唯一primary。

5.2B通过layout、surface和可见范围建立层级，不把多个button改成新的大绿色样式。现有`primaryButton`和`ghostButton`computed contract继续diff 0。

## 10. Semantic presentation classification

| Current element | Semantic role | 5.2 rule |
|---|---|---|
| `.today-task-status`, Daily `.status-pill` | STATUS | 可保留克制status surface；颜色只表达状态 |
| `.today-task-kind` | TYPE | 不使用status色；改为plain type label/metadata |
| `.scope-chip` | SCOPE | neutral metadata，不做pill/status |
| Top3 `1/3`、Task Map counts、Results count | COUNT | tabular plain text，不做badge |
| Task Map “全部/主线/日常/临时” | SEGMENT METADATA | 不可设计成tabs；无cursor、hover或active-control affordance |
| `.today-priority` | PRIORITY | 继续颜色+aria label，不与task status合并 |
| Plan anchor / form buttons | ACTION | 按PAGE/PLAN/UTILITY/OVERLAY context分层 |

AI Evidence必须是annotation/evidence row：无gradient、glow、purple、sparkle；authority低于waiting/real task state。

## 11. Responsive target contract

### 1440×900

- `.today-workspace`继续max-width 1160，不收窄为marketing column。
- `.today-primary-grid`目标为`minmax(0, 1fr) 280px`、24px左右gap：Top 3约856px，Quick Capture约280px。
- Plan Status改为低高度operating bar，无full outline/radius；metrics与CTA一眼可扫。
- Top 3保留唯一primary canvas边界；Quick Capture保留utility boundary但背景/标题/spacing降权。
- Task Map、Attention、Results移除full outline/radius，用section rhythm与divider连接为连续工作面。

### 1024×768

- Shell保持224px rail / 764px canvas，Shell computed diff 0。
- Primary Grid保持单列，顺序Top 3 → Quick Capture；Top 3不得被utility压窄。
- Quick Capture可继续使用当前宽屏两区composition，但目标高度更紧凑；Routine details保持collapsed secondary。
- Attention和Results可按内容分列，但不能重新形成三张Card。

### 390×844

顺序保持：Header → Plan Status → Plan workflow（若open）→ Top 3 → Quick Capture → Task Map → Attention → Results。

- Canvas gutter继续由5.1B负责，16px不变；Bottom Nav与safe-area不变。
- Plan Status保持2列metrics，state和CTA跨全宽；不增加横向scroll。
- Task row使用`priority / copy / status / more`四列；kind与deadline继续responsive隐藏，title/summary不得被移除。
- Quick Capture所有入口可见但紧凑；不新增Client折叠器、不把它移到Top 3之前。
- Map四个数字是metadata，不加tab视觉。
- Attention把operational waiting置前，AI evidence置后；Results自然收尾。

## 12. Card Soup baseline and target

### Submitted deterministic fixture — Today body only

| Viewport | Full-outline structural | Rounded structural | Shadow surfaces | Visible buttons | Visible form controls | Pill-like semantic surfaces |
|---|---:|---:|---:|---:|---:|---:|
| 1440 | 6 | 6 | 0 | 1 | 3 | 3：status/type/scope |
| 1024 | 6 | 6 | 0 | 1 | 3 | 3：status/type/scope |
| 390 | 6 | 6 | 0 | 1 | 3 | 2：status/scope；type响应式隐藏 |

六个full-outline surfaces精确为：Plan Status、Top 3、Quick Capture、Task Map、Attention、Results。当前submitted plan closed，Daily Plan不计；展开后当前额外增加1个full-outline/rounded surface。

Overlay单独计：Drawer panel在1440/390均为full border 0、radius 0、shadow 1；可见按钮3、form controls 9。它不属于Today body Card Soup且在5.2冻结。

### 5.2B quantitative target

- Submitted/closed：full-outline structural `6 → 2`，rounded structural `6 → 2`，下降66.7%。保留Top 3 primary canvas与Quick Capture utility boundary。
- Plan open：当前`7 → max 3`，保留上述2个 + Daily Plan conditional workflow surface，下降至少57%。
- Shadow：Today body继续`0`。
- Pill-like：desktop `3 → max 1`常驻status surface；type/scope/count改plain metadata。Plan open时允许Daily Report status再增加1个真实status。
- Task row divider、form control border、focus ring不计Card Soup，也不得为追求数字删除。

## 13. CSS ownership and winners

当前加载顺序：Foundation → Globals → Light OS → Company Pilot → IA overrides → V5 tokens → V5 Team Shell。

| Owner | Current role / winner | 5.2B decision |
|---|---|---|
| Foundation | body/base only；无Today selector | KEEP |
| Globals `2943–3558` | current Today layout/surface/row/semantic/responsive principal owner | RETIRE current Today-only selector entries as V5 takes ownership；mixed grouped rules split safely |
| Globals `.empty-state` `1736` + Light `.empty-state` `172` | shared across Team/Personal/Management；Light later same-specificity winner for padding/border/radius/bg/font | KEEP；只允许`.team-workspace-app .today-* .empty-state` scoped delta |
| Globals `.status-pill` `1607/1618` | shared real status primitive | KEEP；Daily Plan只做Team Today-scoped delta |
| Globals `.member-picker` `3195–3255` | shared Today/Projects collaborator control | KEEP，5.2不迁primitive |
| Globals `.stack-form/.compact-grid/.button/input/select/textarea` | shared forms/primitives | KEEP；global computed必须0 diff |
| Light `280–294` | `.routine-duty-entry` current owner，当前consumer只有Today | RETIRE IN 5.2B |
| Light `.today-command-*` / Globals `.today-context-grid/.today-items-panel` | 当前TodayView无consumer的historical selectors | OUT OF SCOPE；不借迁移清dead code |
| IA `8–80`, `273–283` | Daily Plan supplemental owner | RETIRE current Daily-only entries；mixed workflow/report selectors保留 |
| V5 Team Shell | 只负责Shell/Scope/WorkspaceTools，没有Today body selector | KEEP byte-identical |
| Company Pilot | 无current Today owner | KEEP |

### Specificity conflict to remove

`globals.css:3041 .today-plan-detail .daily-plan-panel` specificity `(0,2,0)`当前仍赢过later `work-os-ia-overrides.css:8 .daily-plan-panel` `(0,1,0)`的conflicting `margin/padding/background`，并继续提供full border/radius。IA只可靠赢得unique `grid-column/min-width/border-top`。这是历史cascade split owner，5.2B必须在同一V5 owner中收口，不能再在EOF加第三个裸selector。

### Mixed rules that require selector-entry surgery

- Globals `2950`：移走7个Today/semantic entries，保留`.task-edit-drawer-panel > header`。
- Globals `3114`：移走`.today-task-row:focus-visible`，保留MemberPicker和Drawer focus selectors。
- Globals `3557`：移走`.semantic-candidate-fields`，保留MemberPicker/Drawer grid。
- IA `17`、`44`、`277`：移走Daily Plan entries，保留Workflow/Report History entries。

不允许连续删除整个Globals Today大段，因为其中穿插MemberPicker与Task Drawer owner。

## 14. V5 owner and legacy retirement plan

新增`app/styles/v5/team-today.css`：

- 所有非at-rule selector必须以`.team-workspace-app`开始。
- bare `.today-*`、`.button`、`.empty-state`、`.status-pill`、form selector均为0。
- `!important=0`；`:has()`、route/href selector=0。
- media只使用本轮契约需要的1180/820/560或更少断点；不得复制全部legacy responsive层。

Retire：

- Globals当前Today body/current semantic selectors：`.today-workspace`、page header、Plan Status/Detail、Primary Grid、Focus、Quick Add、TodayTaskRow、Task Map、Attention、Results、semantic candidate及对应1180/820/560 rules。
- Light `.routine-duty-entry`三条规则。
- IA current `.daily-plan-*`规则和mixed-rule中的Daily entries。

Keep：

- Drawer/Dialog全部selector。
- shared Button/Form/MemberPicker/EmptyState/Status primitives。
- Projects/Review/Tools/Personal/Management/Settings owners。
- 无当前consumer的historical Today selector；dead cleanup另议。

## 15. JSX change classification

| Boundary | Classification | Reason |
|---|---|---|
| today-page-header | CSS ONLY | DOM已表达identity/date/scope |
| today-plan-status | CSS ONLY | current state text与CTA已state-aware |
| today-plan-detail / DailyPlanPanel | CSS ONLY | `open={!submitted}`与全部branch已满足workflow contract |
| today-primary-grid | CSS ONLY | DOM顺序已是Focus → Quick Capture |
| today-focus-surface / TodayTaskRow | CSS ONLY | row fields/Link/read-only semantics完整 |
| today-quick-add / routine | CSS ONLY | utility可通过grid/spacing/width降权，无需折叠Client state |
| today-task-map | CSS ONLY | 当前group heading/row足够，禁止新增filter behavior |
| attention / AI evidence | CSS ONLY | 已有`.ai-evidence`语义hook |
| results | CSS ONLY | DOM已是count + compact result list |
| Task Drawer / Result Dialog | NO CHANGE | Phase 5.3 freeze |

**JSX CHANGES REQUIRED: NO.** 5.2B预期`TodayView.js`内容SHA保持不变。若实现中发现必须改DOM才能达到目标，应停止并重新审计，不得临场扩scope。

## 16. Snapshot and computed contract

### Direct intentional PNG — 3

- `today-desktop-1440.png`
- `today-tablet-1024.png`
- `today-mobile-390.png`

### Conditional overlay — max 4

- `today-task-drawer-{desktop-1440,mobile-390}.png`
- `today-result-dialog-{desktop-1440,mobile-390}.png`

只有backdrop Today body变化可更新；Drawer panel/Dialog本体computed必须0 diff。Mobile full-screen Drawer很可能无需更新，必须以实际diff判断。

### Untouched PNG — 31

- Team Projects/Review/Tools：6。
- Personal：14。
- Management：3。
- Login：2。
- Members：2。
- Workflow Settings：2。
- Integrations：2。

### Team computed JSON

继续使用3份`computed-styles-{desktop-1440,tablet-1024,mobile-390}.json`。

Existing objects必须diff 0：`workspaceShell`、`workspaceNav`、`navLinks`、`primaryButton`、`ghostButton`、`taskDrawer`、`taskDrawerPanel`、`dialog`、`card/projectContainer`。

Today-specific targets建议：

| Object | Guard properties |
|---|---|
| `todayPageHeader` | display, gap, padding, border-bottom-width |
| `todayPlanStatus` | display, grid-template-columns, gap, padding, border-width, border-radius, background-color |
| `todayPrimaryGrid` | display, grid-template-columns, gap |
| `todayFocusSurface` | padding, border-width, border-radius, background-color |
| `todayQuickAdd` | display, grid-template-columns, padding, border-width, border-radius, background-color |
| `todayTaskRow` | display, grid-template-columns, gap, padding, border-bottom-width, border-radius, background-color |
| `todayTaskMap` | padding, border-width, border-radius, background-color |
| `todayAttention` | display, grid-template-columns, border-width, border-radius, background-color |
| `todayResult` | display, grid-template-columns, border-width, border-radius, background-color |

不测试颜色以外的所有computed property，不扩成DOM dump。

## 17. Phase 5.2B exact file plan

Expected product/style files：

1. `app/styles/v5/team-today.css` — NEW；唯一V5 Today owner。
2. `app/layout.js` — 只在`team-shell.css`之后增加`team-today.css` import。
3. `app/globals.css` — 只删除/拆分本审计批准的current Team Today-only selector entries/declarations。
4. `app/styles/light-operating-system.css` — 只退役`.routine-duty-entry`3个current owner rules。
5. `app/styles/work-os-ia-overrides.css` — 只退役/拆分current Daily Plan entries；保留Workflow/Report History。

Expected test files：

6. `tests/visual/visual-baseline.visual.spec.mjs` — 扩展有限Today computed contract；existing shell/primitive/overlay assertions不得弱化。
7. `tests/today-semantic-ui.test.mjs` — 可增加DOM顺序与form/action/field static contract；不得改业务测试结论。
8. `tests/visual/__snapshots__/` — 只更新3个direct、实际backdrop-only overlays和3个Team JSON。

Expected docs：本审计、Design System Spec、Visual Roadmap、CODEX Result与5.2B implementation review/result记录。

Expected diff NONE：`TodayView.js`、fixture、browser mock、actions、lib、Drawer/Dialog、Projects/Review/Tools、Personal、Management、Settings、Foundation、Company Pilot、V5 Shell、dependency、database/Migration。

不创建`primitives.css`、Today component tree、Context、state manager、UI framework或generic Card abstraction。

## 18. 5.2B validation protocol

1. 实现后先运行no-update full visual。
2. 预期只失败Today 3 direct、Today-specific computed与实际backdrop-only overlay；任何Projects/Review/Tools/Personal/Management/Settings/Login diff均为scope leak。
3. 更新前人工查看Today 1440/1024/390 before/after/diff。
4. 回答12项human review：Top3 dominance、Quick utility、Plan weight、Map list、Attention risk、AI authority、Results closure、primary hierarchy、green usage、mobile composition等。
5. 只定向更新批准target；禁止全量update。
6. 完整visual连续两次`42 passed / 12 skipped`（如测试数量未变），所有current baseline diff 0、6 computed PASS。
7. `npm test`、build、browser 15/15；390 real pointer Drawer → Result Dialog继续PASS。

当前deterministic visual fixture只覆盖`SUBMITTED` Daily Plan；NO POLICY/NO REPORT/AWAITING/DRAFT/AI UNAVAILABLE/LATE依靠本审计的static branch/action contract保护。5.2B不得声称这些状态已完成runtime visual acceptance；如实现引入state-dependent高度/滚动/隐藏规则，必须先增加test-only deterministic state coverage并重新审批snapshot范围。

## 19. Failure conditions

出现任一项必须`REVISE`：

- 用新Card替换旧Card、增加shadow或accent面积。
- Top 3与Quick Capture仍等权。
- Task Map数字被设计成可点击tabs。
- AI Evidence高于真实waiting/task状态。
- Daily Plan默认open逻辑、report branch、action或field改变。
- Global Button/Form/Card computed变化。
- Shell computed变化。
- Drawer/Dialog panel变化。
- Any untouched PNG diff。
- 390只是desktop硬stack、出现overflow或Bottom Nav遮挡pointer action。

## 20. Baseline verification

- `npm test`: `126/126 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: final full rerun `15/15 PASS`。首次运行在mobile Owner/Member untouched case出现一次React hydration `#418`，完整复跑未复现；无代码/fixture变更。
- `npm run test:visual`: final full rerun `42 passed / 12 skipped`，38 PNG diff 0、6 computed PASS、snapshot update NONE。首次运行最后一个desktop Personal/Management untouched contract出现同类一次性`#418`，完整复跑未复现。
- Real pointer audit：390 Task Row → Drawer →“提交工作结果”→ Result Dialog PASS。
- Final runtime/pageerror/console/ReferenceError/horizontal overflow guards：0。

React `#418`两次分别出现在不同untouched surface且完整复跑均消失，当前分类为`NON-BLOCKING HARNESS FLAKE / MUST WATCH`，不是Today implementation failure。若5.2B final consecutive visual/browser gates再次出现，不得以retry隐藏，应降为HOLD并单独定位。

## 21. Final gate

PHASE 5.2A VERDICT：`READY FOR TODAY COMMAND CENTER IMPLEMENTATION`。

JSX CHANGES REQUIRED：`NO`。

PHASE 5.2B READY：`YES`。

Remaining implementation blocker：`NONE`。

MAIN MERGE：`NOT EXECUTED`。

ALIBABA DEPLOY：`NOT EXECUTED`。
