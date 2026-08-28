# Codex Execution Result

Current Phase 5.6 status：`IN PROGRESS`；5.6B Management=`COMPLETE / PASS`；5.6C Settings=`COMPLETE / PASS`；5.6D Auth=`READY / NOT STARTED`。Latest implementation commit：`e8d4797e5cc9ee08fa8c2a945170ec053e9d8e61`。

## Phase 5.6B — Management Evidence-Based Control Room V5（2026-08-27）

- PHASE 5.6 STATUS: `IN PROGRESS`；5.6B Management=`COMPLETE / PASS`；5.6C Settings=`READY / NOT STARTED`；5.6D Auth=`NOT STARTED`。Branch/base=`codex/opc-visual-system-v5` / `9c506aeff82964e5756f6fd2bf415f053be12ab7`；implementation commit=`2e2d42ed1cd27c71cd57b1bd41801581c94510be`。未merge main、未部署阿里云、未开始5.6C/5.6D/5.7。
- Grammar=`EVIDENCE-BASED MANAGEMENT CONTROL ROOM`；authority=`Observed Evidence > Derived Management Summary > AI Recommendation`。Attention为primary intervention queue；report compliance、Growth evidence、AI annotation、metric scan、Risk index、Project/Member/Review evidence按既有业务顺序保留。Management保持read-only；Growth无score/rank，AI无system-conclusion权重，Proposed仍为待human acceptance的candidate。
- Product source只包含`ManagementDashboard` bounded additive/replacement presentation hooks；Management route/backend/actions、Team、Personal、Settings、Auth、business/data/permission/database/Migration均`UNCHANGED/NONE`。Owner/Admin/Boss/Direct Manager/ordinary Member的server authority未修改；fixture只增加test-only role/evidence states。
- 新`app/styles/v5/management.css`：858 physical lines / 22,377 bytes / 135 rules / 155 selectors / 430 declarations；155/155 root scoped，bare/important/has/ID/route-query-href/new token均0，maximum specificity=`0,4,1`。Card Soup三档均从`15/15/1/depth1`降为`5/5/0/depth1`（visible candidates 28）。
- Legacy retirement relative to`9c506ae`：Globals `-67 rules / -82 selectors / -172 declarations / important 0`；Light OS `-19/-35/-33/0`；Company Pilot与IA `0/0/0/0`。Management已退出`dashboard-panel-heading`/`panel-index`，但Team Projects/Review、Personal Today与DashboardPlanningBoard仍为真实consumer，因此两者最终状态=`SPLIT`；shared workspace/form/dialog/status/focus/mobile-nav foundation保留。
- Snapshot最终`74 PNG / 6 computed`。更新existing Management 390/1024/1440三张，新增populated Management 390/1440两张；Personal、Team、Settings、Auth/Login、Knowledge、Projects及其他existing PNG均diff0。三份existing computed只迁移Management object selector并新增一个`managementMain` high-value guard，文件数保持6。
- Verification：`npm test 152/152 PASS`；`npm run build PASS`；final clean browser `93/93 PASS`；visual run #1/#2均`78 passed / 39 skipped, diff0`。supported React #418/pageerror/console/ReferenceError/horizontal overflow均0；390/1024/1440 Management与role/access/read-only/link/pointer contract全部PASS。预检中既有Personal rapid-navigation intermittent #418与一次浏览器I/O中断未通过retry/sleep/suppression或产品修改掩盖；清理环境后正式完整门禁一次通过。
- Human review=`PASS`：首屏先表达介入，事实高于AI，Metrics为scan rail，Risk不再是四张等权卡，Project对象边界清晰，Growth无绩效暗示，Proposed低于Accepted，三档高密度可扫读且无overflow。完整证据见`docs/PHASE5_MANAGEMENT_IMPLEMENTATION_REVIEW.md`。

## Phase 5.5E — Personal Workspace Closure + Legacy Residue Retirement（2026-08-27）

- PHASE 5.5E VERDICT: `PASS`。Personal Workspace V5=`CLOSED`；Phase 5.5=`COMPLETE`；Phase 5.6=`READY / NOT STARTED`。Branch/base=`codex/opc-visual-system-v5` / `9a00ae974957b26fd513d607fff8c02c97a6b883`；implementation commit=`715f53c36feecd2ae882158e2fc03d446018019f`。未merge main、未部署阿里云、未开始5.6。
- Surface ownership：Shell=`personal-shell.css`；Today=`personal-today.css`；Projects + rich Personal Task=`personal-projects.css`；Knowledge=`personal-knowledge.css`；Content/Runs/Review=`personal-secondary.css`。Personal rich Task不使用Team `task-overlay.css`；FormDialog继续由shared native foundation与Personal root owner承接。
- Consumer/collision audit：五个Personal owner合计`483/483` selectors root scoped；harmful dual presentation owner=0，temporary product layer=0，new token definitions=0。Personal Review已退休`.team-today-grid`、dashboard/card/index旧presentation hooks；390/1024/1440 before/after computed property diff均0。
- Legacy retirement relative to`9a00ae9`：Globals `-2 rules / -5 selectors / -3 declarations / important 0`；Light OS `0/-1/0/0`；Company Pilot与IA均`0/0/0/0`。`.project-layout`/`.project-list`旧global owner与obsolete dashboard focus/attention body rule退出；Management mixed arms保留。`dashboard-panel-heading`及Management/Settings/Login真实consumer按明确条件`KEEP UNTIL 5.6`。
- Browser fixture integrity：新增ordinary Personal browser-only output副本，tracked visual fixture writeback=0；Projects既有隔离保持。Snapshot update=`NONE`；72 PNG + 6 computed前后SHA-256 manifest完全一致；PNG add/delete/update与computed add/delete/update均0。
- Verification：`npm test 151/151 PASS`；`npm run build PASS`；browser `90/90 PASS`；visual run #1/#2均`76 passed / 38 skipped, diff0`。Personal三档完整matrix、Team、Management、Settings、Login均PASS/diff0；supported React #418、pageerror、console error、ReferenceError、horizontal overflow均0。
- Product source仅有safe Review presentation hook cleanup；DOM、文案、visual、business/data/action/permission/database/Migration contract均`UNCHANGED`。完整A/B/C/D classification、consumer graph、collision/specificity及5.6 deferred evidence见`docs/PHASE5_PERSONAL_CLOSURE_AUDIT.md`。

## Phase 5.5D — Checkpoint B / Personal Secondary Views（2026-08-27）

- PHASE 5.5D VERDICT: `PASS`。Checkpoint A=`PASS`；Checkpoint B=`PASS`；Phase 5.5D=`COMPLETE / PASS`；Phase 5.5E=`READY / NOT STARTED`。Branch/base=`codex/opc-visual-system-v5` / `b26844a21a87705e1848477c855f42ff8ec98c0b`；implementation commit=`03bcbc96b7120f8a611714a49222f17704092feb`。未merge main、未部署阿里云。
- Grammar：Content=`PERSONAL CONTENT WORKFLOW`；Runs=`EXECUTION EVIDENCE + CANDIDATE ACCEPTANCE`；Review=`PERSONAL EVIDENCE REVIEW`。Content五阶段/项目交接、Runs四态/native details/accept Action fields与Review daily/weekly pure builders均保持；`proposed < accepted authority`，Review仍read only。
- Product source：仅PersonalContentView、PersonalRunsView、PersonalReviewView各增加一个bounded root class。Personal Knowledge/Projects/Task/Today、actions、lib、FormDialog、PendingSubmitButton、TopNav、data/permission/database/Migration diff均`NONE`；business semantics=`UNCHANGED`；temporary product layer=`NONE`。
- 新`personal-secondary.css`：447 lines / 12,581 bytes / 68 rules / 79 selectors / 226 declarations；79/79 root scoped；bare/important/has/route-query-href/new token均0。Card Soup：Content `1/1/0`、Runs `0/0/0`、Review `0/0/0`；maximum outlined nesting 1。
- Checkpoint B legacy retirement：Globals `-13 rules / -19 selectors / -46 declarations / important 0`；Light OS `-5/-6/-7/0`；Company Pilot `0/0/0/0`；IA `-3/-5/-9/0`。Personal Review old Team presentation owners=`RETIRED/SPLIT`；`dashboard-panel-heading`与shared foundation因Management等真实消费者`KEEP UNTIL 5.6`。Content/Run legacy由Personal owner收口，Team真实消费者继续由`.team-workspace-app` owner承接。
- Browser新增9个supported secondary cases，三档验证Content五阶段/交接href、Runs四态/pointer details/accept不提交、Review daily/weekly完整只读surface。`npm run test:browser 90/90 PASS`；supported React #418/pageerror/console/ReferenceError/horizontal overflow均0。
- Browser preflight发现3312 server把自然日期due notification写回tracked Projects visual fixture，导致Projects family同一未读徽标diff。修复为browser-only output副本并新增静态contract；恢复本轮测试污染后，Projects family 7个冻结visual cases全部diff0，Projects product/snapshot modification=`NONE`。
- Snapshot：最终`72 PNG / 6 computed`。新增PNG 0；只更新existing Content 390/1440、Runs 390/1440、Review 390/1024/1440共7张；三份existing computed JSON只增加`personalRunRow`。Knowledge、Projects、Today、Task、Team、Management、Settings、Login最终diff0。
- Verification：`npm test 150/150 PASS`；`npm run build PASS`；browser `90/90 PASS`；visual run #1=`76 passed / 38 skipped, diff0`；visual run #2=`76 passed / 38 skipped, diff0`；human review=`PASS`。完整证据见`docs/PHASE5_PERSONAL_KNOWLEDGE_SECONDARY_IMPLEMENTATION_REVIEW.md`。

## Phase 5.5D — Checkpoint A Final Gate / Personal Knowledge（2026-08-27）

- CHECKPOINT A FINAL: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `5ab2db504c6f01fb0a1a9ea32583a4c12107863d`；Knowledge implementation commit: `c7c4841e9a0a2c834b24cc6de31e2fa0436ace67`。Phase 5.5D仍`IN PROGRESS`；Checkpoint B=`READY / NOT STARTED`；Phase 5.5E=`NOT STARTED`；未merge main、未部署阿里云。
- Knowledge=`HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`，Human > AI PASS。11 forms、5 FormDialog、11 action occurrences / 9 unique actions保持；AI Proposal、Intake、Question answer、Document revision与Distillation apply均保留显式human confirmation边界。Actions、lib business、database、Migration与冻结Personal secondary sources diff均NONE。
- 新`personal-knowledge.css`实际为674 lines / 99 rules / 130 selectors / 343 declarations；130/130 root scoped，bare/important/has/route-href/new token均0。Card Soup：Overview、Organize/Distill、Document Review均`1/1/0`，maximum outlined nesting 1。
- Globals最终退役99 rules / 119 selector entries / 304 declarations；Light OS split 1个mixed `.knowledge-grid` arm；Company Pilot/IA NONE。Knowledge legacy residue 0；app-wide foundation/Dialog/Form shared owners因真实消费者保留到对应surface migration。
- Supported-product hydration contract在独立test-only commit `5ab2db5`关闭；11 routes、三档33/33 direct matrix、real Link、Today→Intakes、reload与pointer interaction PASS，React #418/pageerror/console/ReferenceError/overflow均0。Rapid hard-nav intermittent #418继续分类为`KNOWN NON-PRODUCT FRAMEWORK RELIABILITY DEBT`，不是产品Bug修复。
- Snapshot modification in final gate: `0`。最终72 PNG / 6 computed；Projects family、Today/Task、Content/Runs/Review、Team、Management/Settings/Login全部diff0；visual run #1/#2均`76 passed / 38 skipped`；human review PASS。
- Verification：`npm test 148/148 PASS`；`npm run build PASS`；`npm run test:browser 81/81 PASS`；runtime/overflow 0。Product source=`BOUNDED KNOWLEDGE PRESENTATION ONLY`；business semantics unchanged；temporary product layer/new tech debt=`NONE`。完整证据见`docs/PHASE5_PERSONAL_KNOWLEDGE_SECONDARY_IMPLEMENTATION_REVIEW.md`。

## Phase 5.5D Checkpoint A Blocker — Personal Knowledge Browser Contract Decomposition（2026-08-27）

- BROWSER CONTRACT VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `a90efb8ee5afd4db0304c39fed671dc0cbc8cff2`。Supported Product Hydration=`PASS`；Checkpoint A=`READY TO RESUME / NOT YET PASSED`；Checkpoint B/Phase 5.5E=`NOT STARTED`；未merge main、未部署阿里云。
- 原单页11次rapid `page.goto` mega case已从release browser contract删除。11个Knowledge state改为fresh Playwright page/test lifecycle的direct route matrix；390/1024/1440均覆盖visible body、业务控制、无提交client interaction、pageerror/console/ReferenceError/overflow fail-fast。
- 新增真实产品路径：Overview→Questions→Documents→Intakes全部使用现有Next Link；Today通过真实`知识待确认`metric Link进入Intakes；Documents gaps通过真实Link进入Intakes；Direct Intakes reload后仍可pointer打开/关闭batch FormDialog。
- 新增browser-owned deterministic route/Today fixtures：route fixture为保留中Knowledge fixture的byte-identical测试副本；Today复用现有Personal knowledge root，只提供2条pending intakes，使真实metric自然指向`review=intakes`；未修改产品routing、data semantics或visual fixture。首次supported-flow运行的3个失败为选用了同时含Questions的完整Knowledge fixture而得到正确的`review=questions`，不是runtime/hydration错误；修正fixture ownership后三档3/3 PASS。
- Reliability：Direct matrix `33/33 PASS`；Today→Intakes tablet独立进程`10/10 PASS`；Direct Intakes+Dialog tablet独立进程`10/10 PASS`；full browser连续三轮均`81/81 PASS`。Supported contract内React `#418=0`，pageerror/console/ReferenceError/overflow均0，retries/sleep/suppression均0。
- 历史rapid hard-document replacement下的intermittent React #418保留为`KNOWN NON-PRODUCT FRAMEWORK RELIABILITY DEBT`，未写成FIXED或SUPPRESSED。Next 15.5.21内部`__NEXT_HYDRATED`实验因focused run 7仍出现#418而未保留；无test-mode env、helper或experimental fingerprint进入仓库。
- Verification：`npm test 148/148 PASS`；普通`npm run build PASS`；`npm run test:browser`连续3轮各`81/81 PASS`，且post-build/browser-owned fixture最终复跑`81/81 PASS`。本轮按合同未运行visual；72 PNG modification=`NONE`。
- Product JSX/JS、PersonalKnowledgeView、FormDialog、PendingSubmitButton、CSS、Actions、business/data/permission/Migration modification均`NONE`；Knowledge product WIP source hash保持。完整证据见`docs/PHASE5_HYDRATION_TEST_CONTRACT.md`。

## Visual Baseline Provenance + Personal Projects Family Repair（2026-08-27）

- VISUAL BASELINE INTEGRITY VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `06a7a1f35c41262750a68e52bea5f022f9c45e67`。Root cause `C — stale/wrong stored baseline` confirmed；contributing gap `B — build provenance not enforced` resolved。Checkpoint A=`READY TO RETRY`；Checkpoint B/Phase 5.5E=`NOT STARTED`；未merge main、未部署阿里云。
- 新增repository-owned `scripts/ensure-visual-build.mjs`，以稳定排序的path+bytes覆盖package/lock、Next/config及`app/components/lib/public/src`，生成source/build-env/composite SHA-256；marker仅在成功build后写入`.next/.opc-visual-build-provenance.json`，不记录credential、git SHA或mtime。missing/corrupt/mismatch均rebuild，match才reuse。
- `npm run test:visual`与`npm run test:browser`均受guard保护；canonical build/test环境显式覆盖本机`NEXT_PUBLIC_*`与secret/API-key输入，只使用非敏感fixture placeholders。由此消除clean worktree下Integrations对本机`.env.local`的隐性依赖；Integrations snapshots未修改、最终diff0。
- 新增4 tests覆盖missing marker、matching reuse、source-byte mismatch与corrupt marker。临时fixture内完成stale-source proof，未修改产品源码。
- Fresh canonical no-update gate严格为`64 passed / 30 skipped / 8 failed`：只命中Personal Projects family 8张；其他60 PNG diff0、6 computed PASS。人工逐一检查old/new/diff后仅更新failure manifest中的8张；PNG保持68，新增/删除0。
- 8张变化仅为已提交final CSS的divider-led schedule advisory、compact Project edit button及其在Dialog遮罩下的自然显现。Product JSX/JS、CSS、Action、data/permission/business semantics、database/Migration modification=`NONE`。
- Verification：`npm test 147/147 PASS`；`npm run build PASS`；`npm run test:browser 36/36 PASS`；最终fail-fast连续3轮`npm run test:visual`均`72 passed / 30 skipped`、68 PNG与6 computed diff0；390/1024/1440、390 Task Drawer pointer、pageerror/console/ReferenceError/overflow均PASS/0。
- 一次中间attempt在390 computed contract的Today→Projects hard navigation捕获既有intermittent React `#418`；未retry/suppress/计为PASS，保留trace并重置连续计数。其后新的fail-fast三轮全绿；无因flake修改产品/test/snapshot/fixture。完整证据见`docs/PHASE5_VISUAL_BASELINE_REPAIR.md`。

## Phase 5.5C — Personal Projects + Personal Task V5 migration（2026-08-26）

- PHASE 5.5C VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `8a1ae4b37bb4ae6ec2f496850f6656e0f19c8c91`；implementation commit: `8741844ead4dcbf3420dc5729e74b9426673c049`。未merge main、未部署阿里云、未开始5.5D。
- 新增root-scoped owner `app/styles/v5/personal-projects.css`：643 lines / 103 rules / 135 selectors / 301 declarations；135/135 root scoped，bare/important/has/route-href/new token均0。
- PersonalProjectsView只增加两个additive presentation hooks。PersonalTaskCard、ProjectTimeline、Today、actions、domain helper与原Personal fixture source diff均NONE；Personal Task保持native details，不采用Team Drawer。
- Globals精确退役41 rules / 49 selector entries / 130 declarations / 1 important。Today仍真实消费的timeline和Task base按KEEP/SPLIT保留。
- 新增独立deterministic Personal Projects fixture，原Today fixture不变。Snapshots定向更新Projects 390/1440；新增Projects 1024、expanded Task 390/1440、Edit dialog 390/1440、closing 1440、done 390共7张。
- 最终68 PNG / 6 computed；新computed guards为`personalProjectObject`与`personalTaskObject`。Untouched baseline diff0，noise NONE，连续两次full visual run均`72 passed / 30 skipped`。
- Verification：`npm test 143/143 PASS`；build PASS；browser `36/36 PASS`；390/1024/1440 Projects + rich Task/dialog/lifecycle PASS；pageerror/console/ReferenceError/horizontal overflow均0。
- CSS/visual modification：approved Personal Projects/Task presentation only。Business/data/permission/Action/Migration modification：`NONE`。完整证据见`docs/PHASE5_PERSONAL_PROJECTS_TASK_IMPLEMENTATION_REVIEW.md`。
- PHASE 5.5D READY: `YES — SEPARATE APPROVAL REQUIRED / NOT STARTED`。

## Phase 5.5B — Personal Operating Shell + Today V5 Migration（2026-08-26）

- PHASE 5.5B VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `01de082b7885118b0e6bacfa10f3a546b64c7b86`；implementation commit: `c893616600b4c630ff6c5884e7379732d1bbf03a`。未merge main、未部署阿里云、未开始5.5C。
- `app/page.js`只additive增加`.personal-workspace-app`；`PersonalTodayView.js`只增加`personal-today-hero/home/primary`三个presentation class。DOM、文案、四项metric/href、NewTaskDialog/Planning/Task wiring、hidden-mounted architecture均保持。
- 新`personal-shell.css`为452 lines / 11,786 bytes / 64 rules / 74 selectors / 245 declarations；新`personal-today.css`为323 / 9,454 / 51 / 66 / 152。140/140 selector root scoped，bare/important/has/route/href/new token均0。
- Personal Today authority收口为Immediate Work > Attention > Planning > Projects > Codex > Metrics；三档Card Soup `7/7/0 → 2/2/0`，metric full-outline `4 → 0`，depth保持1，shadow/overflow 0。
- Globals精确退役16 rules / 18 selector entries / 48 declarations：metric、dashboard execution/context及exact dashboard panel current owner。Focus/heading/workspace-tools/scope/shell/dialog shared legacy因Personal Review、Team、Management或Settings真实consumer保留并记录退出条件。
- Browser新增Personal deterministic JSON server与三档root、identity、四metric exact href、focus、Attention 4、Planning、Projects、Runs、Card Soup/overflow guards；390/1440真实pointer打开检查关闭New Task Dialog。
- Snapshot从59增至61，新增Personal New Task Dialog 390/1440。Existing Personal 14张按manifest定向更新：Today 3张body+shell，其他11张shell/common chrome only。Team/Management/Settings/Login existing PNG全部diff0。三份computed增加/重定向Personal shell/Today primary/dialog keys，Management keys不变。
- Human review完成Today 390/1024/1440、Dialog 390/1440及其余11张Personal shell diff。首次no-update差异仅approved Personal targets；定向更新后visual run #1/#2均`65 passed / 25 skipped`、61 PNG与6 computed diff0；baseline noise NONE。
- Verification：`npm test 142/142 PASS`；build PASS；browser `33/33 PASS`；pageerror/console/ReferenceError/hydration #418 recurrence/horizontal overflow均0；390 Team Task Drawer pointer继续PASS。
- Product expansion、business/data/permission/Action/Migration modification: `NONE`。Frozen Projects/Task/Knowledge/Content/Runs/Review business source、FormDialog/WorkspaceTools/TopNav、actions/lib diff均NONE。完整证据见`docs/PHASE5_PERSONAL_SHELL_TODAY_IMPLEMENTATION_REVIEW.md`。
- PHASE 5.5C READY: `YES — SEPARATE APPROVAL REQUIRED / NOT STARTED`。

## Phase 5.4C — Team Tools + Knowledge + Runs + Content V5 Migration（2026-08-26）

- PHASE 5.4C VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `d89fe8ebc18527588b585a5c1e18a4c0fe91269c`；implementation commit: `94594164689261808a4ef502a7629a3b92b542f6`。Phase 5.4已`CLOSED`，不创建5.4D；未merge main、未部署阿里云、未开始5.5。
- Tools=`UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY`，三档Card Soup `7/7/1 → 1/1/0`；六个shortcut为compact rows，Sales Assistant是唯一完整boundary且shadow/gradient/AI glow均0。Owner/Member visibility、configured env、project filter、全部href与外部API contract保持不变。
- Knowledge=`RESOURCE INDEX`，Card Soup保持`0/0/0`；visibility继续是plain metadata。Runs=`EXECUTION TRACE / LOG`，Card Soup `1/1/0 → 0/0/0`；status在390保持局部indicator。Content=`PRODUCT BOUNDARY STATE`，Card Soup保持`0/0/0`，copy/CTA/href不变。
- 新`app/styles/v5/team-secondary.css`：282 lines / 6,731 bytes / 37 rules / 39 selectors / 158 declarations；root scoped 39/39，bare/important/has/route/href/new token均0。Tools/Knowledge/Runs为CSS-only；Content只增加`team-content-boundary` root class；没有generic secondary framework。
- Tools legacy从Light OS / Company Pilot精确退役9个full rules、12个selector arms、24个declarations，3个mixed arms机械split。`.tool-kicker`因Projects Delivery保留；Knowledge/Run legacy因Personal consumers保留；Content foundational owners继续保留。退出条件见`docs/PHASE5_SECONDARY_TEAM_IMPLEMENTATION_REVIEW.md`。
- Snapshot只定向更新Tools 390/1440两张；新增Knowledge 2、Runs 2、Content mobile 1。最终59 PNG；其余52张existing PNG、Review、Today、Projects、Overlay与全部non-Team diff0。三份Team computed增加有限secondary guards，Review与Core V5 guards diff0；6 computed contracts PASS。
- Human review覆盖Tools 1440/390 before/after/diff、Knowledge 1440/390、Runs 1440/390、Content 390及四页真实1024。Utility/resource/trace/boundary语义与同一Work OS visual language均PASS，四页没有退化成同一种模板。
- Verification：`npm test 138/138 PASS`；`npm run build PASS`；`npm run test:browser 30/30 PASS`；visual run #1/#2均`63 passed / 24 skipped`、diff0；390 Task Drawer pointer click PASS；pageerror/console/ReferenceError/hydration #418 recurrence/horizontal overflow均0。
- Constitution closure：goal completed YES；scope creep/business semantics/product expansion/new tool/capability/role/permission/data/workflow NONE；duplicate ownership NO；new tech debt NONE；temporary adapter/component/flag/fallback/bridge均0。Actions/backend/database/Migration diff均NONE。
- PHASE 5.5: `READY / NOT STARTED`。

## Phase 5.4B — Team Review Evidence Reading Surface Implementation（2026-08-26）

