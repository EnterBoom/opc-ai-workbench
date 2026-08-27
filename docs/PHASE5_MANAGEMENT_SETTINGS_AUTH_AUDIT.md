# Phase 5.6A — Management / Settings / Login Support Contract Audit

日期：2026-08-27

Branch：`codex/opc-visual-system-v5`

Base / audited HEAD：`ff0dd86fe614f317d6ccf9463ca284f15cd0ee35`

结论：`PASS — 5.6B / 5.6C / 5.6D READY`

## 1. Audit Gate

- 本阶段性质：`READ-ONLY CONTRACT AUDIT`。Implementation、CSS migration、DOM refactor、snapshot update均未授权。
- Product source modification：`NONE`。
- CSS modification：`NONE`。
- Snapshot modification：`0`。
- Business / auth / permission / data / action / database / migration modification：`NONE`。
- Team V5：`FROZEN`。Personal V5：`FROZEN`。
- 当前已接受回归基线：unit `151/151 PASS`、build `PASS`、browser `90/90 PASS`、visual `76 passed / 38 skipped`、72 PNG + 6 computed diff `0`。5.6A未重写或更新任何测试产物。

本审计读取实际route、component、dashboard derivation、manager insights、Supabase permission gate、Server Action wiring、四层legacy CSS、现有browser/visual contracts及Phase 5 authority。以下结论不以文件名或理想化页面结构代替源码事实。

## 2. Surface Inventory

| Area | Actual entry / component | Product job | Mutation authority |
| --- | --- | --- | --- |
| Management | `app/management/[id]/page.js`；`components/ManagementDashboard.js` | 授权Workspace内的介入队列、执行证据、项目健康、结果、成员任务范围与候选验收 | 页面只读；全部下钻回原对象或设置页 |
| Members | `app/settings/members/page.js`；`MemberRow`；`ProvisionMemberForm` | 人员、系统角色、业务身份、组织关系与团队成员资格管理 | Server Actions / provisioning API / RPC |
| Workflows | `app/settings/workflows/page.js` | 飞书问询、提交节奏、适用成员与汇总接收人配置 | `saveTeamReportPolicyAction` + server/RLS gate |
| Integrations | `app/settings/integrations/page.js`；`FeishuBindingPanel` | 账号、团队范围、连接状态、部门、飞书绑定与AI provider配置 | Server Actions / authenticated API；连接状态本身只读 |
| Workspaces | `app/settings/workspaces/page.js` | 本地个人Workspace的重命名、归档、恢复、永久删除 | Local Server Actions；不属于team role plane |
| Login | `app/login/page.js`；`AuthForm` | 飞书主入口；邮箱密码、邮箱OTP备用；可选受控注册 | `/api/auth/[mode]` |
| Account | `app/account/workspaces/page.js`；`app/account/password/page.js`；`PasswordChangeForm` | 团队选择；首次登录强制改密 | Auth/session API |
| Support / setup | Management/Team unavailable states；`/start`、`/onboarding/[id]`、`/chat/[id]`、`/workspace/[id]` | 错误/不可用说明；本地个人Workspace onboarding与setup | 各自既有action；不属于5.6视觉统一目标 |

`/settings/workspaces`是本地个人Workspace管理；`/account/workspaces`是认证后的team selector。二者名称相似，但数据平面、权限和用户任务不同，5.6不得合并。

## 3. Management Product Contract

### 3.1 Actual information architecture

