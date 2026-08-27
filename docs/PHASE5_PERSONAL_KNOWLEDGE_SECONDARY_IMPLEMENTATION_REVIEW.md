# Phase 5.5D — Personal Knowledge + Secondary Views Implementation Review

日期：2026-08-27

## 1. Verdict

**PHASE 5.5D: `COMPLETE / PASS`**

**CHECKPOINT A — KNOWLEDGE: `PASS`**
**CHECKPOINT B — CONTENT / RUNS / REVIEW: `PASS`**

Personal Knowledge 已收口为 `HUMAN-CONFIRMED KNOWLEDGE WORKBENCH`。本次实现只改变 bounded presentation ownership；Knowledge 的数据、Action、权限、确认语义和路由均保持不变。

- Branch：`codex/opc-visual-system-v5`
- Checkpoint A base / implementation：`5ab2db504c6f01fb0a1a9ea32583a4c12107863d` / `c7c4841e9a0a2c834b24cc6de31e2fa0436ace67`
- Checkpoint B base / implementation：`b26844a21a87705e1848477c855f42ff8ec98c0b` / `03bcbc96b7120f8a611714a49222f17704092feb`
- Phase 5.5D：`COMPLETE / PASS`
- Checkpoint A：`COMPLETE / PASS`
- Checkpoint B：`COMPLETE / PASS`
- Phase 5.5E：`READY / NOT STARTED`
- Main merge / Aliyun deployment：`NOT EXECUTED`

Supported-product hydration browser contract 已由独立 test-only commit `5ab2db504c6f01fb0a1a9ea32583a4c12107863d`关闭。Rapid hard-document navigation 的 intermittent React `#418` 仍分类为 `KNOWN NON-PRODUCT FRAMEWORK RELIABILITY DEBT`；它不是已修复的产品 Bug，也不属于 release browser contract。

## 2. Checkpoint A — Product and Source Contract

静态合同保持：

| Contract | Result |
|---|---:|
| Forms | 11 |
| FormDialog sites | 5 |
| Action occurrences | 11 |
| Unique actions | 9 |

九个 Action 为 `applyOpcDistillationBatchAction`、`confirmKnowledgeDocumentAction`、`confirmKnowledgeDocumentsAction`、`createOpcIntakeAction`、`promoteAllOpcIntakesAction`、`promoteOpcIntakeAction`、`reviseKnowledgeDocumentAction`、`startOpcDistillationBatchAction` 与 `updateWorkspaceKnowledgeAction`。

权力边界保持：AI Proposal 不等于 Confirmed Knowledge；Intake 不等于 Confirmed Knowledge；Question answer 进入 pending confirmation；Document revision 不会自动成为事实；Distillation apply 需要显式 human decision。Overview 是工作队列/导航，Organize 是 evidence → proposal → human decision，Distill 是 raw judgment capture，Documents 是 verification，Intakes 是 low-authority pending flow。

相对 base，`PersonalKnowledgeView.js` 只增加五个 additive presentation hooks。`app/actions.js`、`lib/`业务文件、数据库、Migration、Personal Today/Projects/Task/Content/Runs/Review、`FormDialog` 与 `PendingSubmitButton` 的产品源码 diff 均为 `NONE`。Feature flag、adapter、compat wrapper、Context/store 与 migration bridge 均为 `0`。

## 3. Checkpoint A — CSS Owner and Visual Authority

`app/styles/v5/personal-knowledge.css` 成为 Personal Knowledge 的明确 owner：

| Lines | Bytes | Rules | Selector entries | Declarations | Root scoped |
|---:|---:|---:|---:|---:|---:|
| 674 | 20,329 | 99 | 130 | 343 | 130/130 |

Bare selector、`!important`、`:has()`、route/href selector和新 token definition均为 `0`。全部 selector 以 `.personal-workspace-app` 限定，只消费现有 `--v5-*` tokens。

最终 Card Soup（full-outline / rounded / shadow）：