- PHASE 5.4B VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `1fb2675740bb9a99e1a5a6ce698f0a68689b40ce`；implementation commit: `4ba5885b6bf35be9ae69e68fadfd64efd4812294`。Review only；未开始Phase 5.4C，未merge main，未部署阿里云。
- Review现为`EVIDENCE READING SURFACE`，authority=`observed/submitted evidence > daily/weekly synthesis > AI growth`。顺序继续是Page Identity → Daily → Weekly → History → Growth；Daily=current evidence summary、Weekly=periodic synthesis、History=audit trail、Growth=low-authority annotation。
- `ReviewView.js`只增加4个bounded presentation classes。`buildDailyReview/buildWeeklyReview`、growth filter、workReports periodEnd sort、全部业务字段/label/copy/empty branch、route、permission均UNCHANGED；actions/database/Migration均NONE。
- 新`app/styles/v5/team-review.css`：265 lines / 6,647 bytes / 38 rules / 47 selectors / 139 declarations；root scoped 47/47，bare/important/has/route/new token均0。加载顺序为Projects owner之后、Task overlay之前。
- IA legacy精确退役8个完整rules、16个Review selector arms、18个declarations与1个`!important`；mixed Workflow arms保留，IA Review residue为0。Globals/Light shared `.team-today-grid/.dashboard-focus-panel/.dashboard-panel-heading/.review-body`继续服务Personal/Management，`.growth-track-item`继续服务Management；退出条件为Phase 5.5/5.6对应consumer migration。
- Review Card Soup在390/1024/1440均从`1/1/0 → 0/0/0`，nested outline depth 0。1440 Daily/Weekly两列、History/Growth full width；1024/390自然单列，report content无clipping，三档overflow 0。
- Browser新增三档Review heading/content/order/Card Soup/overflow contract；unit新增source/CSS ownership contract。三份Team computed JSON各增加`reviewWorkspace/reviewPrimary/reviewHistory`。
- Initial no-update visual严格只有Review 390/1440两张PNG和三份Team computed失败；定向更新后完整visual run #1/#2均`58 passed / 20 skipped`、54 PNG current diff0、6 computed PASS。其他52张PNG、Today/Projects/overlays/Tools和全部non-Team diff0；snapshot noise NONE。
- Human review：1440/390 before/after/diff与1024真实render均已检查；证据阅读面、Daily扫描、Weekly synthesis、History audit trail、AI降权、mobile顺序与Precision Work OS全部PASS；dashboard/Card Soup recurrence NONE。
- Verification：`npm test 136/136 PASS`；`npm run build PASS`；`npm run test:browser 27/27 PASS`；visual连续两轮PASS；pageerror/console/ReferenceError/hydration #418 recurrence/horizontal overflow均0。
- Constitution closure：goal completed YES；scope creep/business semantics/product expansion/new object/role/permission/data/workflow NONE；duplicate ownership NO；new tech debt NONE；temporary adapter/wrapper/feature flag/fallback均0。完整证据见`docs/PHASE5_REVIEW_IMPLEMENTATION_REVIEW.md`。
- PHASE 5.4C READY: `YES — SEPARATE APPROVAL REQUIRED / NOT STARTED`。

## PROJECT GOVERNANCE BOOTSTRAP（2026-08-26）

- PROJECT GOVERNANCE VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `c28e9ed279330a020b238e2bba2bb0e3fe722c11`。本轮为 `DOCS-ONLY / GOVERNANCE ONLY`；未开始 Phase 5.4B，未 merge `main`，未部署阿里云。
- 新增 `docs/PROJECT_CONSTITUTION.md`，状态 `ACTIVE`，Authority `PROJECT-WIDE`，Scope `ALL FUTURE CHANGES`；正式冻结 Mission、Core Work Loop、Product Boundary、Product Expansion Gate、business semantics、source of truth、AI authority、security、architecture/CSS evolution、integration、migration、regression、documentation、change/closure/cleanup/simplicity/release gates。
- Highest-priority hierarchy 已写入 Constitution 与 `AGENTS.md`：Constitution → Project Context → Decisions → Current State → Roadmap → current Active Exec Plan / Phase Contract → CODEX_RESULT。低层文档不得静默覆盖高层文档；长期方向变化必须先做显式 product decision 并更新 Constitution。
- `AGENTS.md` 保留原 Product boundary、Execution rules、Verification rules 与 Completion report；将原“active plan可重新定义产品”的冲突语义收口为 Constitution 优先，并更新 FIRST READ / required reading order。
- `PROJECT_CONTEXT.md` 仅增加 Authority 链接，没有重写 domain context。`DECISIONS.md` 新增 `D-019 — Project Constitution is the highest persistent constraint`。
- `CURRENT_STATE.md` 已明确拆分 Production state 与 Active development state；生产 exact release 修正为 `d35b568fb96606ada6fcf296ce63f2777796cfec`，V5 分支明确尚未 merge `main`、尚未部署 production；Phase 5.1/5.2/5.3 PASS，5.4A PASS，5.4B/5.4C NOT STARTED，当前 regression baseline 为 unit 134、build PASS、browser 24、visual 58/20、54 PNG、6 computed、runtime errors 0。
- `ROADMAP.md` 增加 Constitution 治理入口与 Phase 5 engineering consolidation 状态；明确 Phase 5 不是产品版本扩张，最终必须通过 legacy retirement、dead-code cleanup 与 ownership closure 收口。
- Document conflict audit：`AGENTS.md` active-plan override wording=`CONFLICT / CORRECTED`；`CURRENT_STATE.md` production SHA、implementation branch与active-plan wording=`STALE / CORRECTED`；`PROJECT_CONTEXT.md`、`DECISIONS.md`、`ROADMAP.md` core product statements=`CONSISTENT`。`docs/exec-plans/active/V2.2.md` 为 completed historical plan，保留原文件，不重组 exec-plan 系统，不得覆盖 Constitution。
- 首次 `npm test` 因独立 worktree 未安装 lockfile 中的 `@larksuiteoapi/node-sdk` 在导入阶段中止；执行本地 `npm ci --no-audit --no-fund` 恢复依赖后从头复跑，最终 `134/134 PASS`。`package.json` / lockfile Git diff: `NONE`。
- `npm run build`: `PASS`。Browser / visual: `NOT RUN — docs-only, no runtime change required`；current accepted baseline remains browser `24/24 PASS`, visual `58 passed / 20 skipped`, 54 PNG diff 0, 6 computed PASS。Snapshot update: `NONE`。
- Product source diff: `NONE`。Runtime diff: `NONE`。`app/`, `components/`, `lib/`, `tests/`, CSS, snapshots, database, Migration, package and runtime config diff: `NONE`。

## Phase 5.4A — Review / Tools / Secondary Team Views V5 Migration Contract Audit（2026-08-26）

- PHASE 5.4A VERDICT: `READY / IMPLEMENTATION SPLIT REQUIRED`。Branch/base: `codex/opc-visual-system-v5` / `5e2cfee90a25ee00bd19e909a53c5a665a6d49b4`。本轮docs-only/read-only；产品JSX、CSS、tests、snapshots、fixture、actions、backend、database、Migration diff均NONE，未开始implementation、未merge main、未部署阿里云。
- 新增`docs/PHASE5_SECONDARY_TEAM_VIEWS_AUDIT.md`。完整冻结Review/Tools/Content/Knowledge/Runs共325行源码的DOM、data/algorithm、permission、env、href、ID、empty branch与status/visibility/configuration semantics。
- Target：Review=`EVIDENCE READING SURFACE`；Tools=`UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY`；Knowledge=`RESOURCE INDEX`；Runs=`EXECUTION TRACE / LOG`；Content=`PRODUCT BOUNDARY STATE`。禁止generic Secondary Page/Card/List。
- Review authority=`observed evidence + submitted record > derived daily/weekly synthesis > AI growth suggestion`。源码有4个Card class但runtime只有growth item是完整圆角边界，当前AI建议反而成为唯一Card。Review Card Soup三档均`1/1/0`，target `0/0/0`。
- Tools Card Soup三档均`7/7/1`，target `1/1/0`；Knowledge `0/0/0`保持；Runs `1/1/0→0/0/0`；Content `0/0/0`保持。三档nested outline depth最大1，overflow 0。
- CSS owner：Review跨Globals `11/15/23`、Light `14/20/27`、IA `14/29/34`并有1个`!important`；Tools跨Light `5/6/15`与Company `8/11/20`；Knowledge/Run/Content owner均与Personal或support surface共享。未来必须Team-only same-commit retirement，shared owner保留到Phase 5.5/5.6，不能全局误删。
- Recommended split：`5.4B Review only`，新`app/styles/v5/team-review.css`；`5.4C Tools + Knowledge + Runs + Content`，新`app/styles/v5/team-secondary.css`。Review只允许bounded presentation classes；Content只允许一个root class；其余CSS-only。所有新selector 100% `.team-workspace-app` scoped，bare/important/has/route/new token均0。
- Snapshot contract：current 54 PNG / 6 computed。5.4B direct只允许Review 390/1440；5.4C direct只允许Tools 390/1440，并建议新增Knowledge 2、Runs 2、Content mobile 1，共5张。1024由browser/computed保护；Today/Projects/overlays与全部non-Team保持diff0。
- Runtime coverage gap：Team Content/Knowledge/Runs当前没有repository PNG/browser/computed；Tools没有shortcut pointer或外部launch执行覆盖。未来只保护Tools href/visibility，不真实跳外部服务。
- Verification：`npm test 134/134 PASS`；`npm run build PASS`；`npm run test:browser 24/24 PASS`。首轮visual在隔离worktree因缺少current baseline使用的本机`.env.local`，仅Integrations 390/1440配置状态不同而为`56 passed / 20 skipped / 2 failed`，未更新snapshot；复用同一只读环境后完整复跑`58 passed / 20 skipped`，54 PNG diff0、6 computed PASS、snapshot update NONE。
- Audit runtime：五页390/1024/1440真实render，pageerror/console/ReferenceError/horizontal overflow均0。Product/CSS/visual/behavior modification: `NONE`。PHASE 5.4B READY: `YES — REVIEW ONLY / SEPARATE APPROVAL REQUIRED`。

## Phase 5.3C — Shared Task Drawer + Team-scoped Dialog Presentation（2026-08-26）

- PHASE 5.3C VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `43ecbff3ac9f724b6f7ad7c49e07e2081d819a9c`；implementation commit: `9c13800a969429b0748b605f59c81f17b25e6463`。未merge main、未部署阿里云、未开始Phase 5.4。
- 新增`components/team-workspace/TaskEditDrawer.js`，Today/Projects直接共用Drawer shell、permission、Result和Comment。Today完整字段/历史说明/returnView parity保持；Projects仍只编辑assignee/collaborators/waiting/priority/status/blocker，title/summary/workType/projectId保持hidden与read-only inspect。Permission没有新增Workspace owner/admin rule。
- Projects Task interaction完成`SCAN FIRST → INSPECT → EDIT ON DEMAND`。永久controls `5 fields + disclosure + Save → 0`，显式action为1个Link；Task高度1440/1024/390为`255→111.88 / 328→111.88 / 650→178.25px`。Card Soup保持page 1、Project 1、depth 1、shadow 0，三档overflow 0。
- 新增`app/styles/v5/task-overlay.css`：333 lines / 40 rules / 53 selectors / 185 declarations；root scoped 53/53，bare/important/has/route/new token均0。Drawer desktop 540px/100dvh，mobile 100%/100dvh，panel独立scroll、header sticky；没有实现或声明sticky footer。Team Dialog desktop 560px、mobile 358px并保持短事务角色。
- Legacy retirement：Globals完整rules 12 / selector entries 14 / declarations 49；Light OS 1/1/1。Task Drawer legacy residue 0；global FormDialog owner保留给Personal/Settings/Members/Integrations。FormDialog.js、CommentThread.js、MemberCheckboxPicker.js、actions/backend/database/Migration diff均NONE。
- Snapshot：新增16张（Projects Drawer 2 + 7 Dialog × 2）；定向更新Projects main 2、Today Drawer 2、Today Result 2及Team computed 3。Current 54 PNG / 6 computed；全部untouched与non-Team baseline diff0。Visual final run #1/#2均`58 passed / 20 skipped`、current diff0。
- `npm test`: `134/134 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `24/24 PASS`。Owner与readonly Projects Drawer、Result Dialog、search URL/anchor close、7类Project Dialog在390/1024/1440均PASS；pageerror/console/ReferenceError/hydration #418 recurrence/horizontal overflow均0。
- Product semantics、route architecture、Server Action、database与Migration modification: `NONE`。Remaining coverage debt：未提交真实write form；done Projects、populated governance、enabled Delivery internals和Today Comment既有redirect仍未在本阶段扩展或修复。完整review见`docs/PHASE5_TASK_OVERLAY_IMPLEMENTATION_REVIEW.md`。

## Phase 5.3B — Team Projects Workspace Canvas Implementation（2026-08-26）

- PHASE 5.3B VERDICT: `PASS / PROJECT WORKSPACE CANVAS READY`。Branch/base: `codex/opc-visual-system-v5` / `9fd4c588ad6e34daae784a6c2a10650a931acd97`；implementation commit: `d2904dd965599e67bc28f8991ed82efdb135db22`。未merge main、未部署阿里云、未开始5.3C。
- 新`app/styles/v5/team-projects.css`：670 lines、106 rules、128 selectors、325 declarations；root-scoped 128/128=100%，bare/`!important`/`:has()`/new token均0。`layout.js`只在Team Today owner后增加import。
- `ProjectsView.js`只做bounded presentation JSX：Identity/Lifecycle/Facts/Actions+Settings/Work/Governance/Delivery outer grouping。静态contract保持17 actions、87 named fields、31 hidden names、22 required、17 forms、11 native details/summary、12 FormDialogs、2 CommentThreads、2 IDs；TodayView、FormDialog、CommentThread、MemberCheckboxPicker与actions未改。
- Card Soup三档均为page `9/9 → 1/1`、per Project `7/7 → 1/1`、Task depth `2 → 1`、shadow `0`、pill-like `7 → 1`。Project name主导，New Task是Project primary，Save为settings action，governance为divider-led，MemberPanel secondary，Delivery outer only。
- Task height 1440/1024/390：`264→255 / 314→328 / 692→650px`。Permanent Task controls保持`5 fields + disclosure + Save`，没有隐藏或移除；最终scan-first与shared Drawer明确延后5.3C。
- Legacy diff：Globals处理38 rules/47 Project selector arms/122 declarations，保留dormant `.task-collaboration-grid`和non-Project mixed arm；Light处理11/12/24并保留4个Report/Run/Knowledge/shared arms；Company Pilot处理21/26/52并机械保留12个Report/Tools arms。没有legacy Project owner + later V5 duplicate chain。
- Snapshot：只更新Projects 390/1440两张PNG和三份Team computed中的有限Projects guards；36张untouched PNG diff0，Today/Shell/Review/Tools/Personal/Management/Settings diff0，6/6 computed PASS。
- Hydration watch：一次中间full visual尝试在Personal Knowledge 390和Personal Projects create-task 1024 load捕获`#418`；未加retry/sleep/suppression。60个fresh production context + 50个仓库Visual目标实例均无法复现；final full visual连续两轮0 recurrence。详见implementation review。
- Verification：`npm test 128/128 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`；390 Today Drawer→Result Dialog real pointer PASS；visual run #1/#2均`42 passed / 12 skipped`、current baseline diff0；final pageerror/console/ReferenceError=0，三档overflow=0。
- Runtime coverage未扩大声明：Projects write submissions、done Projects、populated governance和enabled Delivery internals仍未被当前deterministic runtime接受。Migration=`NONE`。Phase 5.3C技术边界READY，但必须单独授权。

## Phase 5.3A — Team Projects + Task Drawer / Dialog Interaction Migration Contract Audit（2026-08-26）

- PHASE 5.3A VERDICT: `READY / IMPLEMENTATION SPLIT REQUIRED`。Branch/base: `codex/opc-visual-system-v5` / `611893e3c44ce2cf1db950d6f3d28885ec09a3ca`。本轮docs-only/read-only；未修改ProjectsView、TodayView、FormDialog、CommentThread、CSS、tests、fixture、snapshots、actions、backend、database或Migration，未开始implementation、未merge main、未部署阿里云。
- 新增`docs/PHASE5_PROJECTS_INTERACTION_AUDIT.md`。完整冻结1,226行ProjectsView的DOM树、17个direct action + Comment action、全部form/hidden/visible field/required/min/default/returnView/ID/aria，以及真实component/RLS/RPC permission contract。
- PROJECT OBJECT: `WORKSPACE CANVAS`。目标层级为Identity → Operational Facts → Collaboration → Project Work → Governance → Optional Delivery Outer Bridge；Project primary action=`New Task`，page-heading primary仍为`New Project`。
- Current deterministic density：document 1440/1024/390为1,601/1,662/2,867px；active Project为866/934/1,801px；one Task为264/314/692px。每Task永久显示5个field + 1 collaborator disclosure + 1 Save，同时有Result/Comment；结论`PERMANENT EDIT STATE=CONFIRMED PRIMARY DENSITY SOURCE`。
- Card Soup：三档current fixture均为page `9/9`、per active Project `7/7` full-outline/rounded，Task nested boundary depth 2、shadow 0。5.3B target为page最多`2/2`、per Project最多`1/1`、depth最多1、shadow继续0；scope/count改plain metadata，仅保留真实lifecycle status。
- Shared Task Drawer: `RECOMMENDED — 5.3C`。Projects已有`task` query/anchor和action redirects，Page/TeamWorkspace已有focusTaskId；只需bounded prop wiring，不需新route/store。5.3C必须机械提取Today TaskEditDrawer、保留returnView/field/action/permission/result/comment，并把永久Task form controls降到0。
- Recommended split：`5.3B Projects Workspace Canvas` + `5.3C Shared Task Drawer / Team-scoped Dialog Presentation`。5.3B file plan=`app/styles/v5/team-projects.css`；5.3C=`app/styles/v5/task-overlay.css`。FormDialog有10 consumer files / 29 direct calls，本Phase不授权global JSX/API/footer rewrite。
- Delivery Module=`IN SCOPE OUTER ONLY`；cohort/group/learner/day-plan/exception deep redesign延后。MemberPanel保持members/settings href与role copy，只允许未来降视觉权重。
- CSS audit：Globals current Project match 37 rules/47 selectors/120 declarations；Light 11/16/24；Company Pilot 21/38/52且含mixed Report/Tool selector lists。Overlay为Globals 18/19/81 + Light 1/1/1。未来必须exact retirement/split，不能按token broad delete或创建generic primitives/overlays framework。
- Current visual/runtime gaps：Projects只有390/1440 direct PNG，无1024 PNG；Projects Create Project/Task/Member/Milestone/Risk/Decision/Comment/Result overlay PNG与pointer submission均0；done Projects、populated governance、enabled Delivery无runtime fixture。5.3B/5.3C不得虚报这些路径。
- Verification：`npm test 126/126 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`；390 Today Task Drawer→Result Dialog real pointer PASS；`npm run test:visual 42 passed / 12 skipped`；38 PNG diff0、6 computed PASS、snapshot update NONE；pageerror/console/ReferenceError/horizontal overflow=0；hydration `#418` recurrence=0。
- PHASE 5.3B READY: `YES — PROJECT WORKSPACE CANVAS ONLY`。PHASE 5.3C: `REQUIRES SEPARATE APPROVAL / NOT STARTED`。Remaining implementation blocker within 5.3B approved scope: `NONE`；permission-affordance mismatches和enabled Delivery coverage为已记录existing debt，不在视觉审计中修复。

## Phase 5.2B — Team Today Command Center Implementation（2026-08-25）

- PHASE 5.2B VERDICT: `PASS / TODAY COMMAND CENTER READY`。Branch/base: `codex/opc-visual-system-v5` / `0c767d5183badf516553944b83fceac215ef75e5`；implementation commit: `a1289107edd3ceb355056baf4ea84a31647b2ab9`。未merge main、未部署阿里云、未开始Phase 5.3。
- TodayView source diff: `NONE`；迁移前后内容SHA均为`24bea0f14ed194f84ae82dc7d7ad491dca0e92b6`。actions、team-collaboration、insights、workspace-time、DOM/text/class/action/formAction/field/hidden/href/permission/Top3/Daily Plan业务逻辑均未修改。
- 新`app/styles/v5/team-today.css`：620 lines、100 rules、132 selectors、283 declarations；root-scoped 132/132=100%，bare/`!important`/`:has`/route selector/new token均0。`app/layout.js`只在V5 Shell后增加import。
- CSS ownership：同commit从Globals退役79 rules/113 selectors/205 declarations，Light退役3/3/7，IA退役10/17/26；总计92 rules/133 selectors/238 declarations。shared primitive、Drawer/Dialog与historical dead Today selector保持，未形成新EOF双写。
- Visual hierarchy：Plan Status=`OPERATING BAR`；Top 3=`PRIMARY CANVAS`；Quick Capture=`UTILITY`；Task Map=`GROUPED WORK ROWS`；AI Evidence权重低于waiting operational state；Results=`EVIDENCE FOOTER`。1440为856/280px，1024 Top3→Quick单列，390保持Header→Plan→Top3→Quick→Map→Attention→Results与16px shell gutter。
- Card Soup：390/1024/1440 submitted closed均`6/6/0 → 2/2/0`（full-outline/rounded/shadow）；Plan open `7/7 → 3/3`；pill-like desktop `3→1`、mobile `2→1`。
- Initial no-update visual严格只有Today direct 3、Team computed 3与desktop Drawer backdrop失败；Projects/Review/Tools及全部non-Team共31张untouched PNG diff0。最终只更新3张`TODAY_COMMAND_CENTER`和1张`TODAY_BACKDROP_ONLY`；Result Dialog snapshot update 0。
- Computed：3份Team contract新增Today九个区域与Task Row有限guards，并补Drawer/Dialog panel字段；Shell、Button、Drawer/Dialog既有值、Project card/container diff0；6/6 computed PASS。
- Hydration #418：Trace定位到既有Personal visual helper直接改写date input与React hydration竞争。production循环可复现；style/text各80/80稳定，date input mutation第72次复现。Phase 5.0.5已有固定server clock/fixture date，因此删除重复test-only input mutation；未增加retry/sleep/错误豁免。之后full visual连续两次42/12，runtime guards 0。
- Verification：`npm test 126/126 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`；390真实Task Row→Drawer→Result Dialog pointer flow PASS；visual run #1与#2均`42 passed / 12 skipped`；pageerror/console/ReferenceError=0，390/1024/1440 overflow=0。
- Remaining debt：deterministic runtime只覆盖submitted Daily Plan；其他状态仍只有static action/field contract。Drawer/Dialog redesign、Projects、shared primitives与historical dead selectors未开始。

## Phase 5.2A — Team Today Command Center Visual / Interaction Migration Contract Audit（2026-08-25）