| Section | Input data | Derivation | User action / link target | Authority | Read/write |
| --- | --- | --- | --- | --- | --- |
| Attention | overdue tasks、high risks、closing projects、proposed Runs | 各类最多3项，按既有优先顺序合并后取8项 | 回原Task、Project或Run | Derived management summary | Read-only |
| Daily report compliance | enabled daily policies、visible members、report assignments、submitted reports | 以Asia/Shanghai当天为period end；计算expected/submitted/late/missing | Owner/Admin/Boss去`/settings/workflows`；direct manager去Team Review | Derived summary from submitted evidence | Read-only / link |
| Evidence-based growth | visible members的`growth` Runs | 只整理summary、progress、blockers | 无写操作 | Observed/submitted evidence presentation | Read-only |
| AI management insights | projects、tasks、work events、blockers、member workload | 纯函数检测3天无事件、重复阻塞、负载阈值、长等待；最多5项 | 只显示why与recommendation | AI recommendation，低于事实与derived summary | Read-only |
| Execution metrics | projects、current tasks、metrics、checklists、risks、Runs | task completion与metric attainment分开；未回填metric不算达标 | anchor到Projects / Risks / Reviews | Derived summary | Read-only |
| Risk | overdue、waiting、dependency conflicts、closing projects | 依既有日期、status与dependency analyzer生成 | 回Task/Project | Derived summary with source links | Read-only |
| Project health | project、milestones、open risks、stage | 下一未完成milestone、进度、逾期、高风险共同决定`needsAttention` | 回原Project | Derived summary | Read-only |
| Project results | project tasks、metrics、checklists、risk count | 三类比率独立计算 | 回原Project | Derived summary | Read-only |
| Member task scope | visible members、assignee/project-owner fallback tasks | active/done/overdue/waiting计数；可展开原任务 | 回Task | Derived scope summary | Read-only |
| Candidate outputs / retrospectives | proposed Runs、saved project closeout summaries | proposed保持候选；retrospective只显示已保存结论 | 回Run/Project验收 | Observed evidence；candidate不等于完成 | Read-only |
| Repeated issues | task blocker strings | 仅对规范化后完全相同且出现2次以上的阻塞原因分组 | 回对应Tasks | Deterministic derived summary | Read-only |

### 3.2 Authority verdict

Management authority符合：

> Observed Evidence > Derived Management Summary > AI Recommendation

- `buildManagerInsights`是纯函数；没有Server Action、form或状态写入。
- AI输出仅包含content / why / action / evidence refs，不修改Task、Project、绩效、正式知识或验收结论。
- Growth明确写出“不打分、不排行、不自动形成绩效结论”；当前UI没有员工评分、排行榜、在线时长或AI调用排行。
- proposed Run保持“候选产物待验收”，没有被展示成已完成。
- Management authority：`PASS`。

### 3.3 Permission contract

- `readManagementWorkspaceSnapshot`先验证active Workspace membership。
- Owner / Admin：可读取完整管理snapshot。
- business role `boss`：member role下仍可读取；可进入workflow settings。
- direct manager：只有存在直属成员时可读取，dashboard只归入direct reports的成员与任务；不能因为可看Management就自动获得workflow管理权。
- ordinary Member：服务端403。TopNav或Tools隐藏只是UX，不是authority。
- 未登录、强制改密分别重定向`/login`、`/account/password`。

### 3.4 Card Soup baseline

使用当前deterministic owner fixture实测390×844、1024×768、1440×900：

| Viewport | Visible section/article candidates | Full outline | Rounded | Shadow | Max outlined nesting | Horizontal overflow |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 390 | 23 | 15 | 15 | 1 | 1 | 0 |
| 1024 | 23 | 15 | 15 | 1 | 1 | 0 |
| 1440 | 23 | 15 | 15 | 1 | 1 | 0 |

Runtime consumers保持一致：`management-panel 8`、`management-project 2`、`management-member 2`、`growth-track-item 1`、`management-risk-grid 1`、`management-project-grid 2`、`management-review-grid 1`、`management-result-grid 2`、`management-metric-grid 1`、`management-report-command 1`、`dashboard-panel-heading 8`。

- Largest repeated card-wall region：Risk的4个并列`management-panel`；全页15个等权描边对象进一步放大card-wall感。
- Nested outline不是主要问题；主要问题是不同authority level和不同决策优先级被同一种white/rounded/outlined grammar处理。
- Current verdict：`CARD SOUP CONFIRMED — 15 / 15 / 1, depth 1`。

### 3.5 One target grammar

