# Phase 5.4C — Team Secondary Views Implementation Review

日期：2026-08-26

状态：`PASS / PHASE 5.4 CLOSED`

Branch：`codex/opc-visual-system-v5`

Base：`d89fe8ebc18527588b585a5c1e18a4c0fe91269c`

Implementation commit：`94594164689261808a4ef502a7629a3b92b542f6`

## 1. Change Gate

- GOAL：把Team Tools、Knowledge、Runs、Content迁入既有V5视觉系统，同时保持四种不同的业务语义。
- SCOPE：一个root-scoped CSS owner；Tools legacy精确退役；Content增加一个presentation root class；browser/computed/approved snapshots扩展。
- NON-GOALS：Review、Today、Projects、Task Drawer/Dialog、Delivery internals、Personal、Management、Settings、业务逻辑、权限、数据、Server Action、backend、database与Migration。
- PRODUCT EXPANSION：`NONE`。
- DATA IMPACT：`NONE`。
- PERMISSION IMPACT：`NONE`。
- REGRESSION RISK：Light OS与Company Pilot mixed selectors、Personal共享Knowledge/Runs legacy owner、59张PNG的snapshot隔离。
- LEGACY IMPACT：只退役已由V5完全接管的Team Tools selector arms；共享owner保留并记录退出条件。

Change Gate verdict：`PROCEED / CONSTITUTION PASS`。

## 2. Implemented surfaces

| View | Implemented language | Card Soup（full-outline / rounded / shadow） | Product source |
|---|---|---:|---|
| Tools | `UTILITY LAUNCHER / EXTERNAL CAPABILITY ENTRY` | `7/7/1 → 1/1/0` | CSS only |
| Knowledge | `RESOURCE INDEX` | `0/0/0 → 0/0/0` | CSS only |
| Runs | `EXECUTION TRACE / LOG` | `1/1/0 → 0/0/0` | CSS only |
| Content | `PRODUCT BOUNDARY STATE` | `0/0/0 → 0/0/0` | one root class only |

以上结果在390、1024、1440三档一致；nested structural outline depth不超过1，structural shadow为0，horizontal overflow为0。

Tools的六个入口现为连续utility rows；唯一完整边界属于Sales Assistant external capability。Knowledge继续直接展示visibility/title/status，visibility没有被伪装成lifecycle status。Runs继续展示status/task/summary与原ID，status保持局部semantic indicator。Content继续解释团队与个人素材边界，并保留唯一CTA。

没有创建GenericSecondaryPage、SecondaryPageLayout、UniversalList、UtilityCard、ResourceCard、GenericRow、registry、Context或新的共享框架。

## 3. V5 CSS owner

新增`app/styles/v5/team-secondary.css`，加载顺序为：

```text
team-review.css
→ team-secondary.css
→ task-overlay.css
```

文件按`/* Tools */`、`/* Knowledge */`、`/* Runs */`、`/* Content */`四个owner章节组织。

| Metric | Result |
|---|---:|
| Lines | 282 |
| Bytes | 6,731 |
| Rules | 37 |
| Selector entries | 39 |
| Declarations | 158 |
| Root-scoped selectors | 39/39（100%） |
| Bare selectors | 0 |
| `!important` | 0 |
| `:has()` | 0 |
| Route selectors | 0 |
| href selectors | 0 |
| New tokens | 0 |

## 4. Product and business contract

- `ToolsView.js` source diff：`NONE`。`SALES_ASSISTANT_URL && SALES_ASSISTANT_SIGNING_SECRET`、`canManageWorkflows`、`canViewManagement`、全部href、active/waiting project filter与configured warning保持不变。
- `KnowledgeView.js` source diff：`NONE`。`state.knowledge`、原始顺序、visibility/title/status、team/private语义与empty state保持不变。
- `RunsView.js` source diff：`NONE`。`state.runs`、顺序、`team-run-${run.id}`、task title lookup及两个fallback、summary与empty state保持不变。
- `ContentView.js`只给root section增加`team-content-boundary`。文案、DOM children、Link与`/?view=content`保持不变。
- `app/actions.js` diff：`NONE`；backend diff：`NONE`；database/Migration：`NONE`。
- 新Tool、Knowledge能力、Run能力、Content能力、role、permission、data、workflow：全部`NONE`。

## 5. Legacy retirement and retention

### Retired Team Tools ownership

| Legacy owner | Full rules retired | Selector arms retired | Declarations retired | Mixed arms mechanically split |
|---|---:|---:|---:|---:|
| `light-operating-system.css` | 4 | 5 | 14 | 1 |
| `company-pilot.css` | 5 | 7 | 10 | 2 |
| Total | 9 | 12 | 24 | 3 |

`.tool-shortcuts`、`.tool-shortcut`、`.tool-library-card`、`.tool-project-links`在这两个legacy owners中的Team Tools residue为0。Report、Delivery与其他mixed consumers没有被删除。

### Kept shared ownership