- PHASE 5.2A VERDICT: `READY FOR TODAY COMMAND CENTER IMPLEMENTATION`。Branch/base: `codex/opc-visual-system-v5` / `26495436985c923328c017078f5d7d91d6886207`。Primary direction: `Precision Work OS`。本轮docs-only/read-only；未修改TodayView、CSS、JSX、tests、fixture、snapshots、actions、backend、database或Migration，未开始5.2B、未merge main、未部署阿里云。
- 新增`docs/PHASE5_TODAY_MIGRATION_AUDIT.md`，完整冻结587行TodayView的业务derivation、DOM顺序、TodayTaskRow Link/read-only/field contract、Task Drawer URL/permission、9个form节点与1个formAction override。
- Target model: Page Identity → Plan Operating State/Workflow → Top 3 Primary Canvas → Quick Capture Utility → Remaining Work Map → Waiting/AI Evidence → Results Evidence Footer。现有DOM顺序已满足目标，`JSX CHANGES REQUIRED: NO`；5.2B预期TodayView SHA保持`1485a290318b1e5bb2d5ae499a219566ee39b68f82f9fa047d578d58c8f8acc3`。
- Page primary model: Plan未完成时，默认open的Plan workflow内部action成为页面最明显行动；submitted/late时不制造永久CTA，Top 3主导。Quick Capture的`加入今天`只属于utility context；Drawer/Result Dialog各自保留独立primary。
- Daily Plan matrix已冻结NO POLICY、NO REPORT、AWAITING PLAN CONFIRMATION、DRAFT、AI UNAVAILABLE、SUBMITTED、LATE、REVISION。`open={!submitted}`、全部action/formAction、hidden/visible field、candidate repeated fields、warning/status label与redirect均不得改变；`awaiting_feedback/awaiting_progress_confirmation`继续落入当前draft form。
- Form/action contract: Daily generate/confirm/save draft/submit/revision、Quick create、Routine save、Drawer update/result与Comment add逐项记录。Comment从Today提交后当前固定回Projects task anchor且无returnView，分类为preserved existing behavior，不在视觉Phase修复。
- Current Card Soup baseline（submitted fixture / Today body）：390/1024/1440均为full-outline structural `6`、rounded structural `6`、shadow `0`、visible button `1`、visible controls `3`；desktop pill-like semantic surfaces `3`，mobile `2`。六个surface为Plan Status、Top 3、Quick Capture、Task Map、Attention、Results；Drawer单独计且冻结。
- 5.2B target: submitted closed `6/6 → 2/2`，保留Top 3 primary canvas + Quick Capture utility；Plan open最多`3/3`，Today body shadow继续0。Type/Scope/Count改plain metadata，常驻pill-like surface最多1个真实status；Task row divider/form border/focus ring不为数字删除。
- CSS audit: Globals `2943–3558`为current Today principal owner；Light `280–294`拥有Routine entry；IA `8–80/273–283`补充Daily Plan。实证`.today-plan-detail .daily-plan-panel`以更高specificity继续赢过later IA的margin/padding/background，形成split owner。5.2B必须由新`app/styles/v5/team-today.css`一次收口，100% `.team-workspace-app` scoped、bare selector/`!important`/`:has`/route selector均0，并同commit精确退役current Team Today-only entries。
- Shared `.button/input/select/textarea/.empty-state/.status-pill/.member-picker/.stack-form/.compact-grid`、Drawer/Dialog与无current consumer的historical `.today-command-* / .today-context-grid / .today-items-panel`保持不动；不借本轮清dead code或迁global primitive。
- Responsive target: 1440保持1160px Today canvas并让Top 3约856px、Quick utility约280px；1024保持764px单列Top3优先；390保持Header → Plan → Top3 → Quick → Map → Attention → Results、16px shell gutter、5列Bottom Nav与no overflow，不新增Client折叠器或假tabs。
- Snapshot contract: direct Today 3张；overlay最多4张且仅backdrop；其余Team Projects/Review/Tools 6张与全部non-Team/support 25张，共31张必须diff0。Team computed只新增有限Today guards；existing Shell、generic Button、Drawer/Dialog与Project objects必须diff0。
- `npm test`: `126/126 PASS`；`npm run build`: `PASS`；`npm run test:browser`: final full rerun `15/15 PASS`；`npm run test:visual`: final full rerun `42 passed / 12 skipped`，38 PNG diff0、6 computed PASS、snapshot update `NONE`。390 real pointer Task Row → Drawer → Result Dialog PASS；final runtime/pageerror/console/ReferenceError/overflow guards 0。
- Baseline noise: browser首次14/15与visual首次41/42分别在不同untouched surface捕获一次React hydration `#418`；两次完整复跑均未复现，仓库仍无产品/test diff。记录为`NON-BLOCKING HARNESS FLAKE / MUST WATCH`；5.2B final gate若再次出现不得用retry隐藏。
- PHASE 5.2B READY: `YES`。Remaining implementation blocker: `NONE`。Daily Plan非submitted状态当前没有runtime screenshot coverage；5.2B不得声称这些状态已做runtime visual acceptance，如引入state-dependent隐藏/滚动必须先增加test-only deterministic coverage并重新审批范围。

## Phase 5.1B — V5 Foundations + Team Shell Implementation（2026-08-25）

- PHASE 5.1B VERDICT: `PASS / APP CHROME READY`。Primary direction: `Precision Work OS`。Branch/base: `codex/opc-visual-system-v5` / `6b2b6054b40141f84e1f12b722a22628e9d40e75`；implementation SHA: `288c3627f440be6dc9e6767a0ddf4f9e9e697634`。未merge main、未部署阿里云、未开始Phase 5.2。
- 唯一产品JSX变化：正常`TeamWorkspace` root从`page-shell workspace-app`增加`team-workspace-app`；Unavailable root、DOM hierarchy/order、class、copy、href、aria、route、permission与业务行为均未改变。
- 新增`app/styles/v5/tokens.css`：1个`:root`、57个全新`--v5-*`declaration，覆盖Surface/Text/Border/Accent/Status、spacing、radius、type、shadow与motion；没有覆盖legacy token。新增`app/styles/v5/team-shell.css`：433 lines、59 rules、64 selectors、234 declarations；root-scoped `64/64 = 100%`，bare shell selector `0`，`:has`/route selector `0`，`!important 0`。
- Shell result：1440/1024保持224px fixed rail与1168/764px canvas；390保持fixed Bottom Navigation并收敛为exact 5 columns、16px gutter、`env(safe-area-inset-bottom)` safety。ScopeBanner full-border/radius `1/1 → 0/0`，WorkspaceTools降为Team-scoped tertiary utility；Today/Projects/Review/Tools body与global Button/Form/Card保持冻结。
- Legacy retirement：从Globals/Light OS精确删除8个approved Team-only rule occurrence / 17 declarations，包括原`.scope-banner-actions`内2个`!important`；shared `.workspace-nav/.workspace-shell/.scope-banner/.workspace-tools`继续服务Personal/Management/Settings。当前是`.team-workspace-app`bounded compatibility bridge，不是global EOF override。
- Initial no-update visual：`13 failed / 29 passed / 12 skipped`；失败精确落在9个批准Team direct targets、desktop overlay test首张与3个Team computed contracts。Personal、Management、Login、Members、Workflow Settings、Integrations等untouched执行项全部通过，未接受scope leak。
- 人工视觉review：已检查Today 1440/1024/390 before/after/diff与Projects 1440/390 before/after/diff；sidebar、active nav、canvas、Scope rail、WorkspaceTools、mobile nav与density均PASS，无新增Card Soup、奇怪空白或营销页感。
- Snapshot update：9个`TEAM_SHELL` PNG（Today 3、Projects 2、Review 2、Tools 2）+ 2个`OVERLAY_BACKDROP_ONLY` desktop PNG（Task Drawer、Result Dialog）。Drawer/Dialog本体computed diff 0；25个untouched PNG diff 0；没有全量snapshot update。
- Computed contract：只更新3个Team JSON，且变化仅为`workspaceShell/workspaceNav/navLinks`；`primaryButton/ghostButton/todayTaskRow/taskDrawer/taskDrawerPanel/dialog/projectContainer`全部diff 0。Personal/Management computed diff 0；6/6 contracts PASS。
- `npm test`: `126/126 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`。390px Task Drawer真实pointer click、Result Dialog open、role/route/permission surface全部保持通过。
- `npm run test:visual`: final run #1 `42 passed / 12 skipped`；run #2 `42 passed / 12 skipped`；全部current baseline diff 0，第二次运行没有新噪声。
- Runtime / overflow：pageerror `0`；console error `0`；ReferenceError `0`；1440/1024/390 horizontal overflow `0`。CSS modification: `INTENTIONAL V5 TEAM SHELL ONLY`。Visual modification: `INTENTIONAL TEAM APP CHROME ONLY`。Business/database/migration modification: `NONE`。
- 新增`docs/PHASE5_SHELL_IMPLEMENTATION_REVIEW.md`并更新Design System Spec与Visual Roadmap。Remaining blocker: `NONE`；Phase 5.2 technical gate `READY / NOT STARTED`。

## Phase 5.1A — V5 Foundations / Team Shell CSS Migration Contract Audit（2026-08-25）

- PHASE 5.1A VERDICT: `READY FOR V5 SHELL IMPLEMENTATION`。Branch/base: `codex/opc-visual-system-v5` / `85c3cb3aa9689035b06678914640b54ecf1b13fe`。本轮为docs-only只读审计；未开始5.1B、未merge main、未部署阿里云。
- 新增`docs/PHASE5_SHELL_MIGRATION_AUDIT.md`。完整冻结Team shell DOM、五层CSS exact occurrence/line/media/specificity/property/winner、1440/1024/390 responsive matrix、V5 token roles、legacy retirement、visual/computed approval protocol。
- JSX CHANGE REQUIRED: `YES — one semantic root class only`。`.workspace-nav/.workspace-shell`同时服务Team、Personal、Management与Workflow Settings；5.1B必须只给正常TeamWorkspace root增加`team-workspace-app`，否则无法在Personal/Management要求diff 0时迁移Team shell。DOM层级/顺序、nav/role/permission/query/behavior不变；不创建Shell component/Context/provider/framework。
- V5 file plan: 仅`app/styles/v5/tokens.css`与`app/styles/v5/team-shell.css`。`:root` V5 tokens不覆盖旧变量；Team file只写root-scoped selector。`primitives.css`、全站`.button/.card/input/status`切换延后。
- Legacy retirement: 5.1B删除Team-only `.team-heading-tools`、`.team-heading-tools .workspace-tools`、`.scope-banner.team`、`.scope-banner-actions`及对应responsive declarations；跨Personal/support的nav/shell/brand/switcher/tool/base scope rules保留给未迁consumer，Team通过唯一root建立有截止点的bounded owner，不新增裸selector EOF override。
- Responsive target: 1440与1024继续224px persistent sidebar，内容约1168/764px；390继续fixed 5-column Bottom Nav，增加safe-area contract，Team canvas inline gutter 16px。ScopeBanner降为context rail，WorkspaceTools只改position/weight，Today/Projects/Review/Tools body不重做。
- Snapshot contract: 9张direct Team shell target；Task Drawer/Result Dialog最多4张只允许backdrop条件diff；其余Personal/Login/Members/Workflow/Integrations/Management共25张必须diff 0。Computed只允许三个Team JSON的`workspaceShell/workspaceNav/navLinks`及新增shell fields变化，button/task/drawer/dialog/project fields和三个Personal/Management JSON保持0 diff。
- Baseline gates: `npm test 126/126 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`；`npm run test:visual 42 passed / 12 skipped`，38 PNG diff 0、6 computed PASS、390px Task Drawer real pointer click PASS、runtime/overflow errors 0、snapshot update `NONE`。
- 本轮CSS、JSX、components、product source、tests、snapshots、fixtures、actions、backend、database、Migration modification均为`NONE`。PHASE 5.1B READY: `YES`；本轮未自动执行。

## Phase 5.0.5 — Repository-owned Deterministic Visual Clock（2026-08-25）

- PHASE 5.0.5 VERDICT: `PASS`。Branch/base: `codex/opc-visual-system-v5` / `7b81bc2dd3306c2fa0d490292291a0b73aa2c083`；implementation SHA: `e0278f2f36a90b6e5f8242f5ec83e373090c2558`；final documentation HEAD以最终完成输出为准。未merge main、未部署阿里云、未开始Phase 5.1。
- Clock: 新增test-only `tests/visual/fixed-time.cjs`，使用native Date Proxy固定`2026-08-24T12:00:00+08:00`（UTC `2026-08-24T04:00:00.000Z`），显式`TZ=Asia/Shanghai`。仅Team visual Next 3310与Personal visual Next 3311通过绝对、quoted、保留既有值的`NODE_OPTIONS --require`加载；mock Supabase、普通browser Next与production不加载。
- Date compatibility: `new Date()`、`Date.now()`、`Date()`、explicit string/numeric constructors、`Date.parse()`、`Date.UTC()`、prototype methods与`instanceof Date`全部PASS；未设置`OPC_VISUAL_TEST_NOW`时no-op，非法值fail-fast，带空格preload路径child-process contract PASS。
- Visual mock fixture date: `FIXED / VISUAL ONLY`。visual config只给mock注入`OPC_VISUAL_FIXTURE_DATE=2026-08-24`，不注入Date Proxy；普通`playwright.config.mjs`不含该env，因此`npm run test:browser`的mock日期仍为natural、Next clock仍为real。
- Absolute fixture path portability: `RESOLVED`。保留既有visible date normalization，并在visual test层把Personal fixture绝对路径归一为repo-relative文本。仅定向更新Personal Content 390/1440共2张portability-only snapshot；fixture数据、产品DOM/JSX/JS、CSS与业务行为均未修改。
- Verification: `npm test 126/126 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`。Visual run #1与#2均为`42 passed / 12 skipped`；38 PNG diff 0、6 computed contracts PASS、390px Task Drawer真实pointer click PASS；pageerror/console error/ReferenceError/horizontal overflow均0。
- Architecture/dependency: new production dependency `0`、runtime product dependency `0`、client boundary `0`、product source modification `NONE`、CSS modification `NONE`、business behavior modification `NONE`。Snapshot update=`2 PORTABILITY-ONLY PERSONAL CONTENT SNAPSHOTS`。
- PHASE 5.1 READY: `YES`。

## Phase 5.0 — Visual Product Direction / Design System Audit（2026-08-25）

- PHASE 5.0 VERDICT: `VISUAL DIRECTION READY`。Branch/base: `codex/opc-visual-system-v5` / `189ba2e557e3b249d9377e36a315ba2967d8f710`。本轮只新增`docs/PHASE5_VISUAL_DIRECTION_AUDIT.md`、`docs/PHASE5_DESIGN_SYSTEM_SPEC.md`、`docs/PHASE5_VISUAL_ROADMAP.md`并追加本记录；product JSX/JS、components、CSS、actions、backend、database、routing、tests、fixture、snapshot modification均为`NONE`。
- Evidence: 实际查看现有全部38张PNG；使用deterministic fixture只读render Team Today/Projects，并读取6个computed contracts。1440/1024/390 shell分别为1168/764/390px；Team Today computed type为page title 34→26、section 17、body 14、secondary/label/caption 12；Project card 22px padding/12px radius；Dialog 560→356px/14px radius；Drawer desktop 460px/mobile full width。
- Core diagnosis: 当前不像成熟Work OS的原因不是缺少装饰，而是container parity、Card Soup、action层级不足、type/spacing/radius角色不稳定、support shell分裂和mobile stacked-desktop。Team Today full rendered page operational sample为13 bordered/8 rounded/2 buttons/3 badges；Team Projects为13 bordered/9 rounded/12 buttons/2 badges。Card Soup=`CONFIRMED / already increases scan cost`。
- P0/P1 scores（/50）: Team Today 29、Team Projects 22、Task Drawer 29、Team Review 35、Team Tools 28、Personal Today 21、Personal Projects 18、Personal Knowledge 28、Personal Review 36。最低项集中在Projects与Personal Today/Projects的container/action/density/mobile composition，不因文件或功能复杂就归因于单个CSS selector。
- PRIMARY VISUAL DIRECTION: `Precision Work OS`。目标为professional/restrained/clear/high-density-but-not-crowded/quiet premium；AI通过workflow、command、automation、knowledge、evidence和human confirmation表达，不引入purple glow、glass、neon或AI sparkle视觉。
- Alternatives: Editorial Knowledge Workspace只作为Review/Knowledge阅读节奏；Executive Command System只作为Management受控pattern。它们均不形成第二套Design System。
- Design system target: 小型semantic color set；spacing scale 4/8/12/16/24/32/48；radius roles control/card/panel/overlay/full；type roles Display/H1/H2/H3/Body/Small/Label/Metric；普通Card无shadow；完整border只用于control/object/selection/overlay；one primary action per context。
- Drawer verdict: Task Drawer应成为持续Task inspect/edit/result/evidence的Work OS核心interaction；desktop保留list context，mobile full-screen sheet并使用sticky header/footer。Dialog只处理create/confirm/short submission。此为future bounded interaction presentation，不授权修改Task语义或Server Action。
- CSS strategy: Option C `V5 semantic tokens/foundation + bounded View migration`。明确拒绝第六个global EOF override与一次重写7,242行。每个View migration必须收回对应legacy selector ownership，untouched surfaces diff 0；不得让同一selector在legacy/V5长期双写。
- Reference boundary: 只借鉴Linear的hierarchy/density/restraint、Attio的business data refinement、Notion的content calmness、Raycast的command/tool feeling；不复制品牌、CRM模型、document-first IA或desktop launcher形态。
- TEAM/PERSONAL MIGRATION ORDER: Team Shell → Team Today → Team Projects + Task Drawer/Dialog → Team Review/Tools/secondary → Personal parity → Settings/Management/Login → Visual Closure。Team first保持核心生产surface优先。
- Scope: P0为tokens/shell/primitives/Team Today/Projects/overlays/responsive；P1为Team secondary与Personal parity；P2为support surfaces；Task/Project/Knowledge semantics、routes/query、roles/permissions、actions/backend/database/Feishu、dark mode、framework change和全量CSS rewrite均OUT OF SCOPE。
- Visual regression protocol: 先deterministic clock；只更新批准target；before/after/diff人工review；untouched PNG diff 0；computed contract逐项old→new；snapshot与intentional visual change同commit；立即只读复跑second-run diff 0。
- PHASE 5.0.5 REQUIRED: `YES`。第一次visual implementation或snapshot update前必须提交repository-owned test-only deterministic visual clock；不得注入product bundle。本轮只使用临时process clock，没有实施5.0.5。
- PHASE 5.1 READY: `NO — blocked only by Phase 5.0.5`。Visual/product direction本身已经READY；不建议先拆actions、清dead code或继续架构重构。
- `npm test`: `120/120 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: final `15/15 PASS`，390/1024/1440、Task Drawer真实pointer click、role surfaces与runtime/overflow guards保持。一次pre-validation误将visual-only temporary clock用于browser server，暴露临时时钟未保留`Date.UTC`；该次不作为产品失败，移除browser clock后全量PASS，仓库无clock change。
- `npm run test:visual`: final `42 passed / 12 skipped`；38 PNG diff 0；6 computed PASS；snapshot update `NONE`。首轮只有Personal Content 390/1440因isolated worktree绝对fixture path产生2个expected diff；使用Phase 4已验证的临时fixture-root normalization只读复跑后全绿，配置立即恢复，tests/config/fixture/snapshot final diff `NONE`。
- Runtime guards: pageerror `0`、console error `0`、ReferenceError `0`、horizontal overflow `0`。Product source modification=`NONE`；CSS modification=`NONE`；Visual modification=`NONE`；Behavior modification=`NONE`；Snapshot update=`NONE`；Migration=`NONE`。
- Stop point: 未开始Phase 5.0.5，未开始Phase 5.1，未merge main，未部署阿里云。

## Phase 4 Closure Audit — Personal Workspace Architecture Stabilization Final Review（2026-08-25）

- PHASE 4 CLOSURE VERDICT: `CLOSED / PASS`。Branch/audit source HEAD: `codex/opc-role-work-loop-ui` / `ca7e0003e1c6e3ff080e435f1bfd3f668acac14f`。新增`docs/CODE_HEALTH_AUDIT_PHASE4.md`；本轮docs-only，未修改产品源码、CSS、tests/harness/fixture/snapshot、actions/backend/database/Migration，未部署阿里云、未合并main、未开始Phase 5。
- Final Code Health Score: `70/100`；Initial `48`、Phase 2 `62`。当前分项为Product/domain 10/15、Backend/permissions 12/15、UI architecture 14/15、CSS 4/15、Duplicate/dead 7/15、Regression safety 14/15、Change isolation 9/10。提升来自Team+Personal View边界、visual safety与timeline direct seam，不虚报双轨语义、legacy CSS、dead code或production coverage已解决。
- HomePage final: `461`行 / `23,139` bytes；仅1个page-local helper `opcHref`，HomePage为69–461共393行。职责限定route/searchParams、auth、Team/Personal dispatch、workspace/dashboard loading、routing/cross-view derived state、WorkspaceTools、href/props与shell dispatch；business forms/action UI/large domain algorithm/reverse provider为NONE。God Component=`RESOLVED`。
- Personal map: Today 180、Projects 293、Content 64、Knowledge 491、Runs 98、Review 53、PersonalTaskCard 219、NewTaskDialog 37、EmptyState 3；全部Server boundary。Today/Content/Runs/Review评级GOOD，Projects/Knowledge ACCEPTABLE，无NEEDS FOLLOW-UP/BLOCKER级View。
- Architecture graph: `app/components/lib`共95个JS/JSX/MJS文件、210 local edges；circular import `0`、Personal View→Page reverse import `0`、Phase 4 new client boundary `0`、Context/provider/barrel/generic framework `NONE`。Shared leaves直接服务Today/Projects并消除原Page dependency。
- Timeline final: `lib/projectTimeline.mjs` 81行，local-time/referenceDate/default-current-time/caller-immutability contract保持；3个fixed-date tests覆盖window/progress/overdue/bar/conflict/nodes。HomePage不再拥有算法，monthCalendar未合并或修改。4.5A唯一architecture blocker=`RESOLVED`。
- Phase 4 line evolution: 1,638(start)→1,640(4.0)→1,514(4.1)→1,164(4.2B)→954(4.3B)→540(4.4B)→461(4.5B)。成功依据是职责进入View/leaf/domain owner，不是行数本身。
- CSS final: foundation 43→globals legacy 5,970→Light OS 685→Company Pilot 241→IA overrides 303，总7,242行；Phase 4五层CSS和layout diff NONE、hash保持。CSS stability提升但global cascade debt未消失，CSS score仅4/15。
- Known product debt: single intake promote UI仍无`!workspaceId`而backend拒绝workspaceId；normal workspace index/fixture仍无可达冲突证据，分类`KNOWN PRODUCT DEBT / PRESERVED / NOT FIXED / NOT CLOSURE OR RELEASE BLOCKER`。
- Confirmed dead仍存在且未删除：ScopeBanner `canManageWorkflows`、Team Projects `DashboardPlanningBoard/buildMonthCalendar` imports、Team Today `projectTasks/adhocTasks`、GapCard/LevelBadge/ModuleCard。它们不阻塞closure、Visual Redesign、merge或release。
- Visual portability: natural date跨2026-08-24→25曾实证12个expected diff；当前仍靠未提交process clock，分类`TEST PORTABILITY DEBT`。VISUAL REDESIGN READINESS=`CONDITIONAL READY`；Phase 5.0只读audit可开始，但第一次视觉实现/snapshot更新前必须建立repository-owned test-only clock。Cross-OS font raster为CI debt，不是architecture/local redesign blocker。
- Coverage gaps: Projects lifecycle/date conflict与Knowledge modes/write branches为KNOWN DEBT；真实Owner/Member、Supabase write、Feishu round trip与Boss为PRODUCTION ACCEPTANCE GAPS，不把mock evidence当生产验收。Architecture closure blockers=`0`；known product release blockers=`0`。
- Production divergence: 最新可信exact deployed release是`d35b568fb96606ada6fcf296ce63f2777796cfec`（2026-08-24 Phase 2 Aliyun RC）；`docs/CURRENT_STATE.md`的`7be3eaa`字段已被后续部署记录 supersede。Current HEAD比production多30 commits/78 files，Phase 3与Phase 4均未部署。本轮ALIBABA DEPLOY=`NOT EXECUTED`。
- Main divergence: fetch后`origin/main=0a4f6c8de754d136b8f5d81e56986b37316281da`，current branch `0 behind / 70 ahead`，merge base同main；155 files、23,807 insertions/3,203 deletions。Ancestry/conflict blocker `0`，适合建立formal PR/RC，但70 commits跨多个阶段，不建议无review直接merge。MAIN MERGE=`NOT EXECUTED`。
- Product behavior: 唯一明确变化为Personal Review blank route→真实只读Review；其余Phase 4为mechanical architecture extraction。Phase 4 CSS modification NONE；existing visual modification NONE；Personal Review新增3张baseline，全量38 PNG最终diff 0。
- Full gates: `npm test 120/120 PASS`；`npm run build PASS`；`npm run test:browser 15/15 PASS`；`npm run test:visual 42 passed / 12 skipped`，38 PNG diff 0、6 computed PASS、snapshot update NONE；390px Task Drawer pointer click PASS；pageerror/console error/ReferenceError/horizontal overflow均0。
- Closure criteria全部PASS。ARCHITECTURE CLOSURE BLOCKERS=`0`；PRODUCT RELEASE BLOCKERS=`0 known code blockers`；Merge/deploy没有发现code blocker，但正式PR review与独立production RC smoke仍是流程门禁。
- PRIMARY NEXT PHASE: `Phase 5.0 — Visual Product Direction / Design System Audit`。SUPPORTING PREREQUISITE: repository-owned test-only deterministic visual clock before first Phase 5 visual implementation/snapshot update。Actions split、dead cleanup、intake mismatch与cross-OS CI进入trigger-based backlog；本轮未实施。

## Phase 4.5B — Project Timeline Domain Helper Extraction（2026-08-25）

- PHASE 4.5B VERDICT: `PASS`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `19bc1b61de2604cc8c3d0bc286bd51b17502345e`；implementation SHA: `368ec1204b557fc49b46af3421b049a602dfbcf1`。Final branch HEAD为本记录所在的 documentation closure commit，精确 SHA记录在最终完成输出。未部署阿里云、未合并 `main`、未开始正式 Phase 4 Closure Audit。
- 新 module: `lib/projectTimeline.mjs`，81行。完整移动 `dateKey/dateFromKey/buildProjectTimeline` cluster；直接 import既有 `taskProgress` from `./opc.mjs`，没有复制 progress逻辑、没有改 `monthCalendar.mjs`、没有 generic date utils。
- `buildProjectTimeline(projects, tasks, dependencies = [], length = 30, referenceDate = new Date())`：新增最后一个 optional referenceDate。内部 `new Date(referenceDate)`复制后再 local `setHours(12,0,0,0)`；默认生产行为仍取真实当前时间，HomePage不传 referenceDate，caller Date不被修改。
- Mechanical equivalence: `dateKey`和`dateFromKey`与 base逐字一致；builder除 `export`、末尾 referenceDate参数、`todayDate`从 `new Date()`变为 `new Date(referenceDate)`外，startDate-3、todayIndex=3、days/rows/taskBars/nodes字段、offset/clamp、progress、deadline overdue、date fallback、conflict filter和 today/exact node selection均无差异。
- HomePage: `540`行 → `461`行；移除 page-local helper cluster和不再需要的 `taskProgress` import，新增 `buildProjectTimeline` domain import。调用保持 active projects/state tasks/dependency analysis/length，历史 `currentView === "today" ? 30 : 30`明确为 `30`。Routing/auth/loading/derived state/href/props/dispatch diff `NONE`。
- Unit protection: 新增 `tests/projectTimeline.test.mjs`，93行 / 3 tests。固定 local `2026-08-24T12:00:00`，覆盖10天窗口首日2026-08-21、today index/key/marker、reference不变性、2 tasks/1 done=50%、active overdue/done not overdue、task bar offset/progress、dependency conflict、Today累计 `dueAt <= today` 与非Today exact due task。
- Architecture checks: `lib/projectTimeline.mjs → app/page.js` import `0`；完整 `app/components/lib`静态 import graph circular dependency `0`；new dependency `0`；new client boundary `0`；generic date abstraction `0`；`lib/monthCalendar.mjs` diff `NONE`。
- Frozen scope: CSS、Views、actions/backend/database/Supabase/routing/hrefs/props/timeline presenter/monthCalendar/Team Workspace/visual harness/snapshots diff `NONE`。Phase 4.5A记录的其他 dead code与 single-intake workspace mismatch继续 `PRESERVED / NOT FIXED`。
- `npm test`: `120/120 PASS`（原117 + projectTimeline 3）；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`，390/1024/1440和390px Task Drawer真实 pointer click保持通过。
- `npm run test:visual`: `42 passed / 12 skipped`；38 PNG diff `0`，6 computed contracts PASS，snapshot update `NONE`。使用临时、未提交的 baseline-date process clock和同一 deterministic fixture；临时时钟/env link/fixture-path config均在提交前恢复或移除，visual portability debt未修。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Behavior modification: `NONE`。Visual modification: `NONE`。CSS modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。Domain module ownership modification: `YES`。Testability improvement: `YES`。
- PHASE 4 ARCHITECTURE CLOSURE BLOCKER: `RESOLVED`。READY FOR PHASE 4 CLOSURE AUDIT: `YES`。本轮未自动执行 Closure Audit。
- Remaining known debts: repository-owned deterministic visual clock、notice producer/consumer contract test、workspace single-intake mismatch、uncovered Projects/Knowledge branches及Phase 4.5A列出的既有 dead code；均不是本轮 blocker。