唯一推荐grammar：**EVIDENCE-BASED MANAGEMENT CONTROL ROOM**。

阅读顺序固定为：

1. Workspace identity / privacy scope。
2. Intervention queue：今天先处理什么。
3. Operating compliance：提交节奏与缺口。
4. Evidence and growth：事实证据；AI注释保持次级。
5. Metric scan rail。
6. Risk / Project / Member / Review drill-down。

事实优先于解释，解释优先于建议；AI不能成为页面hero。5.6B应减少等权完整边框，使用section rhythm、divider、scan rail与真实对象边界，而不是重做一个更大的Dashboard Card Grid。

## 4. Settings Contract

Settings共享`CONFIGURATION WORKBENCH`的control、type、spacing、focus与danger语言，但四页不共享一个业务模板。

| Surface | Primary job | Read/write actions | Permission | Forms / dialogs / danger | Navigation / empty/error |
| --- | --- | --- | --- | --- | --- |
| Members — People / Role Administration | 看成员、角色、业务身份和组织关系 | provision；role；business role；org；remove membership | Owner/Admin管理；Member只看自己。Admin不能编辑Owner组织；Owner不能被改role或移出。服务端仍是authority | source template共5 forms（Provision + MemberRow 4）；Add与Org两个dialog path；remove为danger disclosure | 回Today；多team switcher；service role缺失、action notice、member self-only state |
| Workflows — Rule Configuration | 定义report type、visibility、weekdays、times、members、viewers | 保存现有policy；创建新policy | Owner/Admin/Boss；ordinary Member和仅direct manager被服务端拒绝/redirect | 每个policy runtime一份form；native details；无danger | Team sidebar；binding read失败不阻止policy编辑；无policy时仍有new rule |
| Integrations — Connection Status + Configuration | 显示真实连接状态并配置account/team/department/AI/Feishu binding | logout；create team；create department；save AI；request binding code | 所有认证用户可看自己与可访问Workspace；Owner/Admin才有team department/AI manage UI；Member只有self/read surfaces。各action再做server check | 4 source forms、2 FormDialogs、client binding request；无delete danger | TopNav；no team、missing config、provider empty、action notices；不得把“凭据存在”伪装成online |
| Workspaces — Workspace Administration | 管理本地个人Workspace lifecycle | rename；archive/restore；permanent delete | 不使用Owner/Admin/Member team plane；本地storage action contract | 每Workspace 3 forms；permanent delete须输入name；default workspace不可删除 | TopNav；active/archive groups；无archive section时自然隐藏 |

### 4.1 Role matrix

| Surface | Owner | Admin | Member | Boss with member system role |
| --- | --- | --- | --- | --- |
| Members | Full manage | Full manage except protected Owner boundaries | Self read only | Self read only unless system role also Owner/Admin |
| Workflows | Manage | Manage | Denied | Manage |
| Integrations | Team config + self/account | Team config + self/account | Self/account/read status；no department/AI controls | Same as Member for integrations because `canManage` is system Owner/Admin |
| Local Workspaces | Local personal action plane | N/A | N/A | N/A |

UI visibility不得被当成permission enforcement。5.6C可以调整presentation hooks，但不能改变actions、hidden fields、role conditions、redirects或server/RLS/RPC拒绝逻辑。

### 4.2 Settings visual rule

- Members：以people rows和可审计action grouping为主，不把每个字段再包成Card。
- Workflows：以rule disclosure + bounded configuration form为主；不是巨大左侧表单卡墙。
- Integrations：先显示connection truth，再显示configuration；连接状态与设置动作不能混成pricing-style tiles。
- Workspaces：以lifecycle row为主，danger必须低频、可辨认且不抢primary hierarchy。

## 5. Login / Account / Support Contract

### 5.1 Actual entry flows

