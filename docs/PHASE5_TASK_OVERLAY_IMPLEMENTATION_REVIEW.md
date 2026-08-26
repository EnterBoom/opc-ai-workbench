# Phase 5.3C — Shared Task Drawer + Team-scoped Dialog Implementation Review

日期：2026-08-26

状态：`PASS / TASK INTERACTION CLOSED`

Branch：`codex/opc-visual-system-v5`

Base：`43ecbff3ac9f724b6f7ad7c49e07e2081d819a9c`

Implementation commit：`9c13800a969429b0748b605f59c81f17b25e6463`

## 1. Verdict

- Shared Task Drawer：`READY`。
- Task interaction：`SCAN FIRST → INSPECT → EDIT ON DEMAND`。
- Today Drawer parity：`PASS`。
- Projects edit capability：`PRESERVED / NOT EXPANDED`。
- Team Dialog presentation：`READY / TEAM-SCOPED`。
- Product semantics、Server Action、database、migration、route architecture：`UNCHANGED`。
- Phase 5.4：`NOT STARTED`。

## 2. Shared component ownership

新增`components/team-workspace/TaskEditDrawer.js`，API保持为三个输入：`state`、`task`、`returnView`。Today和Projects都直接消费同一Drawer shell、permission predicate、collaborator data、Result与Comment；没有Context、store、client selected state、configuration schema或generic Overlay abstraction。

`TodayView.js`只机械移出原Drawer实现，Today主页面composition不变。Today继续显示并可编辑title、summary、workType、projectId、assigneeId、waitingOnUserId、collaborators、priority、status与blocker，保留`returnView=today`、同一update/result action、同一CommentThread和原历史说明。

`ProjectsView.js`把`focusTaskId`解析为现有task query选中的Task，再交给shared Drawer。Task Scan Row继续直接显示status、title、summary、blocker、deadline、source、assignee、collaborators、waiting和project，并只保留一个语义Link：`查看详情 →`。关闭Projects Drawer会移除task query，并保留`#team-task-<id>`定位；existing search/notification URL可直接打开Drawer。

## 3. Capability and permission proof

Projects原永久editor的可编辑能力没有扩张：

- Visible editable仍只有assigneeId、collaborators、waitingOnUserId、priority、status、blocker。
- title、summary、workType、projectId仍作为hidden values提交；Drawer中的对应信息只读展示。
- `updateTeamTaskAction`、`submitTeamWorkResultAction`、全部field name、hidden value、required/defaultValue和returnView wiring均保留。
- latestResult从Task Row迁入Projects Drawer；Today没有新增该presentation。
- 无编辑权限的成员仍可inspect，并可访问Result与Comment；不会获得假编辑表单。

Shared `canEditTask`保持原Today predicate：assignee、creator、business Boss、assignee manager或project owner。没有把Workspace owner/admin新增为权限规则；该predicate与Migration 018 `opc_private.can_edit_task`的现有接受范围一致。`app/actions.js`、Migration、RLS/RPC均无diff。

## 4. Task density and structure

| Metric | Before 5.3C | After 5.3C |
|---|---:|---:|
| Permanent task controls | 5 fields + collaborator disclosure + Save | 0 |
| Visible task actions | Save + Result + Comment/context | 1 inspect Link |
| Task height 1440 | 255px | 111.88px |
| Task height 1024 | 328px | 111.88px |
| Task height 390 | 650px | 178.25px |
| Horizontal overflow | 0 | 0 |

高度没有通过fixed height、clipping或删除信息获得。390把五项协作metadata变为两列scan grid，完整内容仍可读。Card Soup保持page `1/1`、Project `1/1`、nested depth `1`、structural shadow `0`；Task Row没有重新变Card。

## 5. Drawer and Dialog presentation

`app/styles/v5/task-overlay.css`成为Team Task Drawer与Team FormDialog presentation owner：