## Phase 4.5A — HomePage Orchestration Ownership & Closure Audit（2026-08-25）

- PHASE 4.5A VERDICT: `BOUNDED CLEANUP RECOMMENDED`。Branch/base/current source SHA: `codex/opc-role-work-loop-ui` / `1e4058ff0a093961a468b4741b05a8d56fbe6729`。本轮为 docs-only只读审计；未执行 4.5B、未执行正式 Phase 4 Closure Audit、未部署阿里云、未合并 `main`。
- 新增 `docs/PHASE4_ORCHESTRATION_AUDIT.md`。`app/page.js` 当前 `540` 行 / `26,364` bytes，HomePage本体 `393` 行；职责为 imports/constants、team/personal routing/auth、personal loading/derived state、WorkspaceTools/search/notification、href/props assembly和七个 View dispatch。业务 View JSX已不在 Page，God Component结论为 `RESOLVED`。
- Ownership verdict: route/auth/data load/status buckets/selection/mode validation/WorkspaceTools/href/props/dispatch保持 `KEEP`；不推荐 Context、registry、state manager、generic view-model或 shared framework。当前 Personal View→Page reverse import `0`，`app/components`静态 import graph circular dependency `0`。
- Pure helpers: `dateKey/dateFromKey/buildProjectTimeline`均有 active consumer，不是 dead code。Builder结果同时进入 Personal Today与Projects，但68行算法依赖真实时钟且没有直接单测；`lib/monthCalendar.mjs`是 UTC自然月/周 lane算法，`ProjectTimeline`是 client presenter，Team Projects没有 active equivalent，三者不可互换。
- Historical expression: `currentView === "today" ? 30 : 30`由 initial commit `db815d3`引入，历史没有不同 branch，分类 `CONFIRMED REDUNDANT`；本轮未删除。
- RECOMMENDED PHASE 4.5B: 仅机械移动 timeline helper cluster到 `lib/projectTimeline.mjs`，增加默认保持当前行为的 injectable reference date + fixed-date unit test，并把 dead ternary改为明确 `30`。其余 orchestration保持不动；4.5B需要单独批准。
- NOTICE audit: `NOTICE_MESSAGES`共34 keys，全部在 personal action redirect路径存在 producer；stale key `0`。Page imports全部有运行消费者；HomePage stale import `0`。
- Confirmed unused（只报告）：`TeamWorkspace.ScopeBanner.canManageWorkflows`；Team `ProjectsView`的 `DashboardPlanningBoard`与`buildMonthCalendar` imports；Team `TodayView.projectTasks/adhocTasks`；`GapCard/LevelBadge/ModuleCard`。本轮未做 cleanup。
- Route audit: team query优先且在 snapshot后 early return；backend-enabled无team入口认证后转 cloud personal Workspace；backend-disabled走安全验证后的 local/legacy workspace。双轨是既有 domain debt，不在 Phase 4 UI closure改写。
- Dispatch audit: Today/Projects/Content/Knowledge/Runs继续同时 render并以 `hidden`保持历史 DOM contract，Review按 active条件render。没有性能证据支持 closure前改为 registry/conditional router；结论 `KEEP / feature-touch only`。
- Date-sensitive visual debt: Personal timeline/Today/calendar/review/dashboard notification、Team Today及Management均读取 production clock。Phase 4.3B已实证自然日变化导致12个 snapshot diff；repository-owned deterministic clock仍为 `KNOWN TEST PORTABILITY DEBT / EXPLICITLY DEFERRED`，不是产品架构 blocker。
- Single intake promote mismatch: UI无 `!workspaceId`，backend拒绝非空 workspaceId；normal workspace index未证明会产生 local pending intake。结论 `KNOWN PRODUCT DEBT / NOT PHASE 4 CLOSURE BLOCKER`，本轮未隐藏按钮或修改 action/backend。
- Provisional Code Health: `69/100`，Phase 2为 `62/100`。提升来自 Personal View/leaf边界、HomePage God Component消除与38 PNG/6 computed visual protection；个人/团队语义双轨、global legacy CSS、actions/backend大模块和 confirmed dead code仍存在。
- `npm test`: `117/117 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`；390/1024/1440、390px Task Drawer真实 pointer click及 runtime/overflow guards全部PASS。
- `npm run test:visual`: `42 passed / 12 skipped`；38 PNG diff `0`，6 computed contracts PASS，snapshot update `NONE`。使用未提交的 baseline-date process clock与同一 deterministic fixture；临时时钟/env link/fixture-path config均在提交前恢复或移除。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Product source / test / fixture / snapshot / CSS / visual / behavior / database / Migration modification: `NONE`。Documentation modification: `YES`。
- PHASE 4 CLOSURE BLOCKERS: architecture `1`（推荐 timeline bounded cleanup，或正式显式延期）；product release `0`。Remaining known debt: date visual portability、notice string contract test、workspace single-intake mismatch、uncovered Projects/Knowledge branches与既有 dead code。

## Phase 4.4B — Personal Knowledge Server Component Mechanical Extraction（2026-08-25）

- PHASE 4.4B VERDICT: `PASS`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `59913e18a7ed8a878df2b2c2af1b73bfc9b9a4b6`；implementation SHA: `f214b493d15567088172839f07206ec411185fac`。Final branch HEAD为本记录之后的 documentation closure commit，精确 SHA记录在最终完成输出。未部署阿里云、未合并 `main`、未开始 Phase 4.5。
- `app/page.js`: `954` 行 → `540` 行，减少 `414` 行。HomePage继续负责 backend/workspace loading、searchParams/routing、`knowledgeMode/reviewKind/documentGroup` validation、active batch selection、pending/locked/available intake derivation、review counts、全部 `opcHref` construction和 View dispatch。
- 新增 `components/personal-workspace/PersonalKnowledgeView.js`：`491` 行，Server Component，无 `use client`。只复用现有 `WorkspaceTools`, `FormDialog`, `PendingSubmitButton`, `EmptyState`；new shared leaf / Context / provider / barrel / generic mode abstraction / dependency: `NONE`。
- Props contract: `hidden`, `workspaceId`, `workspaceToolsProps`, `knowledge`, `navigation`, `counts`, `intakes`, `distillation`, `review`, `projects`, `knowledgeHrefs`。没有传 `state`, `searchParams`, route builder, everything或 giant view model。
- Local helper ownership: `documentReviewGroup` 函数体逐字移动为 View-local non-exported helper；`documentGroupCounts` 和 `visibleReviewItems` 只基于 HomePage已验证的 navigation + review items计算，不读取 URL，不复制 helper。
- Direct action contract: action occurrences `11` / unique actions `9`，sequence保持 apply distillation、start distillation、create intake、batch document confirm、batch intake promote、single intake promote、workspace update、document confirm、document revise、question intake、footer intake。三个 `createOpcIntakeAction` form保持独立字段/copy/return semantics。
- Href contract: HomePage预计算 `overview`, `distill`, `organize`, `chat`, `review.{questions,documents,intakes}`, `documentGroup.{review,draft,gaps}`, `documentByPath`；View内 `opcHref` occurrence `0`。18个 Link 的 branch、className、target/rel和 visible copy序列保持，document preview继续 encoded path + `_blank/noreferrer`。
- Mechanical contract: 搬迁前 section经仅 component props/href substitution后与新 View JSX逐字等价。DOM/form metrics保持 native `230`、className `114`、Link `18`、forms `11`、hidden inputs `18`、checkboxes `2`、textareas `6`、selects `3`、details/summary `1/1`、FormDialog `5`、PendingSubmitButton `8`、EmptyState `2`、aria `3`；action和field sequence exact。
- High Risk static checks: organize ready/failed/other status、start/apply batch fields、distill capture、document draft/gaps batch condition、intake batch slice/remaining count、single promote、permission regex、workspace update、question hidden metadata/pending boundary、document confirm/revise、unavailable branch和 workspace/local illegal combinations全部保持。Circular imports `0`；View → app/page reverse import `0`；new client boundary `0`。
- Pre-existing latent mismatch: `PRESERVED / NOT FIXED`。单条 intake promote UI仍未增加 `!workspaceId`，底层仍拒绝非空 workspaceId；没有隐藏按钮、改 action、改 backend或改 error handling。它只记录为 future follow-up candidate。
- Workspace/local split: workspace private knowledge继续走 chat + `updateWorkspaceKnowledgeAction`；local Markdown继续走 distill/organize/intake/document actions；手工 workspaceId + organize/distill仍只显示 shared heading/inventory，不新增 redirect/fallback。
- Runtime protection: Personal Knowledge 390/1440新增 `知识与 AI` heading、overview、action grid、inventory、confirmed “认识我” module count和 `知识补充/处理待确认/继续蒸馏/开始本轮整理` exact href assertions。没有填表或提交 confirm/revise/promote/create/start/apply/update action。
- Source-of-truth safety: visual继续使用 deterministic JSON/knowledge fixture，不连接真实账号、生产 Supabase或真实个人知识库；fixture、snapshot和真实 Markdown write `NONE`。
- CSS modification: `NONE`。SHA-256保持：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- Frozen existing Views/leaves diff: `NONE`。PersonalToday/Projects/Content/Runs/Review、PersonalTaskCard、NewTaskDialog、EmptyState未修改。
- `npm test`: `117/117 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`，390/1024/1440和390px Task Drawer真实 pointer click保持通过。
- `npm run test:visual`: `42 passed / 12 skipped`；38 PNG diff `0`，6 computed contracts PASS，snapshot update `NONE`。使用未提交的 baseline-date process clock与同一只读环境/fixture；临时 clock/env link/config均已恢复或移除。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Behavior modification: `NONE`。Visual modification: `NONE`。CSS modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。Component architecture modification: `YES`。
- Phase 4.5 re-evaluation: HomePage已主要是 loading/routing/derived-state/href/dispatch shell；没有立即需要拆的业务 UI。Phase 4.5若继续，先做独立 ownership/closure audit，不直接建立 generic orchestration abstraction。Remaining blockers: Phase 4.4B scope `NONE`；date-sensitive visual harness仍为 `KNOWN TEST PORTABILITY DEBT`。

## Phase 4.4A — Personal Knowledge Extraction Contract Audit（2026-08-25）