| Surface | Entry / modes | Errors / states | Redirect behavior |
| --- | --- | --- | --- |
| `/login` | Feishu primary；email/password；email OTP；controlled signup only when`OPC_ALLOW_SELF_SIGNUP=true` | backend disabled；API message；verified；passwordChanged；OTP requested/token state | Auth API returns destination；normal team entry continues through account/workspace selection |
| `/api/auth/[mode]` | login、otp request/verify、signup、Feishu start/callback | invalid mode/input/session/OAuth state/provider failure | forced password → `/account/password`；authenticated session → `/account/workspaces` or safe redirect |
| `/account/password` | required first-password change | unauthenticated；already completed；mismatch/API error/status | unauthenticated → login；not required → `/`；success establishes fresh session or asks relogin |
| `/account/workspaces` | 0 / 1 / many accessible teams | no membership notice | 1 team auto-enters；many show selector；0 asks user to contact admin |
| unavailable support states | backend/management load unavailable | explicit warning；no demo-data impersonation | return local workspace or login |

`/start`、`/onboarding/[id]`、`/chat/[id]`、`/workspace/[id]`是本地个人Workspace setup flow，不是Login/Account的同一surface。5.6D只做cross-surface regression freeze，不把它们收进auth.css或重做onboarding。

### 5.2 Auth grammar

唯一推荐grammar：**QUIET SYSTEM ENTRY**。

- 品牌识别、一个清楚的primary entry、备用认证方式和错误/帮助信息足够。
- 不引入marketing hero、gradient splash、glass、AI purple或装饰插画。
- Feishu仍是公司同事主入口；邮箱密码/OTP仍是明确备用。Presentation不能暗示新的auth policy。

## 6. Semantic Root Decision

| Area | Current root | Proposed additive root | Why | Consumers |
| --- | --- | --- | --- | --- |
| Management | `main.page-shell.workspace-app.management-page` | reuse existing `.management-page`；不新增root | `.management-page`已经是唯一、稳定、只包围normal Management的semantic root，足以隔离`management.css`；再加同义class只会增加JSX churn | normal Management page only |
| Settings | fragmented：Members/Integrations/Workspaces为`main.page-shell`；Workflows为`main.page-shell.workspace-app` | `.settings-workspace-app` on each Settings `main` | 四页DOM/nav可以不同，但需一个bounded presentation scope，避免裸account/workflow selectors继续控制全站 | Members、Workflows、Integrations、local Workspaces |
| Auth | `main.page-shell` + nested`.auth-shell` | `.auth-workspace-app` on Login / Account `main` | `.auth-shell`同时被unavailable support复用，不能承担全部business owner；additive root隔离Login/Account migration | Login、Account Password、Account Workspaces |

Settings/Auth additive roots只建议用于未来5.6C/5.6D；5.6A没有改JSX。Management直接复用现有`.management-page`。Management/Team unavailable states继续使用shared auth foundation，不要求为了owner数字修改冻结的Team source。

## 7. Legacy CSS Ownership

### 7.1 Current owner load

以下为指定business family的静态family-match计数；mixed rule只计一次，用于显示owner分散度，不等于文件总规则数。

| Family | Globals rules/selectors/decls | Light OS | Company Pilot | IA |
| --- | ---: | ---: | ---: | ---: |
| Management + dashboard/growth hooks | 75 / 93 / 197 | 30 / 40 / 60 | 0 | 0 |
| Members | 28 / 33 / 60 | 5 / 6 / 5 | 0 | 0 |
| Workflows | 0 | 8 / 8 / 26 | 0 | 30 / 40 / 57 |
| Integrations | 15 / 22 / 51 | 0 | 1 / 1 / 3 | 1 / 1 / 1 |
| Local Workspaces | 17 / 18 / 46 | 1 / 1 / 1 | 0 | 0 |
| Auth / account entry | 15 / 15 / 45 | 8 / 8 / 12 | 9 / 11 / 20 | 0 |

当前顺序是Foundation → Globals → Light OS → Company Pilot → IA → V5 owners。Management、Settings和Auth尚无自己的V5 owner，因此大量结果仍由legacy source order决定；这正是5.6需要解决的presentation ownership debt。

### 7.2 Precise consumer graph