- Overview：`1 / 1 / 0`
- Organize（ready proposal）：`1 / 1 / 0`
- Distill：`1 / 1 / 0`
- Document Review：`1 / 1 / 0`
- Maximum outlined nesting：`1`

人工审图确认 Human Decision 的视觉权力高于 AI Proposal；Proposal 明确是 candidate；running / ready / failed 有独立语义；Intake 没有被表现为 confirmed knowledge；Document Review 保持 verification workflow。390 无横向 overflow，且 Knowledge 与 Personal Shell/Today/Projects 同属 V5 系统，但没有被强制套成相同页面模板。

## 4. Checkpoint A — Legacy Retirement

相对 base 的最终 legacy 变化：

- `globals.css`：`-99 rules / -119 selector entries / -304 declarations`；`!important` delta `0`。
- Light Operating System：机械 split 1 个 `.knowledge-grid` mixed selector arm；rule/declaration数量不变，selector entry `-1`。
- Company Pilot：`NONE`。
- IA：`NONE`。

Knowledge 专属 legacy families——`.knowledge-grid`、`.knowledge-card`、action/metrics、inventory、organize、distillation、proposal、document review、intakes 与 batch——均为 `RETIRED`。最终静态扫描确认 V5 owner 外 Knowledge legacy residue 为 `0`。其中 `.intake-list`、`.intake-item`、`.intake-item h3` 与 mobile `.intake-item` arm 是已确认全仓无运行消费者的本 WIP safe cleanup，并新增 contract 防止回归。

继续保留的 shared legacy 仅为 app-wide foundation、Dialog、Button 与 Form owners；它们仍有 Management、Settings 或其他未迁移 surface 的真实消费者，退出点为对应 surface migration / Phase 5.6，而不是 Checkpoint A。

## 5. Checkpoint A — Regression Protection

Visual inventory 最终为 `72 PNG / 6 computed contracts`。本 Checkpoint 已存在的 Knowledge target为：

- existing Overview 390 / 1440；
- Organize 1440；
- Distill 390；
- Document Review main 1440；
- Document Review dialog 390。

Final Gate 没有更新、新增或删除 snapshot。两次完整 visual run均为 `76 passed / 38 skipped`，72 PNG current diff `0`；Projects family、Today/Task、Content/Runs/Review、Team、Management/Settings/Login diff均为 `0`。`personalKnowledgeMain` PASS，既有 Personal Shell/Today/Project/Task/Dialog 与 Team/Management computed 值未改变，6/6 computed PASS。

Browser contract 覆盖11个Knowledge routes、390/1024/1440下33/33 direct matrix、真实Next Link链、Today → Intakes、reload及pointer dialog interaction。Supported contract中React `#418`、pageerror、console error、ReferenceError和horizontal overflow均为 `0`；未使用retry、sleep或错误 suppression。

## 6. Checkpoint A — Verification

| Gate | Result |
|---|---|
| `npm test` | `148/148 PASS` |
| `npm run build` | `PASS` |
| `npm run test:browser` | `81/81 PASS` |
| Browser routes | `11/11`; direct matrix `33/33` |
| Visual run #1 | `76 passed / 38 skipped`; diff 0 |
| Visual run #2 | `76 passed / 38 skipped`; diff 0 |
| PNG / computed | `72 / 6`; all PASS |
| Supported hydration / runtime / overflow | `PASS / 0 / 0` |
| Human review | `PASS` |

Build provenance guard rebuilt after the ordinary production build and then produced a matching marker/source/build-env contract; both visual runs reused the matching marker.

## 7. Checkpoint B — Content / Runs / Review

### 7.1 Product grammar and source freeze

- Content = `PERSONAL CONTENT WORKFLOW`：五阶段、item status / nextAction / path、项目交接链接与新建任务入口保持。
- Runs = `EXECUTION EVIDENCE + CANDIDATE ACCEPTANCE`：`proposed / accepted / failed / running`四态、native details、artifact/input refs、task relation与显式“采用产物并进入复核”Action保持；`proposed < accepted authority`。
- Review = `PERSONAL EVIDENCE REVIEW`：继续由未修改的`buildDailyReview`与`buildWeeklyReview`生成，只读，不新增mutation或AI apply入口。