- PHASE 4.4A VERDICT: `READY FOR EXTRACTION`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `a530a3b1129512eb4dc69e9917915e43ca24089d`。本轮为 docs-only只读审计；未修改产品源码、测试、CSS、actions、lib、fixture、snapshot、database或Migration，未执行 Phase 4.4B。
- 新增 `docs/PHASE4_KNOWLEDGE_EXTRACTION_AUDIT.md`。准确 render boundary为 `app/page.js:516–939` 的完整 `section#knowledge.workspace-section`，共 `424` 行，完整包含 overview、organize、distill、review、shared inventory和 review footer。
- Component verdict: 单一 Server Component `PersonalKnowledgeView`；`NEW REQUIRED SHARED LEAVES: NONE`。现有 `WorkspaceTools/FormDialog/PendingSubmitButton/EmptyState` 足够；Knowledge-only `documentReviewGroup` 可与 visible/group filtering一起作为 View-local pure helper机械移动，不建立 helper prop、Context、barrel或generic mode framework。
- State machine: `params.review` truthy优先进入 review；否则 `knowledge=organize/distill`；默认 overview。`reviewKind`只接受 questions/documents/intakes并按 question→document→intake counts fallback；`documentGroup`只接受 review/draft/gaps并 fallback review。全部 parsing/validation继续留 HomePage。
- Workspace split: workspaceId模式使用 workspace bundle private knowledge、chat入口和 `updateWorkspaceKnowledgeAction`；local模式使用本机 Markdown、distill/organize、document/intake actions。两套语义不可合并。
- Direct action contract: action attrs `11` / unique actions `9`。`createOpcIntakeAction` occurrence `3`，分别为 distill capture、question answer和 review-footer capture；其余为 apply/start distillation、batch confirm、batch/single promote、workspace update、document confirm和document revise。
- DOM/form contract: native `230`、className `114`、Link `18`、forms `11`、hidden inputs `18`、checkboxes `2`、textareas `6`、selects `3`、details/summary `1/1`、FormDialog `5`、PendingSubmitButton `8`、EmptyState `2`、aria `3`。报告同时记录 shared/overview/organize/distill/review/inventory分区矩阵。
- Href recommendation: HomePage-owned `overview/distill/organize/chat/review/documentGroup/documentByPath`有限 families；不得复制 `opcHref`、传 builder function或建 KnowledgeRouter。
- Runtime coverage: current Personal Knowledge 390/1440真实覆盖 local available overview、1篇 confirmed document、8个 module cards、0 intake/0 batch/0 review item；organize、distill、review、workspaceId、unavailable和全部写入 branch均未覆盖，4.4B必须用静态 contract保护。
- Source-of-truth safety: visual使用 repository deterministic JSON/knowledge fixture，不连接真实 Supabase、真实账号或 Vanya真实个人知识库；Knowledge case没有提交任何 action，fixture/snapshot最终 diff `NONE`。
- Risk: overview LOW；distill capture MEDIUM；organize/review/batch apply/document confirm/revise/question answer/intake promote/workspace update/workspace split HIGH；blocker `0`。High表示必须机械比对，不要求先拆 mode components。
- Proposed 4.4B files: `app/page.js`, new `components/personal-workspace/PersonalKnowledgeView.js`, read-only assertions in `tests/visual/visual-baseline.visual.spec.mjs`, `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`, `docs/CODEX_RESULT.md`。不需要新 leaf、fixture或snapshot。
- `npm test`: `117/117 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer真实 pointer click及 runtime/overflow guards保持通过。
- `npm run test:visual`: final deterministic run `42 passed / 12 skipped`；38 PNG diff `0`，6 computed contracts PASS，snapshot update `NONE`。使用未提交的 baseline-date process clock；初次 isolated run因未链接同一 `.env.local` 仅出现2张 Integrations环境状态 diff，未接受，链接同一只读环境后的完整复跑通过；临时 clock/env link/config均已恢复或移除。
- CSS modification: `NONE`。五个 SHA-256与 Phase 4.3B一致。Behavior / visual / database / migration modification: `NONE`。
- Remaining blockers: Phase 4.4A scope `NONE`。Calendar/date-sensitive visual harness仍为 `KNOWN TEST PORTABILITY DEBT`；4.4B需要单独批准，本轮未开始。未部署阿里云、未合并 `main`。

## Phase 4.3B — Personal Projects Server Component Mechanical Extraction（2026-08-25）

- PHASE 4.3B VERDICT: `PASS`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `1d61cd8e3ef2bae69b05a4c6245896c403494f4c`；implementation SHA: `9778b383d97bdd15407b6d0a6257020aa128c0d2`。未部署阿里云、未合并 `main`、未开始 Phase 4.4。
- `app/page.js`: `1,164` 行 → `954` 行，减少 `210` 行。HomePage 保留 backend/data loading、searchParams/routing、requested project、scope/selection/visible project、default project、new-task defaults、timeline/schedule suggestions/dependency analysis、WorkspaceTools orchestration 与全部 direct `opcHref` construction。
- 新增 `components/personal-workspace/PersonalProjectsView.js`：`293` 行，Server Component，无 `use client`。只复用既有 `FormDialog`、`PendingSubmitButton`、`WorkspaceTools`、`ProjectTimeline`、`PersonalTaskCard`、`NewTaskDialog`、`EmptyState`；没有新增 leaf、Context、shared hub、barrel、generic abstraction 或 dependency。
- View props: `hidden`, `workspaceId`, `workspaceToolsProps`, `focusTaskId`, `createProject`, `newTask`, `projects`, `tasks`, `members`, `runs`, `comments`, `intakeDrafts`, `planning`, `projectHrefs`。HomePage 传入 bounded display groups，未传 route function、全量 state 或通用 view model。
- Direct action contract: action attrs `7` / unique actions `6`，依次为 create project、apply dependency suggestions、update project ×2、close project、reopen project、create retrospective；action/formAction、hidden fields、name/value 和 branch 顺序静态比对一致。
- Href contract: HomePage 预计算 `scopeByName`, `projectById`, `newTaskByProjectId`, `retrospectiveByProjectId`, `runById`；scope、selected project、new-task、Knowledge retrospective 与 latest-run URL/query/hash 语义保持，View 内没有 `opcHref`。
- Mechanical contract: 归一化 props/href 后，搬迁前后 Projects source body逐字等价；native elements `126`、className `53`、direct Link `4`、direct forms `7`、hidden inputs `12`、aria `3`、details/summary `2/2`、FormDialog `2`、PersonalTaskCard map `1`、EmptyState `2`，数量与关键顺序一致。
- High-risk static contract: closing/done/archived branch、close/reopen action、closeout summary/projectId、`kind === "project_retrospective"` + projectId match + pending/failed/promoted routing、retrospective action/hidden projectId/PendingSubmitButton，以及 suggestion edge/date/taskId/checkbox/apply action 全部保持。fixture 缺失的 lifecycle 状态没有通过修改产品逻辑或新增 snapshot 伪造 coverage。
- Runtime protection: Personal Projects 390/1440 验证 heading、timeline、scope tabs、active project tab/card、full TaskCard；真实 pointer click 打开/关闭 Create Project 与 NewTask dialog；snapshot 后切换 deterministic waiting project，验证 active-scope URL、waiting status、task detail 与 proposed-run exact href。
- Architecture checks: circular imports `0`；PersonalProjectsView → app/page reverse import `0`；new client boundary/shared hub/generic abstraction/dependency `0`。既有 Personal Today/Review/Content/Runs、PersonalTaskCard/NewTaskDialog/EmptyState、ProjectTimeline、WorkspaceTools 内容 SHA-256 均未变化。
- CSS modification: `NONE`。五个 CSS SHA-256 保持：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- `npm test`: `117/117 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、390px Task Drawer “提交工作结果”真实 pointer click、pageerror/console error/ReferenceError/horizontal overflow guards 全部保持通过。
- `npm run test:visual`: `42 passed / 12 matrix skipped`；38 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`。系统日期从 baseline 的 2026-08-24 进入 2026-08-25 后，首次只读运行暴露 12 个日期敏感 diff；没有接受这些差异，最终在 baseline date 的临时进程级时钟下完成只读全量复跑。临时时钟与 absolute fixture path 均未提交。
- Behavior modification: `NONE`。Visual modification: `NONE`。CSS modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。Component architecture modification: `YES`。
- Remaining blockers: Phase 4.3B 范围内 `NONE`。视觉套件仍有既有 calendar/date-sensitive baseline portability 限制；Phase 4.4 只重新评估为下一项 contract-audit 候选，本轮未开始。

## Phase 4.3A — Personal Projects Extraction Contract Audit（2026-08-24）

- PHASE 4.3A VERDICT: `READY FOR EXTRACTION`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `a0cefc78fd78617654435243d16c81a5297a60cf`。本轮为 docs-only 只读架构审计；未修改产品源码、测试、CSS、actions、lib、database、migration 或 snapshots，未执行 Phase 4.3B。
- 新增 `docs/PHASE4_PROJECTS_EXTRACTION_AUDIT.md`。准确边界为 `app/page.js:475–716` 的完整 `section#projects.workspace-section`，共 `242` 行；heading、WorkspaceTools、Create Project、NewTaskDialog、ProjectTimeline、schedule suggestions、scope/project tabs、project card/tasks、closeout、done history、retrospective 和 empty states 均包含在同一推荐 View 边界。
- Shared leaf verdict: `PersonalTaskCard`、`NewTaskDialog`、`EmptyState` 均已独立且不 import `app/page.js`，主要 reverse-dependency blocker 已消除。`NEW REQUIRED SHARED LEAVES: NONE`；4.3B 不应拆 ProjectCard、scope tabs、closeout 或 retrospective subcomponents。
- Routing contract: `requestedProject = explicit project || focusTask.project`；合法 params.scope 优先 inferred scope；waiting 归 active scope；selected project 必须属于 scoped collection，否则 fallback 第一项；visibleProjects 保持 0/1；defaultProjectId 只从 active/waiting requested/first project选择。全部继续留 HomePage。
- Action contract: direct action attrs `7` / unique actions `6`：create project、apply dependency suggestions、update project×2、close、reopen、create retrospective。NewTaskDialog 保持 2 个 task actions；PersonalTaskCard 保持 9 个 task action dependencies。4.3B 只能由 View/leaf 直接 import 原 action，不允许 wrapper 或 actions.js 修改。
- Href contract: Projects root 有五类 direct href——scope、scoped project、per-project new task、retrospective Knowledge、latest run。推荐 HomePage 预计算 `scopeByName/projectById/newTaskByProjectId/retrospectiveByProjectId/runById`；不传 route function、不复制 `opcHref`、不创建 registry。ProjectTimeline 的既有 client-owned `projectHref` 保持冻结。
- DOM/form contract: Projects root `1`；native openings `126`；className attrs `53`；direct Link `4`；direct form `7`；direct hidden input `12`；direct aria `3`；details/summary `2/2`；FormDialog `2`；PersonalTaskCard map call `1`；EmptyState call `2`。Phase 4.3B 必须逐序列静态比对，并保持三个 shared leaf diff `NONE`。
- Deterministic fixture coverage: active project `1`、waiting project `1`，默认 screenshot 只显示 selected active project；closing/done/archived `0`，retrospective draft `0`，date-conflict suggestion `0`。Personal Projects 390/1440 PNG 与 full TaskCard assertion 已覆盖 active path；4.3B 建议增加 heading/timeline/scope/project tab、Create Project/NewTask dialog real open/close，以及 deterministic waiting-project/proposed-run link assertions，不新增 snapshot、不提交 form。
- Risk: project scope `MEDIUM`；selection `HIGH`；ProjectTimeline `MEDIUM`；dependency suggestions `HIGH`；project forms/actions `HIGH`；retrospective `HIGH`；PersonalTaskCard `MEDIUM`；href maps `HIGH`；blocker `0`。High 表示必须机械比对，不代表继续拆分。
- Proposed 4.3B change set: `app/page.js`, new `components/personal-workspace/PersonalProjectsView.js`, visual spec runtime assertions, `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`, `docs/CODEX_RESULT.md`。不预期修改 CSS/actions/lib/database/migration/snapshots 或任何既有 Personal View/leaf。
- `npm test`: `117/117 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`；`npm run test:visual`: `42 passed / 12 skipped`。38 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`，runtime pageerror/console/ReferenceError/horizontal overflow `0`。
- CSS hashes保持 Phase 4.2B 基线：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- Behavior / visual / CSS / database / migration modification: `NONE`。Remaining blockers: Phase 4.3A scope `NONE`；4.3B requires separate approval and must preserve the documented High Risk contracts。未部署阿里云、未合并 `main`。

## Phase 4.2B — Personal Today + Shared Leaf Mechanical Extraction（2026-08-24）

- PHASE 4.2B VERDICT: `PASS`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `f279d8c6e4172a22b9ed3cc55fba3ee9872b943f`；implementation SHA: `7ee39aaa6de8dff7bb5a3d55f09497317d30e48a`。Final branch HEAD 为本记录之后的 documentation closure commit，精确 SHA 记录在最终完成输出。未部署阿里云、未合并 `main`、未开始 Phase 4.3；共享 infra branch/worktree 未切换或修改。
- `app/page.js`: `1,514` 行 → `1,164` 行，减少 `350` 行。HomePage 继续负责 backend/workspace loading、routing/searchParams、project scope、knowledge/content/runs orchestration、全部业务 derived state、calendar/timeline、search/notification assembly 与所有 `opcHref` construction。
- 新增 leaf：`PersonalTodayView.js` `180` 行、`PersonalTaskCard.js` `219` 行、`NewTaskDialog.js` `37` 行、`EmptyState.js` `3` 行。`PersonalTaskCard` 消费者为 Today compact 与 Projects full；`NewTaskDialog` 消费者为 Today Hero 与 Projects；`EmptyState` 由 NewTaskDialog、Today、Projects、Knowledge 直接复用。
- Today props contract: `hidden`, `hero`, `today`, `focus`, `projects`, `tasks`, `members`, `runs`, `planning`, `todayHrefs`, `workspaceId`, `workspaceToolsProps`。分组 shape 保持 4.2A 的 bounded contract；没有传入 `state/everything/viewModel`，也没有在 View 重算 HomePage 业务派生。
- Href strategy: `opcHref` 仍只存在于 `app/page.js`。HomePage 预计算 `projects/activeProjects/closingProjects/newTask/knowledgeReview/runs` 六个 scalar 与 `taskById/projectById/runById` 三个有限 map；PersonalTaskCard 仅接收 `projectTaskHref` / `latestRunHref` 两个显式 display href。没有复制 route helper、传 builder function 或创建 router registry，最终 visual/browser href 行为保持一致。
- Mechanical DOM contract: Hero + Today 仍为两个 sibling section，顺序为 Hero → `#today`，两处独立 `hidden` 保持；原生元素 `87`、className attrs `46`、direct Link `14`、direct aria `8`、hidden roots `2`、direct form/action `0/0` 的数量与顺序一致。TaskCard、NewTaskDialog、EmptyState 在仅归一化组件名和两处 href prop 后与基线函数体逐字等价；action/formAction、hidden input、name、aria、className、可见文案和 component occurrence 序列未变。
- Runtime assertions: Personal Today `390/1024/1440` 均验证 greeting、今日重点、compact TaskCard、DashboardPlanningBoard、项目进展、近期 Codex 执行；真实 click `＋ 新建任务` 后 dialog 与 TaskEditorForm 可见，再真实 click `关闭新建任务` 恢复关闭。Personal Projects `390/1440` 验证 full PersonalTaskCard 可见；没有提交任务或产生写操作。
- Architecture audit: `app/components/lib` 静态 import graph circular imports `0`；四个新组件均为 Server Component，无新增 `use client` boundary；leaf 反向 import `app/page.js` `0`；new dependency hub / generic abstraction / Context / barrel `NONE`。`TASK_STATUS_LABELS` 保持唯一实现并由 `PersonalTaskCard.js` 导出给 Today 与 page planning/Projects 使用；`RUN_STATUS_LABELS` 与 `projectFor` 作为 Today-only local dependency 移入 PersonalTodayView。
- CSS modification: `NONE`。五个产品 CSS SHA-256 保持：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- Frozen View verification: `PersonalReviewView.js` SHA-256 `23ec18df8b083d759c7111aa9d4dc077d44dd45e4e015b6b74a55617ba4249b2`；`PersonalContentView.js` `c60e64685ef6ed1518bd1c849512e30a9a50d80d700fd296632e7190b896611d`；`PersonalRunsView.js` `1b18984ce8fb0b4b284beeb2e9ec809fc81da148a7f54321805fa015374ff44e`，三者 diff `NONE`。
- `npm test`: final required run `117/117 PASS`。隔离 worktree 首次未接入依赖时只发现 104 个测试并因缺少 `@larksuiteoapi/node-sdk` 失败；接入同一主 checkout 的既有 node_modules 后完整门禁通过，该环境链接未提交。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390px Task Drawer →“提交工作结果”真实 pointer click 保持通过。
- `npm run test:visual`: `42 passed / 12 matrix skipped`；38 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`。Canonical/isolated Personal fixture SHA-256 均为 `927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`；仅测试运行期间使用 canonical absolute fixture path，配置已恢复且 diff `NONE`。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Behavior modification: `NONE`。Visual modification: `NONE`。CSS modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。Component architecture modification: `YES`。
- Phase 4.3 re-evaluation: Projects 是下一项合理候选，但包含 Project lifecycle、timeline、dependency、closeout 与 full TaskCard consumer，必须另做 contract audit 与独立批准；本轮未执行。Remaining blockers: Phase 4.2B 范围内 `NONE`；既有 absolute fixture path/cross-OS font raster 可移植性限制仍在。

## Phase 4.2A — Personal Today Extraction Contract Audit（2026-08-24）

- PHASE 4.2A VERDICT: `READY FOR EXTRACTION`。Branch/base SHA: `codex/opc-role-work-loop-ui` / `168b97c6ed1188560698293283afc7a75740311a`。本轮只读审计；未修改产品源码、测试、CSS、actions、lib、database、migration 或 snapshots，未执行 Phase 4.2B。
- 新增 `docs/PHASE4_TODAY_EXTRACTION_AUDIT.md`。准确边界为 `app/page.js:684–825`：35 行 `opc-hero` + 106 行 `#today.workspace-section`，应由单一 `PersonalTodayView` 同时拥有；TopNav、notice 与 Personal scope banner 保留在 shell。
- Required leaves: `PersonalTaskCard.js`（当前 TaskCard `145–328`，Today/Projects 共用）、`NewTaskDialog.js`（`334–362`，Today/Projects 共用）、`EmptyState.js`（`330–332`，7 个 call sites）。这三项是 naive JSX-only move 的 blocker，但都有无行为变化的机械迁移路径，因此总 verdict 不需要 HOLD。
- Recommended props: 采用明确的 Option B domain/display groups：`hero`, `today`, `focus`, `projects`, `tasks`, `members`, `runs`, `planning`, `todayHrefs`, `workspaceId`, `workspaceToolsProps`, `hidden`；拒绝约 25 个 flat props 与单个 giant viewModel。
- Href strategy: `opcHref` 继续只在 HomePage；预计算 6 个 Today scalar href 与 `taskById/projectById/runById` 三个有限 map。不把 route function 传入 View，不复制 helper，不建 generic registry。
- Action boundary: Today 两个 root 内 direct forms/actions 为 `0/0`。WorkspaceTools mark-read action 继续通过原 props；NewTaskDialog 直接复用 create/suggest actions；完整 TaskCard 的 9 个既有 task actions 随 leaf 原样移动。PersonalTodayView 本身不 import actions。
- DOM contract: Hero + Today 共 142 source lines、87 lowercase element openings、46 className attrs、14 direct Link occurrences、8 direct aria attrs、2 hidden roots、0 direct form/action；Hero 固定 4 metrics，Today 顺序固定为 focus/attention → planning → project progress/recent runs。
- Phase 4.2B proposed files: `app/page.js`, `PersonalTodayView.js`, `PersonalTaskCard.js`, `NewTaskDialog.js`, `EmptyState.js`, `tests/visual/visual-baseline.visual.spec.mjs`, `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`, `docs/CODEX_RESULT.md`。不预期修改 CSS/actions/lib/database/migration/snapshots 或 Personal Review/Content/Runs。
- Test protection verdict: current 390/1024/1440 Personal Today PNG + Personal computed contract 足以保护视觉；4.2B 需在现有 case 增加 greeting、今日重点、planning、项目进展、近期 Codex 和 NewTaskDialog 真实 open/close assertions，不新增 snapshot。
- `npm test`: `117/117 PASS`；`npm run build`: `PASS`；`npm run test:browser`: `15/15 PASS`；`npm run test:visual`: `42 passed / 12 skipped`。38 PNG diff `0`，6 computed contracts PASS，snapshot update `NONE`，runtime/pageerror/console/ReferenceError/horizontal overflow `0`。
- CSS hashes: globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`; foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`; Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`; Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`; IA `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- Behavior / visual / CSS / database / migration modification: `NONE`。Remaining blocker: Phase 4.2A scope `NONE`; Phase 4.2B requires separate approval and has not started。未部署阿里云、未合并 `main`。

## Phase 4.1 — Personal Content / Runs Server Component Extraction（2026-08-24）

- PHASE 4.1 VERDICT: `PASS`。Branch: `codex/opc-role-work-loop-ui`；base SHA: `ab252e7ed9c46363378eced08129a72b0b3b229b`；implementation SHA: `106ffe2998de3502f73eaea1977312f4749d34ba`。未部署阿里云、未合并 `main`、未开始 Phase 4.2；共享 infra worktree 未切换或修改。
- Exact moved views: Personal `view=content` 的完整 Content Loop section 移入 `components/personal-workspace/PersonalContentView.js`；Personal `view=runs` 的完整执行记录/验收 section 移入 `components/personal-workspace/PersonalRunsView.js`。两者均为 Server Component，client boundary `NONE`。
- `app/page.js`: `1,640` 行 → `1,514` 行，减少 `126` 行。HomePage 仍负责 routing、`getOpcDashboard` / `getWorkspaceBundle`、backend selection、searchParams、全部 data orchestration 和 derived state；只以两个 View 组件替换原 JSX body。
- `PersonalContentView.js`: `64` 行；imports 为 `Link`、`WorkspaceTools`；props 为 `content`, `hidden`, `itemTaskHrefs`, `newTaskHref`, `workspaceToolsProps`。HomePage 继续用既有 `opcHref` 预计算新建内容任务与逐 item href，没有复制或移动导航 helper。
- `PersonalRunsView.js`: `98` 行；imports 为既有 `acceptOpcRunAction`, `Link`, `PendingSubmitButton`, `WorkspaceTools`；props 为 `focusRunId`, `hidden`, `newTaskHref`, `runs`, `tasks`, `workspaceId`, `workspaceToolsProps`。Run status/lifecycle、artifact/path/error、form action、hidden fields 与接受后状态语义均未改变。
- Mechanical-equivalence audit: Content 搬迁前后 element `23`、className `15`、id `1`、aria `1` 的数量与顺序一致；Runs 将原 `EmptyState` 展开为其实际 `<p className="empty-state">` 输出后，element `32`、className `18`、id `2`、hidden input name/type `2/2`、form action `1` 的数量与顺序一致。href 全部由原 `opcHref` 在 HomePage 预计算，实际 visual diff 为 `0`。
- Architecture checks: circular imports involving new Views `0`；new dependency hub `NONE`；generic abstraction `NONE`；Context/provider/shared registry `NONE`；`PersonalReviewView.js` modification `NONE`。
- Runtime protection: 原 Personal Content / Runs 390/1440 visual cases新增 heading 与 `.content-flow` / `.run-list` 主体可见性断言；没有增加测试数量或修改 snapshot。
- CSS modification: `NONE`。五个产品 CSS SHA-256 保持：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- `npm test`: `117/117 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440 与 390px Task Drawer →“提交工作结果”真实 pointer click 保持通过。
- `npm run test:visual`: `42 passed / 12 matrix skipped`；38 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`。Canonical Personal fixture SHA-256 与 isolated copy 均为 `927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`；测试 portability 未混入 implementation commit。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Behavior modification: `NONE`。Visual modification: `NONE`。CSS modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。Component architecture modification: `YES`。
- Changed files: `app/page.js`, `components/personal-workspace/PersonalContentView.js`, `components/personal-workspace/PersonalRunsView.js`, `tests/visual/visual-baseline.visual.spec.mjs`, `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`, `docs/CODEX_RESULT.md`。
- Remaining blockers: Phase 4.1 范围内 `NONE`。Phase 4.2 Today extraction 已重新评估为下一项合理边界，但依赖面更大，必须另行批准并先做独立 contract audit；本轮未执行。跨 checkout absolute fixture path 与跨 OS/CI font raster 仍是既有测试环境限制。

## Phase 4.0 — Personal Review Structural Fix（2026-08-24）

- PHASE 4.0 VERDICT: `PASS`。Branch: `codex/opc-role-work-loop-ui`；base SHA: `6c9b5fda9171e604615af462efd15352043d0c4c`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 4.1。
- Personal Review: `RESOLVED`。合法但空白的 Personal `view=review` 现在渲染独立 Server Component `components/personal-workspace/PersonalReviewView.js`，实际内容为“工作证据”说明、今日复盘与本周复盘；今日展示 date/summary/blockers/nextActions/evidence 及无证据 empty state，本周展示 range/summary/completed/recurringBlockers/evidenceCount。
- Review semantics: 直接复用 `lib/review.mjs` 的 `buildDailyReview(state)` 与 `buildWeeklyReview(state)`；没有新增算法、Client Component、Context、API、Server Action、提交/编辑/保存、AI 建议、成长评分、知识蒸馏或 Team report history。
- `app/page.js`: `1,638` 行 → `1,640` 行，仅新增 `PersonalReviewView` import 和 `currentView === "review"` 的渲染接线；Today、Projects、Content、Knowledge、Runs、Team dispatch 与 data orchestration 均未改动。新组件为 `53` 行。
- Personal pure-function protection: 新增 fixture 专属单测，固定 reference 下验证 daily/weekly 确定输出且输入 state 不被修改。
- Visual baseline: 新增 Personal Review `3` 张 PNG，覆盖 `390×844`、`1024×768`、`1440×900`；定向生成后立即只读复跑 `3/3 PASS`、diff `0`。PNG 总数 `35` → `38`；旧 `35` 张没有 Git 修改或 snapshot update，最终全量 diff `0`。
- Baseline noise: isolated worktree 首次全量运行因未读取 canonical checkout 的本机 `.env.local`，以及 Personal Content 页面显示了不同 worktree 的 fixture 绝对路径，出现 `4` 个旧 snapshot diff。没有接受或更新这些差异；在加载同一既有本机环境并使用 SHA-256 完全一致的 canonical deterministic fixture 后只读全量复跑通过。测试配置最终未修改。
- CSS modification: `NONE`。五个产品 CSS SHA-256 依次保持：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。
- `npm test`: `117/117 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440 与 390px Task Drawer →“提交工作结果”真实 pointer click 保持通过。
- `npm run test:visual`: `42 passed / 12 matrix skipped`；38 PNG 与 6 computed-style contracts 全部匹配。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- Behavior modification: `YES — bounded structural bug fix only`，仅把 Personal `view=review` 从合法空白路由变为真实个人工作复盘页面。Visual modification: `YES — only new previously-missing Review page`。Existing surface visual modification: `NONE`。Database modification: `NONE`。Migration: `NONE`。
- Changed files: `app/page.js`, `components/personal-workspace/PersonalReviewView.js`, `tests/personal-review.test.mjs`, `tests/visual/visual-baseline.visual.spec.mjs`, `tests/visual/__snapshots__/personal-review-{mobile-390,tablet-1024,desktop-1440}.png`, `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`, `docs/CODEX_RESULT.md`。
- Remaining blockers: Phase 4.0 范围内 `NONE`；跨 OS/CI 字体 raster baseline 与绝对 fixture path 的跨 checkout 可移植性仍是既有测试环境限制，不影响 canonical 本机基线。Phase 4.1–4.5 仅记录计划，未执行。

## Frontend Stabilization Phase 3.5A — Legacy CSS Ownership & Winner Audit（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `0a82e8933c0613a03df55ddbf2558661d7d77338`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。本轮未部署阿里云、未合并`main`、未执行Phase 3.5B。
- 新增`docs/LEGACY_CSS_WINNER_AUDIT.md`。PHASE 3.5A VERDICT: `FREEZE CSS / MOVE TO PERSONAL ARCHITECTURE`。
- Current legacy inventory: `app/globals.css`保持`5,970`行 / `105,839` bytes、SHA-256 `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；980 rule、1,206 selector entry、1,002 unique selector、166 internal duplicate selector、3,057 declaration、9 media block。CSS内容没有修改。
- Winner evidence: 390/1024/1440 exact-selector/property matrix中，3,453个legacy key有3,354个仍在至少一档保留legacy winner；99个三档均被后续层遮蔽。识别21个全部声明被遮蔽的legacy selector-rule occurrence，但它们分散于Auth/Shell/Team/Management/responsive，不形成值得执行的bounded migration block。
- Duplicate reclassification保持总数256：responsive intentional 162、legacy→Light 43、legacy internal 34、likely accidental 5、Light→Company 4、Company→IA 0、unknown/other 8。没有删除、合并或重排。
- Dead/dormant census: legacy含471个unique class token；confirmed live 402、dynamically live 24、desktop compatibility 11、likely dead 8、unknown 26。`GapCard` / `LevelBadge` / `ModuleCard`及对应8个class family为高可信likely-dead，但本轮没有清理。
- `app/page.js`: `1,638`行 / `95,251` bytes；11个top-level function、4个React component；`HomePage`为`442–1638`共1,197行，继续同时承担routing/data orchestration和Today/Projects/Content/Knowledge/Runs render，仍是God Server Component。
- Personal Review: `OPC_VIEWS`与TopNav接受`view=review`，但Personal render tree没有`review` visible section。状态维持`BLOCKED / KNOWN STRUCTURAL GAP`，本轮未修复、未建空白snapshot。建议作为Phase 4.0第一项显式产品修复。
- Next knife recommendation: `Personal Review structural fix`，随后按Content/Runs → Today → Projects → Knowledge顺序机械提取Personal Server Components。Phase 3.5B CSS migration不推荐。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer真实pointer click、pageerror/console error/ReferenceError/horizontal overflow guards全部通过。
- `npm run test:visual`: `39 passed / 12 skipped`；35 PNG diff `0`，6 computed-style contracts PASS，snapshot update `NONE`。
- Changed files: `docs/LEGACY_CSS_WINNER_AUDIT.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。
- Product source modification: `NONE`。CSS modification: `NONE`。Visual modification: `NONE`。Behavior modification: `NONE`。Migration: `NONE`。
- Execution isolation: 验证完成后共享主worktree被另一任务切到`codex/infra-supabase-aliyun-migration`，但两个branch当时均指向相同SHA `0a82e89`且工作区干净。本审计后续在独立worktree提交到指定branch，未切回或修改另一任务的branch。
- Remaining blockers: Personal Review实体页面与baseline尚未建立；26个unknown CSS class token仍需runtime confirmation；`/desktop` compatibility route无visual baseline；跨OS/CI字体baseline仍未建立。这些不阻塞Phase 3.5A closure。