| Selector family | Current file owner | Management | Settings | Login/Account | Team | Personal | Future disposition |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `.workspace-shell` | Globals + Light structural foundation | yes | Workflows | no | yes, V5 scoped | yes, V5 scoped | `KEEP FOUNDATION`；surface width/rhythm split to roots |
| `.section-heading/.section-note` | Globals + Light typography | yes | yes | limited | yes | yes | `KEEP FOUNDATION`；只保留semantic typography |
| `.dashboard-panel-heading/.panel-index` | Globals + Light | 8 headings | no | no | Projects/Review, V5 scoped | Today, V5 scoped | `RETIRE IN 5.6B` for bare legacy after Management takes ownership |
| `.dashboard-focus-panel` | Globals + Light residue | no normal Management consumer | no | no | Review, V5 scoped | Today, V5 scoped | `KEEP AFTER 5.6` until final winner proof；不是Management迁移对象 |
| `.management-*` | Globals + Light | exclusive | no | no | no | no | `RETIRE/SPLIT IN 5.6B` after transfer to`management.css` |
| `.growth-track-item/.management-growth-list` | Light OS | yes | no | no | Review V5 scoped | no current | bare arms `RETIRE IN 5.6B`；Team owner stays |
| `.account-settings-shell/.account-member-*` | Globals + Light | no | Members/Integrations | no | no | no | `RETIRE/SPLIT IN 5.6C` |
| `.settings-workflow-shell/.workflow-*` | IA + limited Light | no | Workflows | no | no | no | `RETIRE IN 5.6C` after transfer |
| `.integration-*`, Feishu/account config families | Globals + small Company/IA arms | no | Integrations | no | no | no | `RETIRE/SPLIT IN 5.6C` |
| `.workspace-settings-shell/.workspace-management-*` | Globals + Light | no | local Workspaces | no | no | no | `RETIRE/SPLIT IN 5.6C` |
| `.auth-shell/.auth-card` | Globals + Light + Company responsive | unavailable state only | no | yes | Team unavailable | no normal V5 | Login/Account arms `RETIRE/SPLIT IN 5.6D`；unavailable base stays foundation |
| `.auth-form/.auth-divider/.feishu-login-button` | Company + Globals primitives | no | no | exclusive | no | no | `RETIRE/SPLIT IN 5.6D` into`auth.css` |
| `.button`, form controls, dialog, focus, empty/status, mobile nav | Foundation + Globals + bounded V5 | yes | yes | yes | yes | yes | `KEEP FOUNDATION` |

`dashboard-panel-heading`现在仍因Management而无法从Globals/Light完全退出。Team与Personal的剩余consumers已有root-scoped V5 owners；因此5.6B完成且computed winner证明无回归后，bare legacy family可正式退休。`dashboard-focus-panel`不是Management实际consumer，不能借5.6B顺手删除冻结surface的foundation arm。

Mandatory Management family disposition：

| Family | Classification | Evidence / exit condition |
| --- | --- | --- |
| `dashboard-panel-heading`, `panel-index` | `RETIRE IN 5.6B` | Management是最后一个没有bounded V5 owner的consumer；Team/Personal已有root owner |
| `dashboard-focus-panel` | `KEEP AFTER 5.6` | normal Management consumer = 0；冻结的Team Review/Personal Today仍使用，留给5.7 winner proof |
| `management-panel`, `management-project`, `management-member` | `SPLIT IN 5.6B` then retire legacy arms | 只服务Management object presentation；语义class可保留，Globals/Light owner退出 |
| `growth-track-item` | `SPLIT IN 5.6B` | Management取得bounded rule；Team Review的V5 scoped consumer保持不变 |
| `management-growth-list` | `RETIRE IN 5.6B` legacy owner | Management exclusive |
| `management-risk-grid`, `management-project-grid`, `management-review-grid`, `management-result-grid`, `management-metric-grid` | `RETIRE IN 5.6B` legacy owner | Management exclusive；layout转入`management.css` |
| `management-report-command` | `RETIRE IN 5.6B` legacy owner | Management exclusive；当前与Today的旧mixed rule必须只移除Management arm |
| `workspace-shell`, `section-heading`, `section-note` | `KEEP FOUNDATION` | 多个真实surface共享；5.6B只接管Management-specific width/rhythm |