产品JSX只在三个既有`workspace-section`各增加一个bounded presentation root hook。Personal Knowledge、Projects、Task、Today、`app/actions.js`、`lib/`业务、FormDialog、PendingSubmitButton、TopNav、数据、权限、数据库与Migration diff均为`NONE`。

### 7.2 CSS owner and Card Soup

`app/styles/v5/personal-secondary.css`是三个surface唯一的新V5 owner：

| Lines | Bytes | Rules | Selector entries | Declarations | Root scoped |
|---:|---:|---:|---:|---:|---:|
| 447 | 12,581 | 68 | 79 | 226 | 79/79 |

Bare selector、`!important`、`:has()`、route/query/href selector与新token definition均为`0`。只消费现有`--v5-*`tokens。

运行时Card Soup（full-outline / rounded / shadow）：Content `1 / 1 / 0`，Runs `0 / 0 / 0`，Review `0 / 0 / 0`；maximum outlined nesting为`1`。人工审图确认Content是stage-led workflow而非Kanban/card wall；Runs以divider-led evidence rows区分candidate acceptance；Review是typography/divider reading surface，不是Team/Management dashboard。无gradient、shadow、pill soup或marketing UI。

### 7.3 Legacy retirement and ownership

相对Checkpoint B base `b26844a`：

- Globals：`-13 rules / -19 selector entries / -46 declarations`；`!important` delta `0`。
- Light OS：`-5 / -6 / -7`；`!important` delta `0`。
- Company Pilot：`0 / 0 / 0 / 0`。
- IA：`-3 / -5 / -9`；`!important` delta `0`。

Content legacy flow/grid/item、Personal run list/card与Personal Review的`team-today-grid`旧presentation owner已退役或按Team真实消费者split。Team Runs/Review继续由`.team-workspace-app`下的`team-secondary.css`拥有。`dashboard-panel-heading`与`dashboard-focus-panel`的app-wide foundation仍有Management、Personal Today及Team真实消费者，明确`KEEP UNTIL 5.6`；Personal Review的最终presentation由`.personal-review-workspace`唯一限定并去除旧Team card grammar。

### 7.4 Regression, snapshot provenance and verification

新增9个supported browser cases（3 views × 3 viewports），覆盖Content五阶段/交接href、Runs四态/真实pointer details/未提交accept、Review daily/weekly完整只读证据，以及pageerror、console、ReferenceError、React `#418`与horizontal overflow守卫。

Browser preflight发现旧3312 server会把自然日期due notification写回tracked Personal Projects visual fixture。该测试污染已由browser-only copy launcher隔离，并新增静态contract。恢复被测试写入的fixture后，Projects family 7个冻结visual cases全部diff 0；Projects产品源码与snapshot均未修改。

Snapshot最终保持`72 PNG / 6 computed`。只定向更新既有Content 390/1440、Runs 390/1440、Review 390/1024/1440共7张PNG；新增PNG `0`。三份现有Personal/Management computed JSON只增加`personalRunRow`，其他computed keys冻结。两轮完整visual均为`76 passed / 38 skipped`、diff 0。

| Gate | Result |
|---|---|
| `npm test` | `150/150 PASS` |
| `npm run build` | `PASS` |
| `npm run test:browser` | `90/90 PASS` |
| Visual run #1 | `76 passed / 38 skipped`; diff 0 |
| Visual run #2 | `76 passed / 38 skipped`; diff 0 |
| Supported runtime / #418 / overflow | `PASS / 0 / 0` |
| Human review | `PASS` |

## 8. Stop Point

Checkpoint A与Checkpoint B均已完成，Phase 5.5D正式`COMPLETE / PASS`。Personal Workspace全部main surfaces已完成V5 migration；Phase 5.5E为`READY / NOT STARTED`。未开始5.5E、Management、Settings、Login，未merge main，未部署阿里云。