- `.tool-kicker`：`KEEP`。当前仍被Projects Delivery消费；只有未来consumer audit证明零consumer时才允许删除。
- `.knowledge-grid` / `.knowledge-card`：`KEEP`。当前仍服务Personal Knowledge；Phase 5.5建立Personal Knowledge V5 owner后重新审计。
- `.run-list` / `.run-card`：`KEEP`。当前仍服务Personal Runs；Phase 5.5建立Personal Runs V5 owner后重新审计。
- `.section-heading` / `.section-note` / `.button`：`KEEP`。它们仍是多页面foundational consumers；不预先承诺删除日期。

这里没有“新owner + 旧Team-only owner”永久并存；保留项都有实际非目标consumer。

## 6. Visual baseline and computed contracts

### Approved snapshot manifest

- Existing Tools updated：`tools-mobile-390.png`、`tools-desktop-1440.png`，intent=`TOOLS_UTILITY_LAUNCHER`。
- New Knowledge：390/1440两张，intent=`KNOWLEDGE_RESOURCE_INDEX`。
- New Runs：390/1440两张，intent=`RUN_EXECUTION_TRACE`。
- New Content：390一张，intent=`CONTENT_BOUNDARY_STATE`。
- Final PNG count：`59`；新增5张，更新2张。
- 其余既有52张PNG：`diff 0`。
- Review、Today、Projects、Task Drawer/Dialog：`diff 0`。
- Personal、Management、Settings、Login、Members、Integrations：`diff 0`。
- Snapshot noise：`NONE`。

Initial no-update run只出现批准范围内的10项失败：Tools 2张intentional PNG、新增5张无baseline页面、三档Team computed新增secondary keys。没有scope leak。

三份Team computed contract各增加`toolsWorkspace`、`toolShortcut`、`toolExternal`、`knowledgeRow`、`runRow`、`contentBoundary`的有限关键字段；既有`reviewWorkspace`、`reviewPrimary`、`reviewHistory`与全部Shell/Today/Projects/Overlay字段保持diff 0。最终仍为6份computed JSON contract。

## 7. Human visual review

已检查Tools 1440/390 before、after、diff；Knowledge 1440/390；Runs 1440/390；Content 390，并在真实1024 viewport逐页检查四个页面。

1. Tools第一眼像utility launcher：`YES`，destination与description形成连续扫描路径。
2. 六个shortcut不再是Card wall：`YES`，它们是divider-led rows。
3. Sales Assistant像external capability而非Hero：`YES`，只有克制边界，无gradient、shadow或AI glow。
4. 权限/配置状态清晰：`YES`，Owner与Member surface、not-configured warning及project entry保持原语义。
5. Knowledge像resource index：`YES`。
6. Visibility不像lifecycle status：`YES`，继续是plain visibility metadata。
7. Runs像execution trace：`YES`。
8. Run status克制：`YES`，390下没有扩张成整行banner。
9. Content一眼可理解产品边界：`YES`。
10. Content没有被做成“开发中页面”：`YES`，没有Coming Soon、Hero或虚构能力。
11. 四页属于同一Work OS：`YES`，共享type、spacing、divider和token纪律。
12. 四页没有长成同一种模板：`YES`，utility/resource/trace/boundary四种对象结构保持独立。

## 8. Regression verification

| Gate | Result |
|---|---|
| `npm test` | `138/138 PASS` |
| `npm run build` | `PASS` |
| `npm run test:browser` | `30/30 PASS` |
| Visual run #1 | `63 passed / 24 skipped`, diff 0 |
| Visual run #2 | `63 passed / 24 skipped`, diff 0 |
| PNG / computed | `59 / 6`, all PASS |
| 390 Task Drawer pointer click | `PASS` |
| pageerror / console error / ReferenceError | `0 / 0 / 0` |
| hydration `#418` recurrence | `0` |
| horizontal overflow（四页 × 三档） | `0` |

Browser新增三档secondary contract，覆盖Tools Owner/Member visibility、全部内部href与configured warning，Knowledge heading/title/visibility/status，Runs ID/status/task lookup/summary，以及Content copy/CTA/href。

## 9. Constitution closure

- GOAL COMPLETED：`YES`。
- SCOPE CREEP：`NONE`。
- BUSINESS SEMANTIC CHANGE：`NONE`。
- PRODUCT EXPANSION：`NONE`。
- DUPLICATE OWNERSHIP CREATED：`NO`。
- LEGACY RETIRED：9 full rules / 12 selector arms / 24 declarations，3 mixed arms split。
- LEGACY KEPT：只保留有Personal、Projects Delivery或foundational consumers的shared owners。
- NEW TECH DEBT：`NONE`。
- TEMPORARY LAYER：compatibility adapter 0；temporary component 0；feature flag 0；fallback 0；migration bridge 0。

Phase 5.4：`CLOSED`。不创建Phase 5.4D。

Team主产品surface（Shell、Today、Projects、Task Overlay、Review、Tools、Knowledge、Runs、Content）已完成当前V5迁移。Delivery internals继续作为已记录domain debt，不阻塞Team V5 main-surface closure。

Next：`Phase 5.5 Personal Workspace Visual Parity — READY / NOT STARTED`。

Main merge：`NOT EXECUTED`。Alibaba deploy：`NOT EXECUTED`。