### 7.3 Proposed minimum V5 owners

- `app/styles/v5/management.css`
- `app/styles/v5/settings.css`
- `app/styles/v5/auth.css`

不创建`management-primitives.css`、`settings-primitives.css`、`universal-admin.css`、`shared-dashboard.css`或UniversalCard。Shared visual primitive不等于shared business component。

## 8. Shared Foundation Decision

| Family | 5.6 disposition | Reason |
| --- | --- | --- |
| `workspace-shell` | `KEEP FOUNDATION / SPLIT SURFACE WIDTH` | Team、Personal、Management、Workflow真实共享结构；各root拥有presentation |
| `section-heading / section-note` | `KEEP FOUNDATION` | app-wide semantic typography，不能承担surface card/layout |
| `dashboard-panel-heading / panel-index` | `RETIRE IN 5.6B` bare legacy | Management是最后一个无V5 owner的真实consumer |
| button / input / select / textarea / focus | `KEEP FOUNDATION` | shared controls；Settings/Auth只添加root-scoped hierarchy |
| dialog | `KEEP FOUNDATION` | shared native FormDialog；5.6不重写API |
| empty-state | `KEEP FOUNDATION` | shared semantic empty state；surface placement由owner控制 |
| status | `KEEP FOUNDATION` | shared status semantics，不作为module identity |
| mobile nav | `KEEP FOUNDATION` plus bounded owner rules | Team/Personal/Workflow真实consumer；不得为Settings重写全站nav |

## 9. Source Size and Complexity

Counts是source-node计数；runtime map会按数据重复forms/articles。Conditional branches为`if + ternary + &&`的lexical branch-site计数，不把optional chaining当成分支。

| Source | Lines | Forms | Dialogs | Actions | Section/article nodes | Conditional branches | Verdict |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `ManagementDashboard.js` | 640 | 0 | 0 | 0 | 22 | 25 | Large but cohesive, read-only domain surface |
| Management route | 32 | 0 | 0 | 0 | 0 | 3 | Thin orchestration |
| Members page | 54 | 0 | 1 | 0 | 1 | 18 | Thin page; complexity delegated |
| `MemberRow.js` | 220 | 4 | 1 | 4 | 1 | 9 | Dense permission/action object |
| `ProvisionMemberForm.js` | 39 | 1 | 0 | client API | 1 | 8 | Bounded provisioning form |
| Workflows page + `PolicyForm` | 167 | 1 template | 0 | 1 template | 3 | 17 | Cohesive rule configuration |
| Integrations page | 74 | 4 | 2 | 4 | 7 | 34 | Highest density; line count understates coupling because JSX is compressed |
| `FeishuBindingPanel.js` | 34 | 0 | 0 | client API | 0 | 6 | Bounded client island |
| Local Workspaces page | 106 | 3 templates | 0 | 3 | 4 | 7 | Cohesive lifecycle administration |
| Login + `AuthForm` | 38 | 1 | 0 | client API | 1 | 27 | Small but stateful auth entry |
| Account Password + form | 50 | 1 | 0 | client API | 1 | 7 | Bounded required-password flow |
| Account Workspaces | 20 | 0 | 0 | 0 | 1 | 6 | Thin selector/redirect |

`ManagementDashboard`不需要在5.6B前拆分：它跨越的是同一Management evidence domain，不是多个无关业务域；0 forms / 0 actions也使visual migration的behavior risk可控。只有未来某个section形成独立数据/ownership/test benefit时才按feature touch拆。不得为了640行创建generic Panel abstraction。

## 10. Canonical Snapshot Baseline

Current canonical：72 PNG + 6 computed JSON。