## Frontend Stabilization Phase 3.4 — Light Operating System CSS Stratum Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `ce115215c8327b7890949478242c1293d01eb27a`；implementation commit: `afead7ffe0b974b9ff9897b8973ed43a7590d44b`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 3.5。
- Exact migrated range: Phase 3.3 后 `app/globals.css:5971–6655` 的完整连续尾层，从 `/* V2.3 role work loop — one restrained light operating system */` 到文件末尾，共同移动第二套 `:root`、late body/typography/form、button/card、workspace shell/nav、Today/Projects/Management/Auth/Settings、1100/960/720 media 与 reduced motion 到 `app/styles/light-operating-system.css:1–685`。没有选择性移动、删除、合并、改名、重排或改值。
- Pre-migration evidence: 完整 `globals.css` 为 `6,655` 行 / `118,698` bytes、SHA-256 `f2ab85a05aa57e3b33d1ee833695b3a6cd0fb37197c5b52071cd391bbbf6063c`；Light OS block 为 `685` 行 / `12,859` bytes、SHA-256 `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`。
- Loading strategy: `app/layout.js` 按 foundation → globals → Light Operating System → Company Pilot → IA overrides 显式导入；除新增必要 import 外 layout 无其他修改。
- Mechanical equivalence: 迁移后 `light-operating-system.css` 仍为 `685` 行 / `12,859` bytes、同一 SHA-256；`globals.css` 为 `5,970` 行 / `105,839` bytes、SHA-256 `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`。五文件总计仍为 `7,242` 行 / `129,155` bytes，拼接 SHA-256 仍为 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`。聚合 rule `1,219`、selector entry `1,542`、unique selector `1,151`、duplicate exact `256`、declaration `3,626`、media `18`、`!important` `13`，全部不变。
- Emitted CSS order proof: manifest 与构建 HTML 均为 foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/cccee647d11fe2d6.css` → final `static/css/1ce2bf1fa4a03681.css`。Final chunk 内 Light OS second root offset `0`、workspace marker `699`、card `1923`、button `7395`、1100/960/720 media `7777/8155/8469`、reduced-motion `10229`，Company marker `10380`，之后是 IA markers/media；逻辑五层顺序保持不变。
- Visual/computed acceptance: 35 张 PNG 全部 diff `0`，6 份 computed-style contract 全部匹配，未更新 snapshot。1024px Team / Personal / Management shell 均为 `764px`，Management grid 为 `254px 254px 254px`；390px mobile Nav/Drawer z-index 仍为 `60/70`，desktop 为 `30/40`。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer →“提交工作结果”真实 pointer click、pageerror `0`、console error `0`、ReferenceError `0`、新增 horizontal overflow `0`。
- `npm run test:visual`: `39 passed / 12 matrix skip`；35 PNG existing baseline diff `0`；6 computed-style contract PASS；snapshot update `NONE`。
- Changed files: `app/globals.css`, `app/styles/light-operating-system.css`, `app/layout.js`, `docs/CSS_OWNERSHIP_MAP.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。Dependency / Server Action / database / Migration / Supabase / production config change: `NONE`。
- CSS modification: `NONE`（仅机械搬迁）。Visual modification: `NONE`。Behavior modification: `NONE`。Migration status: `NONE`。
- Remaining blockers: Personal Review 仍为 `BLOCKED / KNOWN STRUCTURAL GAP`；Phase 3.5 保持 `HOLD / NOT_STARTED`，需先做只读 legacy ownership/winner audit；跨 OS/CI 字体栅格 baseline 尚未建立。以上不影响 Phase 3.4 closure。

## Frontend Stabilization Phase 3.3.5 — Pre-3.4 Visual Coverage Expansion（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `319b67ae7a60f417490aab804f8db2c95a657546`；implementation commit: `9e641ed9dad5ce6418d6635898d594947292915e`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 3.4。
- Scope: 仅扩展 Playwright visual test/config、deterministic fixture 与新 snapshot。`app/globals.css`、`foundation.css`、`company-pilot.css`、`work-os-ia-overrides.css` 的 SHA-256 分别保持 `f2ab85a05aa57e3b33d1ee833695b3a6cd0fb37197c5b52071cd391bbbf6063c`、`869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`、`2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`、`e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`；产品 JSX/JS、DOM/className、业务逻辑、Server Action、数据库与生产配置均未修改。
- New PNG baseline: `14`。Personal Today 覆盖 `390×844`、`1024×768`、`1440×900`；Personal Projects / Content / Knowledge / Runs 各覆盖 `390×844`、`1440×900`，共 `11` 张 Personal PNG。Management Dashboard 覆盖三档 viewport，共 `3` 张。总 PNG baseline 从 `21` 增至 `35`。
- Personal fixture: 新增独立 local JSON app server，数据、知识与内容均来自 `tests/visual/fixtures/personal/`，不读取真实生产账号、真实 Supabase、生产 Cookie、真实个人 JSON 或真实知识库。fixture state SHA-256 在只读复跑前后均为 `927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`，无状态写回。
- Management fixture: 继续使用现有 deterministic Supabase owner fixture，只提供当前 Management 可见性；没有修改产品权限逻辑。截图覆盖 management shell、hero、report command、growth、AI、metric、risk、project/result、member 与 review areas。
- Computed-style expansion: 新增 `3` 份独立 JSON（390/1024/1440），没有更新原 `3` 份 contract。Personal guards: shell、hero、card、primary button、input；Management guards: shell、metric grid、panel、report command。只记录 Phase 3.4 风险属性：display、width/max-width、padding、grid-template-columns、border-radius、background、font-size、overflow。
- Personal Review visual baseline: `BLOCKED / KNOWN STRUCTURAL GAP`。当前个人 `view=review` 存在于 whitelist 与导航，但 `app/page.js` 没有对应可见实体 section；本轮没有建立空白 snapshot，也没有修复或修改产品页面。
- Baseline noise: 首次 Personal Knowledge 390 生成因 test config 使用 URL pathname，带空格的仓库路径被保留为 `%20`，导致 fixture knowledge root ENOENT 与 `218px` 人工溢出。仅在测试配置改用 Node `fileURLToPath()` 后恢复真实 fixture，所有新页面 overflow `0`；没有 CSS/产品补丁。
- Snapshot proof: 变更前原 visual 全量为 `22 passed / 8 skipped`，旧 `21` 张 PNG diff `0`。新增 baseline 定向生成修正后为 `17 passed / 4 skipped`；随后立即无 update 参数只读复跑仍为 `17 passed / 4 skipped`、new diff `0`。最终完整 visual 为 `39 passed / 12 skipped`，35 张 PNG 与 6 份 computed contract 全部匹配；旧 snapshot 无 Git 修改。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer →“提交工作结果”真实 pointer click 保持通过。
- `npm run test:visual`: `39 passed / 12 matrix skip`；existing baseline diff `0`；new baseline second-run diff `0`。
- Runtime guards: pageerror `0`；console error `0`；ReferenceError `0`；新增 horizontal overflow `0`。这些 guards 现在同时应用于完整 visual matrix。
- Changed files: `playwright.visual.config.mjs`, `tests/visual/visual-baseline.visual.spec.mjs`, `tests/visual/fixtures/personal/`（3 files）, `tests/visual/__snapshots__/`（14 PNG + 3 JSON）, `docs/PHASE3_CSS_PLAN.md`, `docs/CSS_OWNERSHIP_MAP.md`, `docs/CODEX_RESULT.md`。Migration/dependency change: `NONE`。
- CSS modification: `NONE`。Visual modification: `NONE`。Behavior modification: `NONE`。
- Remaining blockers: Personal Review 仍为已知结构缺口；Phase 3.4 未开始且需要独立批准；跨 OS/CI 字体栅格 baseline 仍未建立。以上不影响 Phase 3.3.5 visual safety-net closure。

## Frontend Stabilization Phase 3.3 — Company Pilot CSS Stratum Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `3b3629b09039069f12c1b24efbe1f9f8317c8f25`；implementation commit: `4da45ba2f72fcaec396003753aaddf97472b9308`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 3.4。
- Exact migrated range: Phase 3.2 后 `app/globals.css:6656–6896` 的完整连续 EOF block，从 `/* Company pilot: reports, project delivery and tool library. */` 到文件末尾，共同移动 Auth、reports、delivery、tool library、900px media 与 620px media 到 `app/styles/company-pilot.css:1–241`。紧邻起点前的两段 reduced-motion（原 `6637`、`6647`）继续保留在 globals；没有选择性移动、删除、合并、改名或重排。
- Pre-migration evidence: 完整 `globals.css` 为 `6,896` 行 / `122,509` bytes、SHA-256 `701575672fa8ed5623dee03bcda5f907fed7322fe9607573716d7a13a74c4cfc`；Company Pilot block 为 `241` 行 / `3,811` bytes、SHA-256 `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`。
- Loading strategy: `app/layout.js` 按 `./styles/foundation.css` → `./globals.css` → `./styles/company-pilot.css` → `./styles/work-os-ia-overrides.css` 显式导入；除新增必要 import 外 layout 无其他修改。
- Mechanical equivalence: 迁移后 `company-pilot.css` 仍为 `241` 行、`3,811` bytes、同一 SHA-256。`foundation + globals + Company Pilot + IA` 的 SHA-256 为 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`，与 Phase 3.0 聚合 CSS 逐字节一致；selector/rule/declaration/media/value/order 无变化。Foundation 与 IA 文件内容哈希未变。
- Emitted CSS order proof: production manifest 与 `.next/server/pages/404.html` 均为 foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/38b4d64251d8570a.css` → final `static/css/f9e8413145f8be8c.css`。Next 将 Company 与 IA 合并在 final chunk；其中 Company marker offset `0`、report `410`、delivery `1685`，IA `.today-command-surface` offset `3131`。Foundation first root offset `0`；globals 第二套 root `89260`、reduced-motion `99535`。因此实际逻辑顺序仍为 first root → second root/reduced-motion → Company Pilot → IA，IA 继续最后。
- CSS metrics: `globals.css` 从 `6,896` 行 / `122,509` bytes 降为 `6,655` 行 / `118,698` bytes；`company-pilot.css` 为 `241` 行 / `3,811` bytes；`foundation.css` 保持 `43` 行 / `943` bytes；`work-os-ia-overrides.css` 保持 `303` 行 / `5,703` bytes；总计仍为 `7,242` 行 / `129,155` bytes。聚合 rule node `1,219`、selector entry `1,542`、unique selector `1,151`、duplicate exact selector `256`、declaration `3,626`、media block `18`、`!important` `13`，全部不变。
- Visual acceptance: 原有 `21` 张 PNG 全部匹配，screenshot diff `0`，未执行 update-snapshots；`3` 份 computed-style contract 全部 PASS。Login、Projects/Delivery、Review/Reports、Tools、Workflow Settings、Integrations、Members、Today/Drawer 全量 baseline 无 diff。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`，并完成 emitted CSS 逻辑四层顺序验证。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer →“提交工作结果”真实 pointer click、pageerror `0`、console error `0`、ReferenceError `0`、新增 horizontal overflow `0`。
- `npm run test:visual`: `22 passed / 8 matrix skip`；baseline diff `0`，computed-style 全部匹配。
- Changed files: `app/styles/company-pilot.css`, `app/globals.css`, `app/layout.js`, `docs/CSS_OWNERSHIP_MAP.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。Foundation、IA content、snapshot、dependency、Server Action、数据库、Migration、Supabase change: `NONE`。
- 行为修改：`NONE`。视觉修改：`NONE`。
- Remaining blockers: Phase 3.4 未开始且需要独立批准；个人 Workspace/legacy screenshot coverage、Unknown/shared CSS runtime confirmation 与跨 OS/CI baseline 仍是既有后续项，不影响 Phase 3.3 closure。

## Frontend Stabilization Phase 3.2 — Terminal IA Override Stratum Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `73e6a5682657b458279bb8f3ea85cb4c23da67e8`；implementation commit: `a3b2332efaf3c4aacaa950a9ea3b5b1b5ac3bede`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 3.3。
- Exact migrated range: Phase 3.1 后 `app/globals.css:6897–7199` 的完整连续 EOF block，从 Work OS IA 注释到文件末尾，共同移动 Today command/daily plan、Review history/growth、Workflow settings/status/policy/bindings、AI provider、1100/720 media 与 mobile nav final columns 到 `app/styles/work-os-ia-overrides.css:1–303`。没有选择性移动、删除、合并、改名或重排。
- Loading strategy: `app/layout.js` 按 `./styles/foundation.css` → `./globals.css` → `./styles/work-os-ia-overrides.css` 显式导入；IA overrides 继续是整个应用 cascade 的最后 stratum。除新增必要 import 外 layout 无其他修改。
- Mechanical equivalence: 迁移前尾层与迁移后 IA 文件均为 `303` 行、`5,703` bytes、SHA-256 `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。`foundation + globals + IA` 的 SHA-256 为 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`，与 Phase 3.0 聚合 CSS 逐字节一致；selector/rule/declaration/media/value/order 无变化。
- Emitted CSS order proof: production build manifest 与实际 HTML stylesheet links 均为 foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/40575fa137dbc95c.css` → IA `static/css/bd901cbb018e9329.css`。Globals 中 second root offset `89260`、Company pilot `.report-action-card` `94196`；IA 从 `.today-command-surface` offset `0` 开始，workflow marker `2091`、720px mobile nav final winner `4114`，因此第二套 root/Company pilot 仍在 IA 前，IA 确为最后 winner layer。
- CSS metrics: `globals.css` 从 `7,199` 行 / `128,212` bytes 降为 `6,896` 行 / `122,509` bytes；`work-os-ia-overrides.css` 为 `303` 行 / `5,703` bytes；`foundation.css` 保持 `43` 行 / `943` bytes；总计仍为 `7,242` 行 / `129,155` bytes。聚合 rule node `1,219`、selector entry `1,542`、unique selector `1,151`、duplicate exact selector `256`、declaration `3,626`、media block `18`、`!important` `13`，全部不变。
- Visual acceptance: 原有 `21` 张 PNG 全部匹配，screenshot diff `0`，未执行 update-snapshots；`3` 份 computed-style contract 全部 PASS。390px Bottom Nav、workspace nav columns、Today、Drawer layering、Result Dialog、Workflow Settings 均无 diff。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`，并完成 emitted CSS 三层顺序验证。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer →“提交工作结果”真实 pointer click、pageerror `0`、console error `0`、ReferenceError `0`、新增 horizontal overflow `0`。
- `npm run test:visual`: `22 passed / 8 matrix skip`；baseline diff `0`，computed-style 全部匹配。
- Changed files: `app/styles/work-os-ia-overrides.css`, `app/globals.css`, `app/layout.js`, `docs/CSS_OWNERSHIP_MAP.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。Foundation content、snapshot、dependency、Server Action、数据库、Migration、Supabase change: `NONE`。
- 行为修改：`NONE`。视觉修改：`NONE`。
- Remaining blockers: Phase 3.3 未开始且需要独立批准；个人 Workspace/legacy screenshot coverage、Unknown/shared CSS runtime confirmation 与跨 OS/CI baseline 仍是既有后续项，不影响 Phase 3.2 closure。

## Frontend Stabilization Phase 3.1 — Foundation CSS Mechanical Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；base SHA: `fcaf97b97ebba30b5e00ea45e89e8704f5d86559`；implementation commit: `166266bddc325c1959f490f093d51096499510d7`；production stable baseline remains `d35b568fb96606ada6fcf296ce63f2777796cfec`。未部署阿里云、未合并 `main`、未开始 Phase 3.2。
- Exact migrated range: 原 `app/globals.css:1–43`，即第一套 `:root`、`* { box-sizing }`、html margin/padding、body margin/padding/font/background/color/font smoothing，逐字移动到 `app/styles/foundation.css:1–43`。第二套 root、late body/typography/form、Button/Card、Workspace shell/nav、Today、Projects、Task Drawer 和 media 均未触碰。
- Loading strategy: `app/layout.js` 按 `./styles/foundation.css` → `./globals.css` 明确导入。选择 Root Layout 双 import，避免引入 `@layer`、PostCSS 改造或新的 CSS entry framework，并允许直接核对 Next production manifest/HTML 的实际 chunk 顺序。
- Mechanical equivalence: 迁移前 `globals.css:1–43` 与迁移后 `foundation.css` 都是 `43` 行、`943` bytes、SHA-256 `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`。`foundation.css + globals.css` 的 SHA-256 为 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`，与迁移前完整 globals 逐字节一致；selector/declaration/property/value/order 无变化。
- Emitted CSS order proof: production build 输出 foundation `static/css/ac1509c488f80e5d.css` 后接 globals `static/css/bbb13c3cceedaef0.css`；该顺序同时出现在 `app-build-manifest.json` 与实际生成 HTML stylesheet links。Foundation marker offset 为 first root `0` → box-sizing `511` → html base `540` → body base `564`；globals 从 `.compliance-footer` offset `0` 开始，第二套 root 在 `89260`，因此仍晚于第一套 root 与原 globals 前置规则。
- CSS metrics: `globals.css` 从 `7,242` 行 / `129,155` bytes 降为 `7,199` 行 / `128,212` bytes；`foundation.css` 为 `43` 行 / `943` bytes；总计仍为 `7,242` 行 / `129,155` bytes。聚合 rule node `1,219`、selector entry `1,542`、unique selector `1,151`、duplicate exact selector `256`、declaration `3,626`、media block `18`、`!important` `13`，全部不变。
- Visual acceptance: 原有 `21` 张 PNG 全部匹配，screenshot diff `0`；`3` 份 computed-style contract 全部 PASS，未执行 update-snapshots。390px Bottom Nav `z-index:60`、Task Drawer `70`；desktop Nav `30`、Drawer `40` 保持不变。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`，并完成 emitted CSS order 验证。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、Task Drawer →“提交工作结果”真实 pointer click、pageerror `0`、console error `0`、ReferenceError `0`、新增 horizontal overflow `0`。
- `npm run test:visual`: `22 passed / 8 matrix skip`；baseline diff `0`，computed-style 全部匹配。
- Changed files: `app/styles/foundation.css`, `app/globals.css`, `app/layout.js`, `docs/CSS_OWNERSHIP_MAP.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。Migration/dependency/data change: `NONE`。
- 行为修改：`NONE`。视觉修改：`NONE`。
- Remaining blockers: Phase 3.2 未开始且需要独立批准；个人 Workspace/legacy screenshot coverage、Unknown/shared CSS runtime confirmation 与跨 OS/CI baseline 仍是既有后续项，不影响 Phase 3.1 closure。

## Frontend Stabilization Phase 3.0 — Visual Baseline & CSS Ownership Map（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`；production UI baseline: `d35b568fb96606ada6fcf296ce63f2777796cfec`。本轮只建立视觉/样式 contract、ownership map 与 migration plan；未修改 `app/globals.css`、产品 JSX、DOM、className、视觉、业务逻辑、action、lib、数据库或 Migration，未部署阿里云、未合并 `main`、未执行实际 CSS migration。
- 新增独立 `npm run test:visual`，沿用 production `next start` 与现有只读 deterministic Supabase fixture，不读取生产 Cookie 或真实数据，也不改变 `npm run test:browser` 的职责。Screenshot failure 保留在既有 `output/playwright/visual-results/`，trace 与 actual/diff artifact 仍由 Playwright 生成。
- Visual baseline: `21` 个 PNG。Login `390/1440`；Today `390/1024/1440`；Task Drawer、Result Dialog、Projects、Review、Tools、Members、Workflow Settings、Integrations 均为 `390/1440`。截图前只在测试页面关闭动画/caret并归一化可见日期/date input，未修改产品 CSS/DOM source。
- Computed-style baseline: `3` 份（390/1024/1440），保护 Workspace Shell、TopNav/Bottom Nav、nav-links、Card、Primary/Ghost Button、Today Task Row、Task Drawer/Panel、Dialog、Project container 的关键 display/position/z-index/width/padding/radius/background/overflow 属性。当前关键层级：mobile Bottom Nav `60`、Drawer `70`；desktop Nav `30`、Drawer `40`。
- Baseline noise: 首次 `--update-snapshots` 成功后立即以只读模式全量复跑，`22 passed / 8 matrix skip`，snapshot diff `0`；未发现 random ID、生产数据、网络图片、日期或动画即时噪声。跨 OS 字体栅格差异尚无 CI 证据，未来不能靠扩大 pixel threshold 掩盖。
- 新增 `docs/CSS_OWNERSHIP_MAP.md`，共 `14` 个 ownership group（A–N）：Foundation、Primitives、Shell/Nav、Today、Projects、Review、Tools、Knowledge/Runs、Settings/Members/Integrations、Management、Auth、Personal/legacy、Responsive、Unknown/shared。
- Duplicate exact selector map: `256` 个按主要原因分类为 intentional responsive `162`、theme/token `1`、historical append `53`、likely accidental `5`、unknown `35`。没有合并或删除任何 selector。
- 高风险 source-order groups：两套 `:root`；workspace-shell/nav/nav-links 多段链；Card/Button/form-control 合成链；mobile Drawer `70` 对 Bottom Nav `60`；Today/Project late sizing；6940–7242 EOF IA winner；18 个不可自动按 breakpoint 重排的 media blocks。
- `app/globals.css` 保持 `7,242` 行 / `129,155` bytes，SHA-256 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`，仓库 diff 为 `0`。
- 新增 `docs/PHASE3_CSS_PLAN.md`。Phase 3.1 推荐范围仅为连续 prefix `globals.css:1–43`（第一套 root、box-sizing、html/body base）的机械 extraction；第二套 root、late typography/form、primitive、Today、Projects、workspace-nav、Task Drawer 和 media 均不动，且必须验证 production build emitted order。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440、真实 Drawer/Result pointer click、runtime/console/ReferenceError/overflow guards 保持通过。
- `npm run test:visual`: `22 passed / 8 matrix skip`；`21` 个 screenshot baseline + `3` 个 computed-style contract 全部匹配。
- Files changed: `package.json`, `playwright.visual.config.mjs`, `tests/visual/visual-baseline.visual.spec.mjs`, `tests/visual/__snapshots__/`（24 个 baseline artifact）, `docs/CSS_OWNERSHIP_MAP.md`, `docs/PHASE3_CSS_PLAN.md`, `docs/CODEX_RESULT.md`。Dependency / lockfile change: `NONE`；Migration status: `NONE`；behavior/visual change: `NONE`。
- Remaining blockers: 个人 Workspace/legacy route 尚无对应 screenshot matrix；Unknown/shared CSS 与 dead candidate 仍需 runtime confirmation；跨 OS/CI baseline 尚未建立。以上不阻塞 Phase 3.0 closure，但在迁移 legacy 或启用 CI 前必须补齐，不能更新 snapshot 掩盖未知 diff。

## Phase 2 Aliyun RC Deployment（2026-08-24）

- Final status: `CONDITIONAL PASS`。`Phase 2 Architecture Closure RC` 已部署到阿里云并稳定运行；未发生 rollback。条件项来自无法安全执行或无法稳定自动化的生产验收，不是已发现的 RC 运行故障。
- Branch: `codex/opc-role-work-loop-ui`；deployed release SHA / audit SHA: `d35b568fb96606ada6fcf296ce63f2777796cfec`；code baseline: `01f7bd2f5901739e75fc5751c4664d51311535ba`；previous production SHA: `7be3eaa`；production cutover: `2026-08-24T03:31:35Z`。
- Preflight: GitHub 远端存在目标 SHA；目标与旧生产版本间没有 Migration 变更。旧 release 的 `177` 个 tracked file 与对应 Git blob 一致，missing/modified/untracked 均为 `0`，未发现需要保留的服务器手工源码修改。
- Exact release: 通过 `git archive d35b568...` 生成并校验 SHA-256 为 `1f207183b7981f08d5617d64589ee773b5b1b3bd7ea4d69fe6bc6a7e6c2af5f3` 的归档；安装后 `/opt/opc-releases/d35b568` 的 `192` 个 tracked file 再次与目标 Git blob 核对，missing/modified 均为 `0`。未部署本地未提交文件。
- Install / verification: 生产机 Node `v22.23.2`、npm `10.9.8` 保持不变；`npm ci --omit=dev --no-audit --no-fund` 成功；生产机 `npm test` 为 `116/116 PASS`；production build `PASS`。无依赖版本升级、环境变量修改、Nginx/TLS/域名修改、数据库或 Migration 变更。
- Runtime: `opc.service`、`opc-feishu-worker.service`、Nginx 均为 `active`；app 与 worker 的 `WorkingDirectory` 均为 `/opt/opc-releases/d35b568`；本机和公网 `/api/health` 均 `PASS`；HTTP→HTTPS 为 `301`，HTTPS Login 为 `200`，TLS 证书有效。现有 health endpoint 不返回 commit，本轮以 exact archive、Git blob 复核及 systemd release path 作为 release identity，没有为版本信息修改产品代码。
- Logs: cutover 后 application warning/error `0`、worker warning/error `0`、ReferenceError `0`、fatal/unhandled `0`、Nginx error `0`；检查窗口内 HTTP 5xx `0`。Feishu Worker 已恢复长连接并出现 `ws client ready`。
- Public browser smoke: 真实生产 Login 在 `390×844`、`1024×768`、`1440×900` 均可见，页面主体存在，horizontal overflow `0`，console error `0`，ReferenceError `0`。
- Authenticated smoke: 用户已在系统 Chrome 打开真实生产 Team Today 页面，页面标题为“珠峰 AI Work OS”；但登录态页面的 DOM snapshot / evaluate 连续超时并重置自动化桥。为避免伪造证据，Team Today / Top 3 / Task Drawer / Result Dialog / Projects / Review / Tools / Member / Settings / Integrations / Workflow Settings 及 Owner/Member surface 本轮标记为 `AUTOMATED: BLOCKED`，没有声称通过。目标提交的确定性 Playwright 基线仍为 `15/15 PASS`，但它不替代生产登录态验收。
- Production viewport acceptance: Public Login 三档 `PASS`；authenticated `390×844`、`1024×768`、`1440×900` 为 `AUTOMATED: BLOCKED`。因此生产 `390px` “提交工作结果”真实 pointer/touch click、Drawer 层级与固定导航遮挡复验为 `NOT VERIFIED`，未使用 keyboard Enter 代替。
- Role / data acceptance: production active business Boss 数为 `0`，所以 `REAL BOSS ACCEPTANCE: BLOCKED — no active production Boss`；Owner/Member 登录态 surface 因同一 Chrome 自动化故障未完成。没有已批准的专用生产测试账号/Workspace，故 `REAL WRITE ROUND TRIP: NOT EXECUTED`，没有使用 service-role 制造或清理虚假业务数据，也没有修改任何生产角色。
- Feishu acceptance: Worker runtime `PASS`；没有专用安全测试机器人/测试群，因此 `FEISHU ROUND TRIP: NOT EXECUTED`，未向真实员工群发送测试消息。
- Rollback: 旧 release `/opt/opc-releases/7be3eaa` 保留；部署前 unit 与状态记录位于 `/etc/opc/backups/20260824-112750-phase2-rc-d35b568`。如后续需回退：恢复该目录中的 `opc.service` 与 `opc-feishu-worker.service` 到 `/etc/systemd/system/`，执行 `systemctl daemon-reload`，重启 app、轮询 health 后再重启 worker。自动 rollback trap 在本次切换中未触发。
- Deployment cleanup: 临时 SSH key `codex-opc-phase2-rc-20260824` 已从服务器 `authorized_keys` 精确移除，fresh BatchMode SSH 返回 `Permission denied`；服务器上传归档和候选 unit 临时文件、local private/public key 与本地发布归档均已删除。旧 release 与 rollback backup 未删除。
- Product/source changes: `NONE`。未修改产品源码、CSS、业务逻辑、数据模型、Supabase、生产环境配置；未开始 Phase 3，未合并 `main`。本次唯一仓库修改为追加此部署记录。
- Remaining blockers: 真实登录态全页面 smoke、authenticated 三档 viewport 与 `390px` pointer click、Owner/Member surface、真实 Supabase write round trip、Feishu round trip、真实 Boss role acceptance。当前未发现需要 rollback 的 P0 生产故障。

## Frontend Stabilization — Phase 2 Closure Audit（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`; audit base commit: `01f7bd2f5901739e75fc5751c4664d51311535ba`。本轮只做架构复审；未修改产品源码、CSS、测试、业务逻辑、数据库或 Migration，未部署阿里云、未合并 `main`、未开始 Phase 3。
- 新增 `docs/CODE_HEALTH_AUDIT_PHASE2.md`。沿用 Phase 0 的七项评分口径，Health Score 从 `48/100` 复算为 `62/100`；提升来自 TeamWorkspace 边界和真实浏览器安全网，CSS、个人 page、actions、双轨语义和 backend 大模块没有被虚报为解决。
- `components/TeamWorkspace.js` 当前 `196` 行（Phase 0 `2451`、Phase 2.1 前记录 `2456`），只保留 shell/dispatch/orchestration；God File 正式标记为 `RESOLVED`。TodayView `587` 行，ProjectsView `1226` 行；两者是有边界的业务域文件，当前不构成 Phase 3 前置拆分项，Projects 建议仅在 feature touch 时优先拆 DeliveryModule。
- Shared audit：`shared.js` 无 import；MemberCheckboxPicker 为零依赖 leaf；CommentThread 只依赖 FormDialog、comment action 和 memberName；`app/components/lib` 静态 import graph circular dependency `0`。View 直接 import 所需 shared dependency，TeamWorkspace 不再是业务 dependency hub。
- Confirmed unused：ScopeBanner 的 `canManageWorkflows`、ProjectsView 的 `DashboardPlanningBoard` / `buildMonthCalendar` imports、GapCard、LevelBadge、ModuleCard。本轮只报告，没有删除。CSS 有 `64` 个无 exact JS literal 的候选，其中 `20` 个为高可信候选，但动态 class 仍需 runtime confirmation。
- `globals.css` 当前 `7242` 行、`1219` 个 rule node、`1542` selector entry、`1151` unique selector、`256` duplicate exact selector、`13` 个 `!important`、`18` 个 media block、`203` 种 literal color、`34` 种正值 spacing、`21` 种 radius。CSS 仍是当前最大 High Debt。
- Regression audit：真实覆盖 Login、Team Today、Task Drawer、Result Dialog、Projects、Review、Tools、Member/Settings、Owner/Member role surface、390/1024/1440、pageerror/console error/ReferenceError/horizontal overflow。CSS 只有间接 responsive/overflow 保护，仍无 screenshot/computed-style baseline。
- Phase 2 closure: `GO`；Release Candidate: `GO with known acceptance gaps`。建议在 Phase 3 CSS 治理前部署一次独立 Aliyun Phase 2 RC 基线并记录 rollback；本轮没有执行部署。Phase 3 第一笔建议先补视觉 baseline/所有权清单，再保序机械搬 token/reset/base，不同时改值、class 或引入 layer。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，三档真实 pointer click、pageerror `0`、console error `0`、ReferenceError `0`、新增横向 overflow `0`。
- Files changed: `docs/CODE_HEALTH_AUDIT_PHASE2.md`, `docs/CODEX_RESULT.md`。Migration status: `NONE`。
- Remaining blockers: 本次只读 Audit 无阻塞；RC 尚未完成真实生产账号、真实 Supabase write round trip、真实 Boss、Feishu round trip 和当前 commit 的 production smoke。