- 333 lines / 40 rules / 53 selector entries / 185 declarations。
- root-scoped `53/53 = 100%`；bare selector、`!important`、`:has()`、route selector、新token均为0。
- Desktop Drawer：right-aligned、540px、100dvh、panel独立`overflow-y:auto`、one left boundary、sticky header。
- Mobile Drawer：390px viewport下100% width、100dvh、radius 0、shadow none，保留Bottom Nav safety padding。
- Sticky footer：`NOT IMPLEMENTED / NOT CLAIMED`；现有form DOM未重组。
- Team Dialog：desktop 560px、mobile `calc(100% - 32px)`（390实测358px）；desktop radius 12px、mobile 10px；单一overlay shadow与restrained backdrop。

Global FormDialog legacy owner继续保留，因为Personal、Members、Settings与Integrations仍消费它。`components/FormDialog.js` API/DOM/source无diff；Team只通过`.team-workspace-app`建立bounded V5 winner。

Task Drawer legacy retirement：

| Legacy owner | Fully retired rules | Retired selector entries | Fully retired declarations |
|---|---:|---:|---:|
| `app/globals.css` | 12 | 14 | 49 |
| `app/styles/light-operating-system.css` | 1 | 1 | 1 |

Globals的14个selector entries中2个来自保留给MemberPicker的mixed rules；只移除Task arm，因此没有误删shared declarations。两个legacy文件当前Task Drawer selector residue均为0。

## 6. Visual review

人工查看了Projects 1440/390 before/after、Today Drawer 1440/390、Projects Drawer 1440/390、Create Project、Create Task、Risk/Milestone和Comment Dialog：

1. Task已从永久表单变为scan-first row，Project主信息更容易连续浏览。
2. Drawer是贴右/全屏的持续对象工作面，不是浮动大圆角modal card。
3. 390是真正full-screen task surface，内部滚动且无横向overflow。
4. Today与Projects在同一shell中保留各自编辑能力；Projects没有得到Today的title/project编辑能力。
5. Result/Comment位于Task对象末端，和inspect/edit关系自然。
6. Dialog保持短事务、单一primary，与Drawer的持续编辑角色可明显区分。
7. Team Dialog取得一致presentation，Personal/Management/Settings baseline全部diff 0。
8. 结果保持`Precision Work OS`的低噪、divider-led、少shadow方向。

## 7. Regression protection

- `npm test`：`134/134 PASS`。新增shared Drawer permission/context/frozen source/CSS scope contract，并把Projects与Today source contract迁到新owner。
- `npm run build`：`PASS`。
- `npm run test:browser`：`24/24 PASS`，390/1024/1440各8项。
- Pointer matrix：Owner Projects Task → Drawer → Result Dialog → close、Task anchor close contract、7种Project Dialog open/close、readonly member direct search URL → inspect均PASS。
- Native dialog Escape：PASS；close accessible name：PASS；Link semantics与Drawer aria-labelledby：PRESERVED。
- Runtime：pageerror `0`、console error `0`、ReferenceError `0`、hydration #418 recurrence `0`、三档horizontal overflow `0`。

Visual：

- 初始no-update：`35 passed / 20 skipped / 23 expected failures`。失败仅为16张新baseline、Projects direct 2、Today Drawer 2、computed 3；Today Result在同一测试定向更新时核验。Untouched surface无unexpected diff。
- 新增16张PNG：Projects Drawer 2 + 7种Project Dialog × 2 viewports。
- 定向更新6张既有PNG：Projects direct 2、Today Drawer 2、Today Result Dialog 2。
- 更新3份Team computed contract；Personal/Management computed diff 0。
- Current repository：54 PNG + 6 computed JSON。
- Final visual run #1：`58 passed / 20 skipped`，diff 0。
- Final visual run #2：`58 passed / 20 skipped`，diff 0。

## 8. Frozen boundaries and remaining debt

Diff `NONE`：`app/actions.js`、backend、database、Supabase migrations、`components/FormDialog.js`、`CommentThread.js`、`MemberCheckboxPicker.js`、route/query parser。

本阶段没有提交真实write form，因此真实Supabase round trip不是这组deterministic UI tests的声明。Done Projects、populated governance、enabled Delivery internals仍是既有runtime coverage gap。Today Comment的existing redirect debt继续保留。Drawer只有sticky header，没有sticky footer；这是明确边界，不是blocker。

Deployment：`NONE`。Merge main：`NONE`。Migration：`NONE`。Phase 5.4：`NOT STARTED`。