| Surface | Exact existing path | Viewport / state | 5.6 plan |
| --- | --- | --- | --- |
| Management | `tests/visual/__snapshots__/management-dashboard-mobile-390.png` | 390, deterministic Owner | update in 5.6B |
| Management | `tests/visual/__snapshots__/management-dashboard-tablet-1024.png` | 1024, deterministic Owner | update in 5.6B |
| Management | `tests/visual/__snapshots__/management-dashboard-desktop-1440.png` | 1440, deterministic Owner | update in 5.6B |
| Members | `tests/visual/__snapshots__/members-mobile-390.png` | 390, Owner | update in 5.6C |
| Members | `tests/visual/__snapshots__/members-desktop-1440.png` | 1440, Owner | update in 5.6C |
| Workflows | `tests/visual/__snapshots__/workflow-settings-mobile-390.png` | 390, Owner | update in 5.6C |
| Workflows | `tests/visual/__snapshots__/workflow-settings-desktop-1440.png` | 1440, Owner | update in 5.6C |
| Integrations | `tests/visual/__snapshots__/integrations-mobile-390.png` | 390, Owner | update in 5.6C |
| Integrations | `tests/visual/__snapshots__/integrations-desktop-1440.png` | 1440, Owner | update in 5.6C |
| Login | `tests/visual/__snapshots__/login-mobile-390.png` | 390, unauthenticated default login | update in 5.6D |
| Login | `tests/visual/__snapshots__/login-desktop-1440.png` | 1440, unauthenticated default login | update in 5.6D |
| Management computed | `personal-management-computed-styles-{mobile-390,tablet-1024,desktop-1440}.json` | 390/1024/1440; shell/metric/panel/report command | update only Management keys in 5.6B |

Required additions，控制状态数量而不做snapshot explosion：

- 5.6B：ADD 2 populated Management evidence baselines（390/1440），必须包含非空intervention/risk/proposed evidence；当前3张mostly-empty fixture不能证明target hierarchy。
- 5.6C：ADD local Workspace base 390/1440、local Workspace expanded danger 390、Workflow 1024，共4张。Members/Integrations dialogs用browser pointer contract，不重复shared dialog visual matrix。
- 5.6D：ADD Account Password 390/1440、Account Workspaces 390/1440，共4张。OTP/error states用browser contract，不把每条message变成PNG。
- Setup/onboarding routes：`NO DIRECT VISUAL COVERAGE NEEDED`；作为untouched support routes做smoke/diff freeze。

5.6A snapshot modification：`0`。

## 11. Browser Baseline and Missing Contracts

### Current coverage

- Login在390/1024/1440真实render；Feishu link、email/password、OTP mode toggle与无overflow。
- Owner Members在三档render；Add Member dialog真实pointer open/close。
- Owner Workflows三档render；rule name与Save入口存在。
- Owner Integrations三档render；Supabase status与Members link存在。
- Owner/Member Tools visibility；Member Members self-only；Member Workflows permission redirect。
- 所有`openAs`路径都有HTTP、visible main、ReferenceError文本和horizontal overflow guard；suite有pageerror/console guards。
- Management有三档visual与computed，但没有browser interaction/permission matrix test。

### Missing supported behavior

- Management：direct route render/drill-down；Admin、Boss、direct manager允许；ordinary Member服务端拒绝；非空attention/risk/proposed state。
- Members：role/business role/org/danger disclosure pointer path；Owner protection；Admin boundaries；provision disabled/error/success messaging（mock only，不真实建账号）。
- Workflows：open existing/new rules、weekdays/time/multi-select visibility、binding status unavailable；Boss allow、direct-manager deny。
- Integrations：create workspace/department dialogs、Member hides team-admin controls、AI provider empty/configured、Feishu binding request states、logout entry；不做真实external round trip。
- Local Workspaces：当前browser coverage为0；需覆盖rename/archive controls、danger disclosure与default non-delete contract，禁止执行永久删除。
- Account/Auth：OTP second step、controlled signup visibility、backend disabled/API error、verified/passwordChanged notices、required-password route、0/1/many team selection与safe redirect。
- Feishu OAuth真实callback、真实SMTP OTP、真实production auth仍属于external acceptance，不应伪装成deterministic browser PASS。