## Frontend Stabilization Phase 2.5 — Team Workspace Architecture Cleanup（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`; base commit: `7e24ea80f202e87bfb22d902e2cd1bf74cbd6bd8`。本轮未部署阿里云、未修改数据库或 Migration、未合并 `main`、未开始 Phase 3。
- `components/TeamWorkspace.js` 从 `405` 行降到 `196` 行，减少 `209` 行；现在保留 shell、TopNav、notice、WorkspaceTools、ScopeBanner、currentView dispatch、search/notification orchestration 和 TeamWorkspaceUnavailable。
- Dead code 引用核查：`buildTimeline` 在 TeamWorkspace 中只有定义、没有调用或 import；`dateFromKey` 只被该未调用函数使用 `1` 次；`dateKey` 只被该未调用函数使用 `4` 次。`components/team-workspace/` 没有引用；`app/page.js` 与 `lib/monthCalendar.mjs` 的同名函数是独立本地实现，不从 TeamWorkspace import。本轮仅删除 TeamWorkspace 内这三个封闭的无运行入口函数。
- 新增稳定 shared boundary：`shared.js`（`18` 行）、`MemberCheckboxPicker.js`（`26` 行）、`CommentThread.js`（`50` 行）。没有 Context、barrel、registry、万能 helper、依赖注入层或新 dependency。
- `href` 消费者：TeamWorkspace、TodayView、ToolsView；`memberName`：TeamWorkspace、ProjectsView、ReviewView、CommentThread；`ROLE_LABELS`：TeamWorkspace、ProjectsView；`TASK_STATUS_LABELS`：TodayView、ProjectsView；MemberCheckboxPicker 与 CommentThread：TodayView、ProjectsView。
- 移除 TeamWorkspace shell 向 Today 的 `href` / `MemberCheckboxPicker` / `CommentThread` / `taskStatusLabels`，向 Projects 的 `memberName` / `roleLabels` / `MemberCheckboxPicker` / `CommentThread` / `taskStatusLabels`，向 Review 的 `memberName`，向 Tools 的 `href`；各 View 改为直接 import，内部仅删除对应透传 props。
- 行为修改：`NONE`。CommentThread 与 MemberCheckboxPicker 函数体逐字搬迁一致；Today / Projects / Review / Tools 的 className、href、form field name、action/formAction、hidden input、aria 和 id 序列与基线一致。CSS、DOM、文案、URL/query、权限、actions、lib、数据模型和 Server Action contract 均未修改；源码 contract 测试与浏览器测试无需修改或弱化。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，Today Task Drawer 真实 pointer click、Projects、Review/Tools、TopNav 和 Owner/Member role surface 保持通过。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `components/TeamWorkspace.js`, `components/team-workspace/shared.js`, `components/team-workspace/MemberCheckboxPicker.js`, `components/team-workspace/CommentThread.js`, `components/team-workspace/TodayView.js`, `components/team-workspace/ProjectsView.js`, `components/team-workspace/ReviewView.js`, `components/team-workspace/ToolsView.js`, `docs/CODEX_RESULT.md`。
- Migration status: `NONE`。Remaining blockers: 本 Phase 2.5 范围内无阻塞；真实生产角色与 Feishu round trip 仍属于既有 P1 验收项，本轮未部署或复验生产环境。

## Frontend Stabilization Phase 2.4 — Secondary Views Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`; base commit: `87836caaff33a92919ef3737ecb199c7731fba75`。本轮未部署、未修改数据库或 Migration、未合并 `main`、未开始 dead-code cleanup 或 Phase 3。
- `components/TeamWorkspace.js` 从 `482` 行降到 `405` 行，减少 `77` 行；新增 `ContentView.js`（`20` 行）、`KnowledgeView.js`（`30` 行）、`RunsView.js`（`37` 行）。
- `SecondaryView` 已完全移除。content、knowledge、runs 分别由 `<ContentView />`、`<KnowledgeView />`、`<RunsView />` 独立渲染；未知 view 仍落到最终 RunsView，保持原默认 runs 语义。
- Content 的个人工作台链接、Knowledge 的 team/private visibility 与 item 顺序、Runs 的 status/task-title lookup/summary/empty-state/id wiring 均为机械搬迁。
- 静态迁移核对：Content 为 `5` 个 className、`3` 组可见文本、`1` 个 href、`0` 个 id/aria；Knowledge 为 `7` 个 className、`5` 组可见文本、`0` 个 href/id/aria；Runs 为 `8` 个 className、`5` 组可见文本、`0` 个 href、`1` 个 id、`0` 个 aria。数量与顺序全部一致。
- 共享 `href`、`memberName`、labels、`CommentThread`、`MemberCheckboxPicker` 及旧 `dateFromKey` / `dateKey` / `buildTimeline` 继续保留在 `TeamWorkspace.js`；没有新增 shared abstraction，也没有清理 dead code。
- 行为修改：`NONE`。原有源码 contract 测试无需改路径或弱化；浏览器测试未修改。TodayView、ProjectsView、ReviewView、ToolsView、CSS、actions、lib 和数据库均未修改。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，TopNav 所有主要 View 与 Owner/Member role surface 保持通过。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `components/TeamWorkspace.js`, `components/team-workspace/ContentView.js`, `components/team-workspace/KnowledgeView.js`, `components/team-workspace/RunsView.js`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 本 Phase 2.4 范围内无阻塞；真实生产角色与 Feishu round trip 仍属于既有 P1 验收项。

## Frontend Stabilization Phase 2.3 — Review / Tools Extraction（2026-08-24）

- Branch: `codex/opc-role-work-loop-ui`; base commit: `318e87467bfce59612ceffa8fc13a5a477ab4bd0`。本轮未部署、未修改数据库或 Migration、未合并 `main`、未开始 Phase 2.4。
- `components/TeamWorkspace.js` 从 `712` 行降到 `482` 行，减少 `230` 行；新增 `components/team-workspace/ReviewView.js`（`136` 行）和 `components/team-workspace/ToolsView.js`（`100` 行）。
- Review 从 `SecondaryView` 的 `view === "review"` 分支机械移动为独立 `ReviewView`，包含 `buildDailyReview`、`buildWeeklyReview`、`growthRuns`、正式提交记录和成长建议；`currentView === "review"` 现在直接渲染 `<ReviewView />`。
- `ToolsView` 整体机械移动，`configured`、`canManageWorkflows`、`canViewManagement`、设置/管理/销售助手入口及所有 href 保持原样；`currentView === "tools"` 直接渲染 `<ToolsView />`。
- 共享依赖 `memberName` 与 `href` 仍留在 `TeamWorkspace.js`，分别通过最小 props 注入 ReviewView 与 ToolsView；没有新增 shared abstraction。`SecondaryView` 继续只保留 content、knowledge、runs。
- 行为修改：`NONE`。Review 静态核对为 `26` 个 className、`0` 个 href、`0` 个 aria、`33` 组可见文本数量及顺序一致；Tools 为 `16` 个 className、`7` 个 href、`0` 个 aria、`21` 组可见文本数量及顺序一致，环境条件与两个权限条件逐项一致。
- 一个源码 contract 测试仅将 Tools 断言读取路径更新到 `components/team-workspace/ToolsView.js`，原断言未删除或弱化；浏览器测试未修改。
- `components/team-workspace/TodayView.js`、`ProjectsView.js`、CSS、actions、lib、数据库和旧 `dateFromKey` / `dateKey` / `buildTimeline` 均未修改。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，TopNav Review/Tools 导航和 Owner/Member role surface 均通过。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `components/TeamWorkspace.js`, `components/team-workspace/ReviewView.js`, `components/team-workspace/ToolsView.js`, `tests/workspace-layering.test.mjs`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 本 Phase 2.3 范围内无阻塞；真实生产角色与 Feishu round trip 仍属于既有 P1 验收项。

## Frontend Stabilization Phase 2.2 — TeamWorkspace Projects Extraction（2026-08-23）

- Branch: `codex/opc-role-work-loop-ui`; base commit: `40c00c2237a639c37e6379a13984d8917e6b14fc`。本轮未部署、未修改数据库或 Migration、未合并 `main`、未开始 Phase 2.3。
- `components/TeamWorkspace.js` 从 `1907` 行降到 `712` 行，减少 `1195` 行；新增 `components/team-workspace/ProjectsView.js`，共 `1249` 行。
- 按原函数边界机械移动：`MemberPanel`、`TaskRow`、`DeliveryModule`、`ProjectWorkspaceView`、`ProjectsView`。Projects 现在由独立导入的 `<ProjectsView />` 渲染；Delivery 仅随项目页搬迁，内部逻辑未重构。
- 共享依赖 `memberName`、`ROLE_LABELS`、`TASK_STATUS_LABELS`、`MemberCheckboxPicker`、`CommentThread` 仍留在 `TeamWorkspace.js`，因为 Today、Review、Tools 或 TeamWorkspace shell 仍在使用；通过显式 props 注入 ProjectsView，没有新增 shared 架构。
- `href` 仍由 Today、Tools 与 shell 使用，但 Projects 当前不调用，因此没有增加无用 prop。未被现有 UI 调用的旧 `dateFromKey`、`dateKey`、`buildTimeline` 保留原位，遵守本轮“不清理 dead code”。
- 行为修改：`NONE`。DOM 层级/顺序、className、文案、URL/query、Project/Task CRUD、Server Action wiring、form field、formAction、hidden value、权限、owner/member/collaborator、status、milestone、risk、decision、timeline、Delivery 和 responsive 行为保持原样。
- 静态迁移核对：搬迁前后 `152` 个 className、`87` 个 form field name、`17` 个 action/formAction、`31` 个 hidden input、`0` 个 aria 属性和 `1` 个 href wiring 数量及关键顺序一致。
- 原有源码 contract 测试无需改路径或弱化；`components/team-workspace/TodayView.js` 与浏览器测试均未修改。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，Projects 主体可见，Task Drawer 真实 pointer click 保持通过。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `components/TeamWorkspace.js`, `components/team-workspace/ProjectsView.js`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 本 Phase 2.2 范围内无阻塞；真实生产角色与 Feishu round trip 仍属于既有 P1 验收项。

## Frontend Stabilization Phase 2.1 — TeamWorkspace Today Extraction（2026-08-23）

- Branch: `codex/opc-role-work-loop-ui`; base commit: `5052d37f8aec67f1f2fe9421ee7f7e14ca0a650e`。本轮未部署、未修改数据库或 Migration、未合并 `main`、未开始 Phase 2.2。
- `components/TeamWorkspace.js` 从 `2456` 行降到 `1907` 行，减少 `549` 行；新增 `components/team-workspace/TodayView.js`，共 `605` 行。
- 按原函数边界移动：`canEditTask`、`TodayTaskRow`、`TaskEditDrawer`、`DailyPlanPanel`、`TodayView`。Today 现在由独立导入的 `<TodayView />` 渲染。
- 共享依赖 `href`、`TASK_STATUS_LABELS`、`MemberCheckboxPicker`、`CommentThread` 仍留在 `TeamWorkspace.js`，因为 Projects/TaskRow 等既有 View 仍在使用；通过显式 props 注入 TodayView，没有新建 shared 层或复制实现。
- 行为修改：`NONE`。DOM 层级/顺序、className、文案、URL/query、Server Action wiring、form field name、权限判断、state、Today 排序、Top 3、Task Drawer、collaborator/waiting_on 和 responsive 行为均保持原样。
- 静态迁移核对：搬迁前后 `86` 个 className、`50` 个 form field name、`9` 个 action/formAction、`26` 个固定 value、`7` 个 aria 属性数量与顺序一致。
- 三个源码结构测试仅将 Today 断言读取路径改到 `components/team-workspace/TodayView.js`，原断言未弱化；浏览器测试内容未修改。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 全部通过，Task Drawer 使用真实 pointer click 打开 Result Dialog。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `components/TeamWorkspace.js`, `components/team-workspace/TodayView.js`, `tests/today-semantic-ui.test.mjs`, `tests/v21-today-collaboration.test.mjs`, `tests/workspace-layering.test.mjs`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 本 Phase 2.1 范围内无阻塞；真实生产角色与 Feishu round trip 仍属于既有 P1 验收项。

## Frontend Stabilization Phase 1.1 — 移动端 Drawer 点击修复（2026-08-23）

- Branch: `codex/opc-role-work-loop-ui`。本轮未部署、未修改数据库、未新增 Migration、未合并 `main`。
- 根因：`390px` 下固定 Bottom Navigation 使用 `z-index: 60`，Task Drawer 使用 `z-index: 40`，导致导航链接覆盖 Drawer 底部并拦截“提交工作结果”的 pointer events。
- 最小 CSS 修复：仅在 `app/globals.css` 的 `@media (max-width: 720px)` 内将 `.task-edit-drawer` 提升为 `z-index: 70`；未修改尺寸、间距、颜色、class、组件结构或桌面布局。
- Browser regression 将“提交工作结果”从 keyboard `Enter` 改为真实 `locator.click()`。修复前该测试稳定失败并明确报告 Bottom Navigation 拦截 pointer events；修复后 Result Dialog 正常打开和关闭。
- `.gitignore` 已显式加入 `.playwright-cli/`，不依赖本机 global gitignore。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；`390×844`、`1024×768`、`1440×900` 均通过，其中三档都以真实 pointer click 打开 Result Dialog。
- Browser guards: pageerror `0`；console error `0`；ReferenceError `0`；新增横向 overflow `0`。
- Files changed: `.gitignore`, `app/globals.css`, `tests/browser/frontend-stabilization.spec.mjs`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 本 Phase 1.1 范围内无阻塞；真实生产账号与 Feishu round trip 仍属于既有 P1 验收项，不在本次移动端 CSS 修复范围内。

## Frontend Stabilization Phase 1 — 浏览器级回归安全网（2026-08-23）

- Branch: `codex/opc-role-work-loop-ui`。本轮未部署、未修改数据库、未新增 Migration。
- 新增 Playwright production-browser 回归入口 `npm run test:browser`，使用真实 `next start`、只读 test-only Supabase fixture 和三档 viewport：`390×844`、`1024×768`、`1440×900`。
- 浏览器回归：`15/15 PASS`（5 个核心场景 × 3 个 viewport）。覆盖 Login、Team Today、Task Drawer、Result Dialog、TopNav 的 Today/Projects/Review/Tools、Member、Workflow Settings、Integrations，以及 Owner/Member role surface。
- 每个用例同时检查：页面真实 render、主 view 可见主体、核心表单入口、无横向溢出、无 `pageerror` / console error、页面不出现 `ReferenceError` / `is not defined`。
- Test fixture 只响应 GET，不连接真实 Supabase、不读取生产 Cookie、不执行写 action；Playwright trace/screenshot 只在失败时写入已忽略的 `output/playwright/`。
- 首轮真实 Drawer 测试发现既有 `CommentPanel is not defined`。根因是 `TaskEditDrawer` 引用了不存在的组件，而同文件已有 `CommentThread`；已将这一处引用接回现有组件并传入原任务标题。没有修改视觉、CSS、class、数据结构或业务语义。
- `npm test`: `116/116 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`。
- Acceptance：Team Today render `PASS`；Task Drawer 开/关 `PASS`；native dialog 开/关 `PASS`；TopNav 主要 view `PASS`；Review 主体 `PASS`；Login `PASS`；Member/Settings 核心页面 `PASS`；Owner/Member 显隐 `PASS`；三档 viewport `PASS`。
- 已知但未在本轮修改：`390px` 下 Drawer 底部 secondary action 的鼠标/touch 点击区域会被 `z-index: 60` 的固定底部导航覆盖；键盘 Enter 可正常打开 dialog，其他两个 viewport 的 pointer click 正常。按本轮“禁止修改 CSS/视觉”的边界保留为后续 UI 修复项，不伪装成已解决。
- Files changed: `playwright.config.mjs`, `tests/browser/frontend-stabilization.spec.mjs`, `tests/browser/mock-supabase.mjs`, `package.json`, `package-lock.json`, `components/TeamWorkspace.js`, `docs/CODEX_RESULT.md`。
- Remaining blockers: 真实生产账号/生产数据未用于自动化，本轮证明的是 production build + deterministic browser fixture；生产实角色与真实 Feishu round trip 仍沿用当前 P1 验收状态。

## 今日工作 UI 与语义识别闭环 — 生产结果（2026-08-23）

- Branch: `codex/opc-role-work-loop-ui`; implementation commit: `bf4fef8`;
  runtime compatibility fix and production release: `7be3eaa`; `main` remains
  unmerged.
- Migration `018_task_edit_authorization.sql`: `APPLIED`; remote history is
  `001–018`. The private implementation uses fixed empty `search_path`; the
  public RPC is `SECURITY INVOKER`.
- My Work now uses the approved compact plan status, Top 3, quick record, task
  map, attention and result layout. Top 3 items do not repeat in the map;
  collaborator selection is a collapsed checkbox menu; task edit opens through
  `task=<uuid>`.
- Web and Feishu now share semantic extraction, deterministic validation and a
  confirmation gate. Headings, dates, section names, results and placeholders
  are ignored; cross-line descriptions merge; independent actions split; AI
  failure preserves the raw draft and performs zero task writes.
- Production DeepSeek smoke: `PASS`. Two action candidates were extracted from
  a synthetic natural-language report, all structural text was ignored, and a
  direct database check confirmed `0` synthetic tasks were created.
- Migration 018 local authenticated SQL matrix: self, direct manager, project
  owner and business Boss `PASS`; colleague, pure Owner, pure Admin and
  cross-Workspace actor `DENIED`; same-day report sync, revision history and
  field event audit `PASS`.
- `npm test`: `112/112 PASS` locally and on the production release. `npm run
  build`: `PASS` locally and on production.
- Application, Nginx and Feishu Worker: `active / enabled`; public health,
  HTTP→HTTPS and TLS verification `PASS`; Worker reported `ws client ready`;
  application warning/error log was empty after deployment.
- Rollback: previous production `def0dc9` remains available; its unit files are
  backed up under `/etc/opc/backups/20260822-today-ui-7be3eaa`.
- Authenticated exact three-viewport automation is `UNVERIFIED`: system Chrome
  repeatedly timed out on the long authenticated data page. Production has no
  active business Boss, so real Boss acceptance is `BLOCKED`; no role was
  changed for test convenience.
- Unresolved P0: `0`. Unresolved P1: `3` — real Boss acceptance, a fresh
  employee/direct-manager edit and Feishu round trip, and authenticated exact
  three-viewport automation.

## 飞书协同与网页工作台重新分层 — 生产结果（2026-08-22）

- Branch: `codex/opc-role-work-loop-ui`; production release: `def0dc9`;
  previous `ae3450f` and `fb636d5` releases are retained for rollback.
- Primary implementation: `ae3450f`; production acceptance hotfix: `def0dc9`.
- Navigation is now `我的工作 / 项目 / 复盘 / 更多`, with conditional
  `管理态势`. Old `view=reports` and `view=ai` links redirect to `review`.
- Web and Feishu now share one daily-plan report state. My Work owns draft,
  submission and explicit revision; Review owns reports, results and growth
  evidence; orchestration is under `/settings/workflows`.
- Migration 017 was applied after 016. The remote history is `001–017`;
  `save_report_schedule` keeps its signature, fixed empty `search_path`,
  authenticated grant and Owner/Admin/business-Boss write boundary.
- Production Owner browser acceptance: My Work shared submission state,
  explicit revision, Review, More, workflow settings, management dashboard and
  old-link compatibility all `PASS`.
- Production acceptance found `canManageWorkflows is not defined` on More.
  The missing local permission declaration was fixed with a regression check,
  deployed as `def0dc9`, and the same page then passed.
- HTTPS health, HTTP→HTTPS, certificate, app, Nginx, cloud Worker long
  connection and client-secret scan: `PASS`. Mac Worker remains unloaded.
- Deployment cleanup: server archives removed; one-time SSH key removed;
  post-revocation BatchMode SSH denied; local private key and temporary archives
  removed. Rollback releases and unit backups remain intact.
- `npm test`: `102/102 PASS`; `npm run build`: `PASS` locally and on both
  production build attempts.
- Public login responsive check: `1440×900`, `1024×768`, `390×844` `PASS`.
  Authenticated exact three-viewport automation is `UNVERIFIED`; real desktop
  Owner UI is `PASS`.
- Real business Boss acceptance is `BLOCKED`: active Boss account count is `0`.
  Fresh employee/direct-manager Feishu cross-entry acceptance is also pending;
  no account or member role was changed for test convenience.
- Unresolved P0: `0`. Unresolved P1: `3`.

## 角色任务闭环与浅色 UI — 本地实施结果（2026-08-22）

- Branch: `codex/opc-role-work-loop-ui`; production deployment: `NOT_PERFORMED`;
  production remains `cc402aa`.
- Local implementation commit: `8bebac9`. Remote push: `BLOCKED` — the saved
  GitHub CLI credential is invalid and the HTTPS push also failed during the
  TLS connection. No remote branch or PR was claimed as updated.
- Added Migration 016 for the independent business Boss role, company/department
  mainlines, morning report schedule, workflow state and private growth runs.
- Feishu now recognizes structured daily plans and the correction phrase
  `刚才那个就是工作日报`. Morning feedback uses the configured Workspace AI
  provider to produce a bounded confirmation list; an unavailable or invalid AI
  response preserves the original record and performs no task mutation.
- Task status changes occur only after `确认进度`; routine work writes a dated
  result and remains active. Project, routine and adhoc work share the Today,
  report and management current-work pool.
- Owner/Admin and business Boss remain separate. Direct managers are limited to
  direct reports; growth visibility is limited to self, direct manager and Boss.
- The team Today, projects, daily settlement, AI coach, management, members,
  account/binding and login surfaces use the unified light layout and responsive
  navigation.
- `npm test`: `99/99 PASS`.
- `npm run build`: `PASS`.
- Login responsive check: `1440×900`, `1024×768`, `390×844` all had zero
  horizontal overflow and no console warning/error; measured form widths were
  `386px`, `386px`, `324px`.
- Migration 016: `NOT_APPLIED`. Supabase CLI returned an authentication-required
  error; only public/service API credentials are locally configured, which cannot
  execute DDL. The Supabase dashboard could not be reached through the available
  browser control session. Remote RLS, employee/manager/Boss, real Feishu and
  production UI acceptance therefore remain `BLOCKED`, and the application was
  deliberately not deployed.
- Unresolved P0: `0` in local code/tests; production acceptance not yet started.
- Unresolved P1: `1` — obtain a Supabase dashboard session, access token or
  database URL, apply Migration 016, then complete real-role and production
  acceptance before release.

## 安全清理与最终交接（2026-08-22）

- Security Cleanup + Handoff: `PASS`; company-pilot deployment phases 1–5 are
  complete and the site is ready for company trial.
- Production code release: `cc402aa`; documentation-only closure commits do
  not change the running release.
- Server cleanup: deployment archives and transfer copies of `build.env` and
  `opc.env` under `/home/admin` were removed. The exact one-time public key
  `codex-opc-deploy-2026-08-21` was removed from `authorized_keys`.
- Key revocation acceptance: `PASS`. A fresh BatchMode connection using the
  one-time private key was denied before the local key was deleted.
- Local cleanup: the one-time private/public key, environment transfer files,
  deployment archives, checksum and temporary PR body were removed from
  `/private/tmp`.
- Rollback state: `READY`. `/opt/opc-ai-workbench`, the release directories
  including `/opt/opc-releases/cc402aa`, and
  `/etc/opc/backups/20260821-180243` were deliberately retained. The active
  runtime environment remains `/etc/opc/opc.env` with root-only permissions.
- Final public verification: `https://opc.chengfengjiaoyu.cn/api/health` returned
  `status=ok`; HTTP returned `301` to HTTPS and the HTTPS login page returned
  `200`. Application, Nginx, cloud Worker and certificate renewal remained
  healthy after server cleanup.
- Final code verification from phase 4: `npm test` `92/92 PASS`; `npm run build`
  `PASS`; production deployment Migration: `NONE`.
- Unresolved P0: `0`. Non-blocking follow-ups remain custom SMTP / Email OTP,
  sales-assistant cloud deployment, public-security filing, four known high
  dependency advisories and the later member-facing `账号与绑定` IA refinement.

## GitHub 与发布记录收口（2026-08-21）