## 12. Implementation Split

### 5.6B — Management

- 新增`management.css`并以现有`.management-page`为100% bounded owner；不增加同义root，不改derivation、insights、permissions、links或data contract。
- 采用`EVIDENCE-BASED MANAGEMENT CONTROL ROOM`；事实/介入优先，AI次级。
- 转移并退休Management legacy family；在winner proof后退休bare`dashboard-panel-heading/panel-index`与bare Management growth arms。
- 更新既有3张Management PNG、3份computed的Management keys；增加2张populated evidence baseline。
- 增加三档direct route、drill-down与Owner/Admin/Boss/direct-manager/Member browser permission contract。
- 5.6B PASS后Management立即freeze；5.6C/5.6D不得再修改，除非修复release regression。

### 5.6C — Settings

- 只新增`.settings-workspace-app`与`settings.css`，分别实现People/Rule/Connection/Workspace grammar，不统一DOM模板。
- 保持所有form/action/field/hidden/dialog/danger/permission/navigation contract。
- 精确转移并退休account/member/workflow/integration/local-workspace legacy arms；不修改shared controls或FormDialog API。
- 更新Members/Workflows/Integrations既有6张PNG；增加4张高风险baseline；补齐pointer与role matrix。
- 5.6C PASS后Settings立即freeze；5.6D不得再修改，除非修复release regression。

### 5.6D — Login / Account / Support + Phase 5.6 closure

- 只新增`.auth-workspace-app`与`auth.css`；保持Feishu/email/password/OTP/signup gate、cookies、redirect与forced password behavior。
- Login target为`QUIET SYSTEM ENTRY`，不是marketing surface。
- 转移Login/Account auth owners并精确split unavailable-state foundation；不重做setup/onboarding。
- 更新Login既有2张PNG；增加Account Password/Workspaces 4张；补齐auth state/redirect browser contract。
- 执行Phase 5.6 legacy winner/consumer closure audit；Management和Settings保持frozen。

阶段数不再增加。5.6D完成后进入5.7 Visual Closure Audit，而不是创建5.6E。

## 13. Closure Opportunity and Risks

Phase 5.6完成后可证据化彻底删除/拆出的候选：

- bare`dashboard-panel-heading/panel-index` legacy family；
- Globals/Light中的Management dashboard、metric、project、member、risk、review、result、growth presentation；
- Globals/Light中的account member/local workspace presentation；
- IA中的Workflow Settings presentation；
- Globals/Company/IA中Integration-specific presentation arms；
- Globals/Light/Company中的Login/Account-specific auth presentation arms。

继续保留：workspace/section semantic foundation、button/form/focus/dialog/empty/status/mobile nav、unavailable support的最小auth shell、Team/Personal V5 owners、setup/onboarding legacy owner。实际删除必须由各implementation commit的consumer graph + computed + visual diff证明，不能按本审计估算机械删除。

最大风险不是视觉本身，而是把“presentation共用”误写成“权限/业务共用”：Management、Settings、Auth必须共享tokens与primitives，但不能共享UniversalCard、admin framework、role context或新permission abstraction。

Temporary product layer：`NONE`。

Generic abstraction：`NONE`。

## 14. Final Verdict

- PHASE 5.6A VERDICT：`PASS`。
- MANAGEMENT IMPLEMENTATION：`READY`。
- SETTINGS IMPLEMENTATION：`READY`。
- AUTH IMPLEMENTATION：`READY`。
- MANAGEMENT AUTHORITY：`PASS`。
- PERMISSION CONTRACT：`PASS`；UI visibility不作为authority。
- PRODUCT SOURCE MODIFICATION：`NONE`。
- CSS MODIFICATION：`NONE`。
- SNAPSHOT MODIFICATION：`0`。
- MAIN MERGE：`NOT EXECUTED`。
- ALIBABA DEPLOY：`NOT EXECUTED`。