- GitHub CLI authentication: `PASS` as `EnterBoom`.
- Branch: `agent/zhufeng-ai-work-assistant-v01`; the production and acceptance
  commits were pushed to the matching remote branch without force-push.
- Draft PR #4: `OPEN / DRAFT`; title and body updated to the company-pilot and
  Aliyun production scope.
- PR base/head: `main` ← `agent/zhufeng-ai-work-assistant-v01`; mergeable:
  `MERGEABLE`; `main` merge: `NOT_PERFORMED`.
- GitHub status checks: none configured on the PR at the time of verification.
- Production code release remains `cc402aa`; documentation-only closure commits
  do not change the server release.
- Final `npm test`: `92/92 PASS`.
- Final `npm run build`: `PASS`.
- Production deployment Migration: `NONE`; company-pilot migrations 012–015
  remain applied and historical migrations remain unchanged.
- Next release phase: `COMPLETED` on 2026-08-22.

## 生产账号与权限验收（2026-08-21）

- Branch: `agent/zhufeng-ai-work-assistant-v01`.
- Production release: `cc402aa`; previous `6a7ca1b` release and
  `/etc/opc/backups/20260821-231811-cc402aa` are retained for rollback.
- Supabase project signup: `DISABLED`. OPC signup returned
  `403 SELF_SIGNUP_DISABLED`; direct anonymous Supabase signup returned
  `422 Signups not allowed for this instance`; test residue: `0`.
- Real Owner provisioning: `PASS`. The Owner created the dedicated temporary
  employee through `/settings/members`; Auth, confirmed email, Profile,
  personal Workspace, team membership and `must_change_password=true` were
  all verified.
- Temporary-password login: `PASS`; forced first password change: `PASS`;
  fresh-session new-password relogin: `PASS`. Auth login timestamps changed on
  both real logins and `must_change_password` became `false` only after the
  user submitted the final password change.
- Member authorization: `PASS`. The member saw only self organization data,
  received the management permission denial and had only the account's own
  cloud-personal Workspace plus `珠峰学苑`.
- P0 fixes found during acceptance:
  - Feishu directory sync now preserves an existing `owner/admin` role instead
    of overwriting every member as `member`.
  - Feishu SSO no longer overwrites a real binding with an empty `chat_id`.
  - Cloud accounts no longer see server-local JSON Workspace names or local
    workspace-management entries in the switcher.
- User-authorized Owner recovery changed exactly one existing membership row.
  A post-fix real `帮助` event completed once (`succeeded`, `attempts=1`),
  restored the real conversation ID, and left the Owner role unchanged.
- Test-account cleanup: `PASS`. The exact test Auth user, Profile, personal
  Workspace, all memberships, Feishu binding/directory rows and report-policy
  assignment counts are `0`; totals returned to `53` Auth users and `31` team
  members with `1` active Owner.
- `npm test`: `92/92 PASS`.
- `npm run build`: `PASS` locally and on the production server.
- Application and cloud Worker: `active`; Mac Worker: `disabled / no process`.
- Migration: `NONE`.
- Non-blocking UX follow-up: the member-facing `集成` label is technical; a
  future IA pass may rename it to `账号与绑定` while retaining admin integration
  diagnostics.

## 生产飞书 SSO 与 Worker 闭环（2026-08-21）

- Branch: `agent/zhufeng-ai-work-assistant-v01`.
- Production release: `ff2fec6`; previous `cf06520` release and
  `/etc/opc/backups/20260821-215624-ff2fec6` are retained for rollback.
- Feishu redirect allowlist contains
  `https://opc.chengfengjiaoyu.cn/api/auth/feishu-callback`.
- Feishu SSO: `PASS`. The public-origin callback fix in `cf06520` removed the
  incorrect `https://localhost:3002` post-login redirect.
- Real Owner session: `PASS`. After a user-authorized recovery of the single
  existing Vanya Workspace membership from `member` to `owner`, the same real
  browser session opened the Workspace management dashboard. No Auth account,
  other membership, schema, or migration was changed.
- Real Feishu messages: `帮助`, one deployment work record, and `今日工作` all
  reached `succeeded` with `attempts=1`; the exact test work record exists once.
- Existing bindings with an empty `chat_id` now refresh from the current inbound
  conversation in the shared message path. Post-deployment `帮助` acceptance:
  `succeeded`, `attempts=1`, binding conversation backfilled.
- Cloud Worker: `active / enabled / ws client ready`; Mac Worker:
  `disabled / no process`.
- `npm test`: `92/92 PASS`.
- `npm run build`: `PASS` locally and on the production server.
- Migration: `NONE`.

## 生产登录页比例热修复（2026-08-21）

- Branch: `agent/zhufeng-ai-work-assistant-v01`.
- Production release: `4d64004`; previous `f9cfa34` release retained for rollback.
- Scope: login/account shell width, spacing, heading and form-control sizing;
  authentication behavior and data paths were not changed.
- Added the existing brand mark as `/icon.svg`; production request returns `200`.
- Responsive acceptance:
  - `1440x900`: auth/card width `520px`, heading `40px`, no horizontal overflow;
  - `1024x768`: auth/card width `520px`, heading `40px`, no horizontal overflow;
  - `390x844`: auth/card width `362px`, heading `30px`, no horizontal overflow.
- `npm test`: `91/91 PASS`.
- `npm run build`: `PASS` locally and on the production server.
- Production health, Nginx, application and Feishu Worker: `PASS / active`.
- Migration: `NONE`.

## 飞书 Worker 持久运行修复（2026-08-21）

- Incident root cause: Work OS and Feishu Worker were started inside a Codex
  task session and were reclaimed after that session ended.
- User symptom matched the runtime evidence: Worker process count `0`, Work OS
  health `502`, and no same-day `feishu_events`, `work_records`, or report
  notifications existed before recovery.
- Installed user LaunchAgents:
  `com.vanya.zhufeng-ai-work-os` and
  `com.vanya.zhufeng-ai-feishu-worker`.
- LaunchAgent verification: both `state = running`; Work OS `/api/health = 200`;
  Feishu SDK reached `ws client ready`.
- Durability verification: the Worker process was deliberately terminated once;
  `launchd` assigned a new PID and the long connection became ready again.
- Reminder recovery: the bound user's same-day report reminder changed from
  `pending` to `sent` in the real Supabase outbox.
- Queue hardening: report reminders now enter the Feishu path only for active
  members with a non-empty real `chat_id`. `90` stale unbound report outbox rows
  were marked `failed`; notification records were preserved.
- Missed inbound message recovery: `NOT_AVAILABLE` — Feishu did not replay the
  message sent while the Worker was offline, so the user must send that report
  again.
- `npm test`: `90/90 PASS`.
- `npm run build`: `PASS`.

## 珠峰 AI Work OS 公司试点合体（2026-08-19）

### Scope

- Branch: `agent/zhufeng-ai-work-assistant-v01`.
- Active plan: `docs/exec-plans/active/COMPANY_PILOT_V01.md`.
- Supabase migration: `015_company_pilot_work_os.sql` — `APPLIED` in the configured real project.
- Sales assistant migration: `0005_work_os_tool_integration.sql` — `APPLIED` in the local sales-assistant database.
- No SCRM merge and no new Feishu App.

### Real environment acceptance

| Case | Status |
|---|---|
| Feishu contacts read | PASS — 2 departments / 30 active employees |
| Idempotent directory sync | PASS — 30/30 stable-ID mappings |
| Automatic Work OS Auth/member provisioning | PASS — 30/30 |
| Empty-chat binding prevention | PASS — only a real chat keeps a binding |
| Feishu → Supabase server session | PASS — independent of disabled phone OTP provider |
| Worker long connection | PASS — `ws client ready`, no invalid receiver retry loop |
| Migration 015 tables / RLS | PASS — 15/15 tables, 15/15 RLS enabled |
| Cross-user work-record read/write isolation | PASS — authenticated transaction, rolled back |
| Workspace-visible vs restricted report RLS | PASS — authenticated transaction, rolled back |
| Default daily-plan policy | PASS — 30/30 Feishu employees covered, 11:00 deadline |
| D1 delivery migration | PASS — 2 cohorts / 1 group / 50 plans / 1 publication |
| D1 source mutation | NONE |
| Work OS → sales assistant invalid signature | 401 PASS |
| Work OS → sales assistant valid signature | 302 `/copilot` + session cookie PASS |
| Authenticated Work OS SSR | PASS — new Chinese nav and brand rendered |

The phone-only Feishu members use an internal non-deliverable Auth email only
for the server-side Supabase session exchange. It is not shown to employees and
does not replace a real email address. Real-email OTP remains the backup login.

### Verification

- Work OS `npm test`: `89/89 PASS`.
- Work OS `npm run build`: `PASS`.
- Sales assistant `pnpm test`: `PASS`.
- Sales assistant `pnpm build`: `PASS`.
- Sales assistant `pnpm typecheck`: `PASS`.
- Delivery migration dry run and applied row-count verification: `PASS`.

### Remaining production acceptance

- `OPC_PUBLIC_URL` is not configured. Feishu browser SSO still needs the final
  public HTTPS domain added to the Feishu redirect allowlist.
- Supabase custom SMTP is not configured, so real-email OTP delivery is not yet
  a production acceptance pass.
- Aliyun Nginx / HTTPS / systemd deployment cannot be completed until the server
  and domain are available.
- A newly invited colleague must still send the real Feishu acceptance messages
  after first contact; the worker is online and waiting for those events.
- Weekly/biweekly policy member assignments and the restricted boss viewer are
  administrator configuration, not guessed from the current directory because
  Feishu returned no usable job-title or manager fields.

## 珠峰 AI Work OS 品牌与飞书首次绑定引导（2026-08-19）

- 用户可见产品名：`珠峰 AI Work OS`；内部 `OPC_*` 环境变量和代码兼容名保留。
- 未绑定用户首次发送“帮助”：返回账号开通、首次改密、账号与集成、飞书绑定四步引导。
- 未绑定用户发送普通工作文本：不写入数据，返回同一绑定引导。
- 当前本机地址不会发送给同事；公司测试仍需要可访问的 HTTPS 部署地址。
- 当前账号系统：Supabase Auth 邮箱 + 密码，管理员创建账号，首次强制改密。
- 跃迁计划参考实现：Cloudflare Access 邮箱一次性验证码 + 应用成员白名单。
- 珠峰 AI Work OS 推荐迁移：Supabase Email OTP，保持现有 Supabase Session、RLS 和 Workspace 权限。
- Email OTP 真实启用状态：`NOT_ENABLED`；待配置自定义 SMTP、OTP 邮件模板和可访问的 HTTPS 地址。
- `npm test`: `85/85 PASS`.
- `npm run build`: `PASS`.

## 珠峰 AI 工作助理 V0.1 真实环境验收（2026-08-19）

### Git scope

- Branch: `agent/zhufeng-ai-work-assistant-v01`.
- Existing PR: `#4` (draft).
- Existing Feishu enterprise self-built app: reused; no new app created.

### Environment and database

- Required Feishu/Supabase variables: `5/5 CONFIGURED`; values were not printed.
- Supabase REST connection: `PASS`.
- Migration 004: `APPLIED / VERIFIED`.
- PR migration renumbered from conflicting 005 to `012_feishu_work_records.sql`.
- Migrations 012–014: `APPLIED / VERIFIED`.
- `work_records` columns, source-message uniqueness, workspace/user index, RLS and RPC execute privileges: `PASS`.
- Binding-code pgcrypto schema qualification: `PASS`.
- Enterprise bot binding to personal Workspace: `REJECTED / PASS`.

### Real Feishu acceptance

| Case | Status |
|---|---|
| Official SDK long connection | PASS |
| `im.message.receive_v1` | PASS |
| `帮助` response | PASS |
| Feishu sender identity → Workspace member | PASS |
| Free work text → `work_records` | PASS |
| Reply starts with `已保存为个人工作记录。` | PASS |
| `今日工作` includes the member's same-day record | PASS |
| Cross-user records/tasks excluded by query and tests | PASS |
| Existing complete/wait command paths | PRESERVED / TESTED |

All three live events completed once with `status=succeeded` and
`attempts=1`. The stored record is linked to the source message and matches
the bound member and team Workspace. The actual Feishu chat history was read
back to verify both bot replies.

### Regression and build

- `npm test`: `85/85 PASS`.
- `npm run build`: `PASS`.
- Live bot process after acceptance: `ONLINE`.
- Unresolved V0.1 acceptance blocker: `0`.

### Organization boundary

- Team Workspace: `珠峰学苑`.
- Cross-department Project: `跃迁计划`.
- Feishu contacts range: `all`, live root-department read `PASS`.
- Two visible Feishu departments were mirrored into the team Workspace.
- The bound owner is a root-department member; no false child-department
  assignment was created.

## V2.2.5 release closure

### Git scope

- Release branch: `release/v2.2.5-company-test`.
- Original main: `8730b0ef1d3536cf36708aa3590e4ccfc37426ec`.
- V2.2.5 implementation source: `367d6a7511f5d0958e81f2403021bcda54200d2c`.
- V2.2.5 P0 fix source: `553c3b17207021a4a22308210acd1555cf1f6407`.
- Product/database migration: `NONE`.
- V2.3 started: `NO`.

### Temporary network-tool cleanup

- Temporary public-tunnel npm command: `REMOVED`.
- Temporary tunnel launcher and operating guide: `REMOVED`.
- Public-tunnel domain/runtime dependency in the current worktree: `NONE`.
- Local tunnel binary, process, service and user configuration residue: `NONE`.
- Reusable `lib/request-origin.mjs`: `PRESERVED / VERIFIED`.
- Same-origin comparison uses the browser Origin and real Host authority,
  includes explicit ports, supports localhost aliases, rejects arbitrary
  origins, and does not trust forwarded headers supplied by the client.

### Real authenticated acceptance

| Case | Status |
|---|---|
| Supabase project public signup | DISABLED |
| Direct anonymous signup | DENIED |
| OPC signup API | 403 SELF_SIGNUP_DISABLED |
| Owner creates employee through Auth Admin | PASS |
| Auth path | `POST /auth/v1/admin/users` |
| Email confirmed / forced first password change | PASS |
| Temporary-password login | PASS |
| First password change / fresh session | PASS |
| New-password relogin | PASS |
| Existing-account attachment | PASS |
| Member forged provision/role/org/remove | 403 PASS |
| Admin Owner mutations | REJECTED; OWNER UNCHANGED |
| Workspace isolation | PASS |
| Member-directory privacy | PASS |
| Existing Demo accounts | 6/6 LOGIN PASS |
| Test-account cleanup | Auth/Profile/Workspace/membership all 0 |
| Service Role client exposure | NONE |

The existing six Demo accounts and Demo Workspace were reused. No reseed,
broad cleanup, or Vanya-account mutation ran. The temporary employee created
for this acceptance was the only account deleted.

### Regression and build

- `npm test`: `82/82 PASS`.
- `npm run build`: `PASS`.
- V2.2.4 multiplayer collaboration regression: `PASS`.
- Notification security regression: `PASS`.
- Migrations present: `001–010`; last migration remains
  `010_v224_notification_trigger_security.sql`.
- Migration 001–010 changed by V2.2.5: `NO`.
- Unresolved P0: `0`.
- Unresolved P1: `0`.

## Release conclusion

- V2.2.4: `ACCEPTED / FROZEN`.
- V2.2.5: `ACCEPTED / RELEASE CANDIDATE`.
- Company test deployment: `NEXT — DOMESTIC CLOUD SERVER`.
- Current Active Plan: `NONE — awaiting domestic cloud deployment / manual company acceptance`.
- V2.3: `NOT_STARTED`.

## Phase 5.5A — Personal Workspace V5 Parity contract audit

### Scope and verdict

- Branch: `codex/opc-visual-system-v5`.
- Audited base/HEAD: `5101a786fcd32ab903271ab3dc6a2e7ef4d8b851`.
- Verdict: `READY / IMPLEMENTATION SPLIT REQUIRED`.
- Constitution gate: `PASS`.
- Phase 5.5B ready: `YES — PERSONAL SHELL + TODAY ONLY`.
- Audit report: `docs/PHASE5_PERSONAL_PARITY_AUDIT.md`.

### Contract result

- Personal target is visual-system parity and CSS ownership convergence, not Team feature parity.
- Recommended semantic root: additive `.personal-workspace-app`; Team/Management/Settings/Login remain frozen.
- PersonalTaskCard remains an independent rich Task object with native details; Team Drawer adoption is not authorized.
- Knowledge's overview/organize/distill/review/questions/documents/intakes/batch/proposal/human-confirmation contract is frozen.
- URL keys `view/workspace/task/run/project/content/create/scope/review/doc/knowledge/batch/kind` are frozen.
- Hidden-mounted Today/Projects/Content/Knowledge/Runs architecture is recorded and unchanged.
- Recommended implementation split: 5.5B Shell+Today; 5.5C Projects+Task; 5.5D Knowledge then Content/Runs/Review; 5.5E closure.

### Verification

- `npm test`: `138/138 PASS`.
- `npm run build`: `PASS`.
- `npm run test:browser`: `30/30 PASS`.
- `npm run test:visual`: `63 PASS / 24 SKIP`.
- Existing baseline: `59 PNG / 6 computed`, all diff `0`.
- Deterministic Personal runtime: `42/42` viewport × route/mode combinations returned HTTP 200 with visible subject.
- Runtime pageerror / console error / ReferenceError / hydration #418 / horizontal overflow: `0 / 0 / 0 / 0 / 0`.
- Product source / CSS / tests / snapshots / fixtures / actions / data / permissions / migrations: `NONE`.
- Main merge: `NOT EXECUTED`.
- Alibaba deployment: `NOT EXECUTED`.

## Phase 5.6A — Management / Settings / Login support contract audit

### Scope and verdict

- Branch：`codex/opc-visual-system-v5`。
- Audited base/HEAD：`ff0dd86fe614f317d6ccf9463ca284f15cd0ee35`。
- Verdict：`PASS — 5.6B / 5.6C / 5.6D READY`。
- Audit report：`docs/PHASE5_MANAGEMENT_SETTINGS_AUTH_AUDIT.md`。
- Product source / CSS / tests / fixtures / snapshots / actions / permissions / data / migrations：`NONE`。
- Snapshot modification：`0`。

### Contract result

- Management真实IA已还原为Attention、Daily report compliance、Evidence-based growth、AI insights、Execution metrics、Risk、Project health/results、Member task scope、candidate acceptance/retrospectives和Repeated issues；authority保持`Observed Evidence > Derived Summary > AI Recommendation`。
- Management三档deterministic baseline Card Soup均为`15 full-outline / 15 rounded / 1 shadow / depth 1`；目标grammar冻结为`EVIDENCE-BASED MANAGEMENT CONTROL ROOM`，不采用Dashboard Card Grid。
- Settings四页保持不同job：Members people/role administration、Workflows rule configuration、Integrations connection truth/configuration、local Workspaces lifecycle administration；UI visibility不替代Server Action/RLS/RPC authority。
- Login/Account目标冻结为`QUIET SYSTEM ENTRY`；Feishu、email/password、OTP、controlled signup、forced password、workspace selection与redirect行为不得改变；setup/onboarding不并入auth migration。
- 推荐最小owners为`management.css`、`settings.css`、`auth.css`；Management复用现有`.management-page`，Settings/Auth使用additive semantic root隔离；不创建UniversalCard、generic admin framework或temporary product layer。
- `dashboard-panel-heading/panel-index`可在5.6B完成Management transfer和winner proof后退休bare legacy owner；`workspace-shell`、section typography、button/form/dialog/empty/status/mobile nav继续作为foundation。
- Current canonical仍为72 PNG + 6 computed；5.6A没有新增、删除或更新snapshot。完整5.6B/C/D snapshot/browser计划已记录在audit。
- 5.6B PASS后freeze Management；5.6C不得修改Management。5.6C PASS后freeze Settings；5.6D不得修改Management/Settings，除非release regression。

### Verification baseline

- Last accepted Phase 5.5E baseline：unit `151/151 PASS`、build `PASS`、browser `90/90 PASS`、visual `76 passed / 38 skipped`、72 PNG + 6 computed diff `0`。
- 5.6A为docs-only audit，未执行implementation gate或snapshot update。
- Main merge：`NOT EXECUTED`。
- Alibaba deploy：`NOT EXECUTED`。

## Phase 5.6C — Settings / Configuration Workbench V5

### Scope and result

- Branch：`codex/opc-visual-system-v5`。
- Base：`9416c021679449a4855b9730d3b1a9c12c2bce6b`。
- Implementation commit：`e8d4797e5cc9ee08fa8c2a945170ec053e9d8e61`。
- Verdict：`COMPLETE / PASS`。
- Phase 5.6：`IN PROGRESS`；5.6B Management=`COMPLETE / PASS`；5.6C Settings=`COMPLETE / PASS`；5.6D Auth=`READY / NOT STARTED`。

### Implementation facts

- Four Settings pages now share the additive `.settings-page` semantic root and one bounded `app/styles/v5/settings.css` owner. Existing inner roots, DOM order, form/action wiring, hidden values, permissions, redirects, connection state, default workspace protection and destructive confirmation semantics are unchanged.
- Grammar remains distinct: Members=`PEOPLE / ROLE ADMINISTRATION`; Workflows=`RULE CONFIGURATION`; Integrations=`CONNECTION TRUTH + CONFIGURATION`; Workspaces=`LOCAL WORKSPACE LIFECYCLE ADMINISTRATION`.
- `settings.css`: 933 lines / 22,638 bytes / 146 rules / 197 selectors / 424 declarations；197/197 root scoped；max specificity `0,4,0`；bare/`!important`/`:has()`/ID/route-href/new token均为0。
- Integrations Card Soup三档从`8/8/0/depth1`降为`2/2/0/depth1`；Members维持`2/2/0/depth1`；Workflows维持`0/0/0/depth0`；Workspaces维持`3/3/0/depth1`。
- Safe legacy retirement relative to `9416c02`: Globals `-56 rules / -73 selectors / -148 declarations`; Light OS `-13/-15/-31`; Company Pilot `0/0/0`; IA `-31/-41/-58`; `!important` delta均0。
- Snapshot：定向更新existing Settings 6张；新增Workflow 1024、Workspaces 390/1440、Workspaces danger 390共4张；最终78 PNG / 6 computed。Computed文件未修改；Management/Team/Personal/Auth diff0。
- Human review：四页三档PASS；Workspaces danger disclosure 390通过Playwright CLI真实pointer click；未执行 destructive submit。

### Verification

- `npm test`: `153/153 PASS`。
- `npm run build`: `PASS`；只有冻结范围内既有`personal-secondary.css` autoprefixer warning。
- `npm run test:browser`: `96/96 PASS`。
- Target Settings visual read-only rerun：`10 PASS / 8 SKIP`, diff0。
- Full visual run #1：`82 PASS / 44 SKIP`, diff0。
- Full visual run #2：`82 PASS / 44 SKIP`, diff0。
- Supported hydration #418 / runtime pageerror / console error / ReferenceError / horizontal overflow：`0 / 0 / 0 / 0 / 0`。
- Product source：`BOUNDED SETTINGS PRESENTATION ONLY`。
- Business/data/permission/actions/database/Migration：`UNCHANGED`。
- Temporary product layer：`NONE`。
- Main merge：`NOT EXECUTED`。
- Alibaba deployment：`NOT EXECUTED`。

## PRODUCT SIMPLIFICATION SPRINT 1

- Base: `98204118810417b746a91d97204edd080a5e430c` (`FULL CAPABILITY BASELINE`); V5 Foundation: `CLOSED`; Auth / Account visual polish: `DEFERRED — NON-BLOCKING`.
- Navigation: Personal primary = `今天 / 项目`; Team primary = `今天 / 项目 / 团队`. `团队` is a permission-aware native disclosure over existing members, review, management and workflow-settings routes; no Team Dashboard was created.
- Hidden from primary: Review, Knowledge, Content, Runs, Tools, Management and Settings. WorkspaceSwitcher retains scope switching and existing system/configuration entry points; all legacy deep links remain live and no capability was deleted.
- Regression: `npm test` 153/153 PASS; build PASS; browser 96/96 PASS; visual 82 PASS / 44 matrix skips, diff 0; runtime errors 0; horizontal overflow at 390 / 1024 / 1440 = 0.
- Business, data, permissions, auth, server actions, backend, Supabase and migrations: `UNCHANGED`. Pilot: `READY`; next action: `REAL USER PILOT`. Main merge / deploy: `NOT EXECUTED`.

### Pilot deployment — 2026-08-28

- GitHub branch `codex/product-simplification-v1` synced at implementation commit `30e51dd82a212bb8ff2511dd76bfdef2230bcf17`; no main merge.
- Alibaba production switched from `/opt/opc-releases/d35b568` to `/opt/opc-releases/30e51dd`; app, Feishu worker and nginx active; no migration, business, data, permission or auth change.
- Server production build and atomic switch: `PASS`; public health and login: HTTP `200`; HTTP→HTTPS: `301`. Pilot: `READY` at `https://opc.chengfengjiaoyu.cn`.
