# Phase 4.4A — Personal Knowledge Extraction Contract Audit

日期：2026-08-25

Branch：`codex/opc-role-work-loop-ui`

Base / audited HEAD：`a530a3b1129512eb4dc69e9917915e43ca24089d`

## Verdict

**PHASE 4.4A VERDICT: READY FOR EXTRACTION**

Personal `view=knowledge` 可以在 Phase 4.4B 机械移动到单一 Server Component。当前 Knowledge 虽然有 424 行和 9 个 unique direct Server Action，但全部属于同一个“知识采集 → 人工确认 → 蒸馏提案 → 原子应用”业务域；没有跨入 Projects、Today、Content 或 Runs 的无关职责，也没有必须改变写入语义、URL、DOM、CSS 才能移动的 blocker。

**RECOMMENDED PHASE 4.4B BOUNDARY:** 将 `app/page.js:516–939` 的完整 `<section id="knowledge" className="workspace-section">` 移入 `components/personal-workspace/PersonalKnowledgeView.js`。HomePage 保留 searchParams parsing/validation、workspace/data loading、routing fallback、active batch selection、locked-source/available-intake derivation和全部 direct href construction。

**NEW REQUIRED SHARED LEAVES: NONE**

**DIRECT ACTION CONTRACT:** `11` 个 direct action occurrence、`9` 个 unique actions；三次 `createOpcIntakeAction` 分别服务 local distill capture、question answer 和 review-footer capture，不能合并语义。详见第 6 节。

**PROPOSED PROPS CONTRACT:** `hidden`, `workspaceId`, `workspaceToolsProps`, `knowledge`, `navigation`, `counts`, `intakes`, `distillation`, `review`, `projects`, `knowledgeHrefs`。不得传 `searchParams`、完整 `state`、route builder 或 giant view model。

**PROPOSED HREF CONTRACT:** HomePage-owned `overview`, `distill`, `organize`, `chat`, `review.{questions,documents,intakes}`, `documentGroup.{review,draft,gaps}`, `documentByPath`。View 不 import/复制 `opcHref`。

**RUNTIME COVERAGE GAPS:** 当前 deterministic visual fixture 只覆盖 local、available、overview、零 intake/零 batch/零 review item 和 module inventory；organize/distill/review、workspaceId branch、unavailable、batch lifecycle、document/intake/question 写入面均未进入 runtime。Phase 4.4B 必须以静态 branch contract保护这些路径，不得为补 coverage 提交真实写操作。

本轮没有执行 extraction，也没有修改产品源码、测试、CSS、action、lib、fixture 或 snapshot。

## 1. Accurate render boundary

当前 `app/page.js` 为 `954` 行；准确边界为 `app/page.js:516–939`，共 `424` 行：

- root：`section#knowledge.workspace-section`；
- hidden：`currentView !== "knowledge"`；
- 起点：Knowledge heading 与 `WorkspaceTools`；
- 终点：review-mode Knowledge entry card 后的 root closing tag；
- 下一 sibling：`<PersonalRunsView />`，不属于 Knowledge。

该边界完整包含：

1. shared heading / back / Knowledge supplement entry；
2. overview；
3. local organize / distillation batch；
4. local distill capture；
5. review questions/documents/intakes；
6. batch confirm/promote；
7. workspace knowledge confirm/reject；
8. local question answer、document confirm/revise；
9. shared knowledge inventory；
10. review-mode Knowledge entry card和 local capture dialog；
11. unavailable warning。

TopNav、notice、Personal scope banner、backend/data reads和其他 Personal Views继续留在 HomePage。

## 2. Knowledge navigation state machine

### `knowledgeMode`

HomePage 当前 precedence：

1. 只要 `params.review` 为 truthy，mode = `review`；即使 review value 非法，mode 仍进入 review；
2. 否则 `params.knowledge === "organize"` → `organize`；
3. 否则 `params.knowledge === "distill"` → `distill`；
4. 其他值或无值 → `overview`。

因此合法 render modes 为 `overview / organize / distill / review`。Phase 4.4B 必须接收已经解析好的 `navigation.mode`，不得在 View 读取 `searchParams` 或改变上述 precedence。

### `reviewKind`

- 合法 query：`questions / documents / intakes`；
- 合法 `params.review` 直接采用；
- 非法/缺失时 fallback：有 questions → `questions`，否则有 documents → `documents`，否则 `intakes`。

### `documentGroup`

- 来源：`params.doc`；
- 合法值：`review / draft / gaps`；
- 非法/缺失 fallback：`review`；
- 只在 `reviewKind === "documents"` 时影响 visible items和 active filter。

`knowledgeMode`、`reviewKind`、`documentGroup` 都属于 routing-derived state，必须继续由 HomePage校验。

## 3. Workspace mode split

Knowledge 同时保存两套已经发布的语义，Phase 4.4B 不得合并：

| Surface | `workspaceId` 有值 | `workspaceId` 为空 |
|---|---|---|
| knowledge source | `indexWorkspaceKnowledge(workspaceId)`，workspace bundle 私有 knowledge items | `indexKnowledgeBase()`，本机 `OPC_KNOWLEDGE_ROOT` Markdown |
| supplement entry | `/chat/{workspaceId}` | `?view=knowledge&knowledge=distill` |
| overview “继续蒸馏” | `/chat/{workspaceId}` | local distill mode |
| organize | 不渲染 | local pending-directory / Codex proposal UI |
| distill capture | 不渲染 | `createOpcIntakeAction` local draft capture |
| review item kind | `workspace` draft items | questions/documents + local intake drafts |
| review write | `updateWorkspaceKnowledgeAction` confirm/reject workspace item | local intake/document actions |
| review footer | chat entry | local `+ 记录待蒸馏判断` dialog |
| document preview/confirm/revise | 不属于 workspace item branch | local safe document path only |

如果手工构造 `workspaceId + knowledge=organize/distill`，当前行为是显示 shared heading/inventory，但 local mode body因 `!workspaceId` 不渲染。现有产品链接不会生成这种组合；Phase 4.4B 仍需保持该行为，不设计新 fallback。

## 4. Derived data inventory and ownership

分类：A raw data；B routing-derived；C business-derived；D presentation-local；E href。

| Value | Category | Current source/use | Phase 4.4B ownership |
|---|---|---|---|
| `knowledge` | A | dashboard index result | HomePage读取，View接收 |
| `state.distillationBatches` | A | counts/batch locks | HomePage不传全量 state |
| `state.intakeDrafts` | A | pending/failed drafts | HomePage过滤后传 |
| `state.projects` / `activeProjects` | A/C | two capture project selects | 传 `projects.all/active` |
| `knowledgeMode` | B | query precedence | HomePage保留 |
| `reviewKind` | B | query validation + count fallback | HomePage保留 |
| `documentGroup` | B | query validation | HomePage保留 |
| `activeBatch` | B/C | exact `params.batch`，否则 first ready/failed | HomePage保留 |
| `knowledgeReviewCount` | C | TopNav、Today hero、Knowledge heading | HomePage保留并传 total |
| `pendingIntakeItems` | C | draft status pending/failed | HomePage保留 |
| `pendingProposalCount` | C | ready batches的 pending proposals | HomePage保留 numeric |
| `lockedDistillationSources` | C | running/ready source paths | HomePage保留，不传 Set |
| `availablePendingIntakes` | C | pending intake minus locked source | HomePage保留并传结果 |
| `reviewQuestionCount` / `reviewDocumentCount` | B/C | reviewKind fallback和 stats | HomePage保留并传 |
| `workspaceReviewCount` / `intakeReviewCount` | C | intake stats/branch | 可在 HomePage形成 counts prop |
| `documentReviewGroup(item)` | D | document group + reason class | 建议随 View机械移动为 View-local pure helper |
| `documentGroupCounts` | D | document filter counts | 建议在 View使用 local helper计算 |
| `visibleReviewItems` | D | validated reviewKind/docGroup后的 Knowledge-local filter | 建议在 View计算；只消费已验证 navigation，不读 URL |
| priority module sort | D | overview最少 document count | 随 JSX移动 |
| `knowledgeHrefs` | E | all Links | HomePage预计算 |

把 `documentReviewGroup`、`documentGroupCounts` 和 `visibleReviewItems` 一起移入 View，可以避免函数 prop、重复 helper或额外 shared 文件；View只基于 HomePage已验证的 navigation过滤，不会重新解释 URL。`availablePendingIntakes` 涉及 running/ready source lock，继续留 HomePage。

## 5. Shared leaf audit

| Existing leaf | Knowledge use | Decision |
|---|---|---|
| `WorkspaceTools` | heading search/notifications and action entries | direct import，原 props透传 |
| `FormDialog` | batch review、workspace item、question/document、local capture | direct import |
| `PendingSubmitButton` | long-running/write actions | direct import |
| `EmptyState` | no available intake / empty review category | direct import |

Knowledge root没有定义被其他 View调用的 component。`documentReviewGroup` 只在 `app/page.js` 的 Knowledge derived/render路径出现，可作为 `PersonalKnowledgeView` local helper；没有 reverse dependency或共享 consumer。

**Recommended option: Option A — one `PersonalKnowledgeView`.**

不要在 extraction 阶段拆 Overview/Organize/Distill/Review mode components。424 行是单一高风险业务域，不是多个无关领域；先建立 View boundary，后续仅在 feature touch 时按 mode拆。

## 6. Direct Server Action inventory

Knowledge root有 `11` 个 direct action occurrence、`9` 个 unique actions：

| Action | Occurrences | Branch | Inputs / submit | Success semantic | Failure semantic |
|---|---:|---|---|---|---|
| `applyOpcDistillationBatchAction` | 1 | local organize + activeBatch ready | `batchId`; per proposal `proposalId/decision/markdown/reason`; PendingSubmitButton | 原子应用/暂缓决定，刷新 knowledge/state；applied或reconciled notice | lib回滚 target、source move、changelog；action回到 batch并显示 apply-failed |
| `startOpcDistillationBatchAction` | 1 | local organize | checkbox `sourcePath`; PendingSubmitButton | 先建 running batch，再只生成 proposal；ready/failed notice | 生成失败保存 failed batch/error，不写正式知识；非法 source可抛错 |
| `createOpcIntakeAction` | 3 | local distill；question answer；local review footer | 三套字段见下方 | 写 `intakeDrafts` pending draft；不会直接写正式知识 | action无 catch，底层 validation/write error向上抛；正式知识不变 |
| `confirmKnowledgeDocumentsAction` | 1 | documents + draft + local + visible > 1 | checked `relativePath[]`; PendingSubmitButton | 批量把 draft Markdown frontmatter复核为 done并刷新 | commit rollback；documents-confirm-failed，所有原文保持 |
| `promoteAllOpcIntakesAction` | 1 | intakes + local + pending > 1 | hidden `intakeId[]`; PendingSubmitButton | 逐条写入真实待整理目录；all/partial notice | 每条内部记录 failed/error并回滚其文件/changelog；允许 partial |
| `promoteOpcIntakeAction` | 1 | each pending/failed intake；UI未加 `!workspaceId` | hidden `workspaceId/intakeId`; PendingSubmitButton | local单条进入待蒸馏目录，status promoted | local失败保存 status/error；workspaceId路径被底层显式拒绝并抛错 |
| `updateWorkspaceKnowledgeAction` | 1 | workspace item in intakes review | `workspaceId/itemId/content`; decision confirm/reject buttons | 更新 workspace bundle item为 confirmed/rejected并移出 pending IDs | 无 action-level catch；未成功则不跳 success route |
| `confirmKnowledgeDocumentAction` | 1 | local document item | `relativePath/documentGroup`; PendingSubmitButton | 原文 frontmatter reviewed/done并刷新 | 原文/CHANGELOG rollback；document-confirm-failed |
| `reviseKnowledgeDocumentAction` | 1 | local document item | `relativePath/documentGroup/instruction`; PendingSubmitButton | 按明确 instruction修改原文、校验、reviewed/done并刷新 | 无安全修改结果时不写回；document-revision-failed |

### Three `createOpcIntakeAction` contracts

1. Distill capture (`knowledgeMode === "distill" && !workspaceId`)：
   - `title` required；
   - `projectId` select，options仅 `activeProjects`；
   - `content` required，rows 7；
   - copy：`保存为待提交`；
   - 无 hidden `workspaceId`，明确进入 local state。

2. Question answer (`item.kind === "question"`)：
   - hidden `workspaceId`, `title=回答：{item.title}`, `source`, `sourcePath`, `kind=question_answer`, `returnReview=questions`；
   - `content` required，rows 6；
   - Pending copy：`提交回答，进入待确认`；
   - 回答只创建 pending intake，不直接修改问题文档或正式知识。

3. Review footer capture (`knowledgeMode === "review" && !workspaceId`)：
   - hidden `workspaceId`；
   - `title` required；
   - `projectId` options使用 `state.projects` 全集，不是 active-only；
   - `content` required，rows 5；
   - copy：`放入待蒸馏箱`。

Phase 4.4B 允许 View直接 import这 9 个 actions；禁止 wrapper、修改 `actions.js` 或合并三种 intake form。

## 7. Knowledge write boundary

| Operation | Immediate write target | Formal knowledge effect |
|---|---|---|
| save intake | OPC JSON `intakeDrafts`, status pending | NONE |
| promote intake | local `10_原始素材收件箱/待整理` Markdown + changelog + refreshed index | 仍是 low-evidence draft，不是 confirmed fact |
| confirm document(s) | existing local Markdown frontmatter + changelog | 正式 source文档完成人工复核 |
| revise document | existing local Markdown content/frontmatter + changelog | 只在生成/定位/校验成功后写回 |
| start distillation | OPC batch state + Codex proposal | NONE；proposal不是正式知识 |
| apply distillation | formal module target + source archive + changelog + state | selected proposal原子应用；失败整体回滚 |
| update workspace knowledge | workspace bundle knowledge item | confirm/reject当前 workspace私有知识，不触碰 Vanya local root |

这七条边界是 Phase 4.4B 的业务冻结线。尤其不得把 question answer、start batch或 Codex proposal误写成“已进入正式知识”。

## 8. Overview contract

Overview (`knowledge.available && mode === overview`) 显示：

1. `待提交` = `pendingIntakeItems.length`；
2. `待蒸馏` = `knowledge.pendingCount`；
3. `待确认提案` = ready batches中 decision pending proposal总数；
4. `当前优先补充` = `knowledge.moduleCounts` 按 count升序的第一项 label，空为“暂无”；
5. `知识总览与行动提醒` card。

Actions：

- `处理待确认` → review questions，保留 workspace query；
- `继续蒸馏` → workspace chat或 local distill；
- `开始本轮整理` → 仅 local organize。

所有 count、copy、条件和 href必须保持。

## 9. Organize / batch contract

Organize只在 local + available渲染。`activeBatch`选择顺序：

1. exact `params.batch` match，不限制 status；
2. fallback first status `ready` or `failed`。

底层实际 batch status包括 `running / ready / failed / completed`；显式 batch query可显示任一实际 status。UI only在 `ready` 时显示 apply form；failed显示 error；其他状态只显示原 status文本。

Proposal source contract：`id`, `operation(create/update)`, `evidenceLevel`, `targetPath`, `summary`, `sourcePath`, `decision`, `markdown`, `reason`。Form field顺序为 batchId → per proposal proposalId → decision → markdown → reason。

`availablePendingIntakes` 必须继续由 HomePage使用 running/ready `sourcePaths` lock计算。View只 render可选来源，不重算锁。

## 10. Distill capture and intake review

Distill capture只在 local显示，写 pending draft。`activeProjects` options、placeholder、required、default empty project和 copy全部冻结。

Pending intake review：

- 数据 = state drafts status `pending` or `failed`；
- failed badge = `提交失败`，其他 = `待提交`；
- 单条 promote保留 workspaceId/intakeId hidden fields；
- batch仅 `reviewKind=intakes && !workspaceId && pendingIntakeItems.length > 1`；
- batch preview最多 6 条，并显示剩余数量；
- permission error regex固定为 `EPERM|EACCES|operation not permitted|permission denied`，命中后显示“当前珠峰 AI Work OS 服务没有知识库写权限，请从正常本机终端启动后重试。”。

现有单条 promote UI没有 `!workspaceId` 条件，但底层 `promoteIntakeDraft(..., workspaceId)` 明确拒绝非空 workspaceId。正常 workspace knowledge flow不产生这种 local intake；这是未有 runtime fixture的既有 latent mismatch，不是 extraction blocker。Phase 4.4B 必须原样保留，不得借机械搬迁顺手修正；如需改变，应单独立项确认产品语义。

不得删掉该错误映射或把 failed draft当作已写入。

## 11. Review contract

### Questions

- collection：`knowledgeReviewItems` kind `question`；
- FormDialog显示来源 path和回答指导；
- hidden question-answer contract见第 6 节；
- submit后进入 pending intake，`returnReview=questions` 回到原 filter；
- 不直接改正式知识。

### Documents

- collection：kind `document`，再由 `documentReviewGroup` 分到 review/draft/gaps；
- grouping：reason `证据不足/待回答` → gaps；status draft或reason `草稿待确认` → draft；其他 → review；
- document preview href：`/knowledge/document?path={encodeURIComponent(relativePath)}`，`target=_blank`, `rel=noreferrer`；
- confirm和revise是两条独立 form，relativePath/documentGroup顺序保持；
- revise instruction required，无法明确定位不写回；
- batch confirm仅 local draft group、visible > 1，默认勾选当前 group全部文档。

### Intakes

- `intakeReviewCount = pendingIntakeItems + workspace draft review items`；
- local显示 pending/failed draft promote流程；
- workspace item显示 content textarea与 confirm/reject；
- local无 item时显示三阶段 empty guide；workspace copy保持“当前工作台的私有知识”；
- 非-intakes空 category使用 `EmptyState`。

### Review footer

Review mode始终显示 Knowledge entry card：workspace跳 chat；local跳 questions并提供 `+ 记录待蒸馏判断` FormDialog。该 footer属于 Knowledge root，不能遗漏。

## 12. Href contract

Knowledge root有 `18` 个 source-level `Link` occurrence。推荐 HomePage预计算：

```js
knowledgeHrefs = {
  overview,
  distill,
  organize,
  chat,
  review: { questions, documents, intakes },
  documentGroup: { review, draft, gaps },
  documentByPath,
};
```

规则：

- `overview` 保留当前 workspace query；local时自然为 `/?view=knowledge`；
- `distill/organize` 只生成 local URL；
- `chat` 只在 workspaceId存在时为 `/chat/{workspaceId}`；
- review family保留 workspace query；
- documentGroup family固定 review=documents并附加 exact doc；
- `documentByPath` 由当前 document review items生成有限 map，value保留 `encodeURIComponent`；不传 builder function。

禁止复制/移动 `opcHref`、传 route function、建立 KnowledgeRouter或全站 href registry。

## 13. Proposed props contract

推荐：

```js
export function PersonalKnowledgeView({
  hidden,
  workspaceId,
  workspaceToolsProps,
  knowledge,
  navigation,
  counts,
  intakes,
  distillation,
  review,
  projects,
  knowledgeHrefs,
})
```

Suggested shapes：

```js
navigation = { mode, reviewKind, documentGroup };

counts = {
  knowledgeReview,
  pendingProposals,
  reviewQuestions,
  reviewDocuments,
  intakeReview,
};

intakes = {
  pending,
  availableForDistillation,
};

distillation = { activeBatch };

review = { items };

projects = { all, active };
```

View可用 local `documentReviewGroup` 从 `review.items + navigation` 计算 visible items和 document-group counts。不要传 `state`, `params`, `dashboard`, `everything`, `pageContext` 或 generic view model。

## 14. Static DOM / form contract

完整 Knowledge root source contract：

| Metric | Count |
|---|---:|
| top-level root | 1 |
| lowercase/native openings | 230 |
| className attrs | 114 |
| Link occurrences | 18 |
| form openings / action occurrences | 11 / 11 |
| unique direct actions | 9 |
| hidden input occurrences | 18 |
| checkbox occurrences | 2 |
| textarea occurrences | 6 |
| select occurrences | 3 |
| details / summary | 1 / 1 |
| FormDialog occurrences | 5 |
| PendingSubmitButton occurrences | 8 |
| EmptyState occurrences | 2 |
| aria attrs | 3 |

Branch-local source occurrence matrix（不展开 `.map()` runtime cardinality）：

| Region | Native | className | Link | Forms | Hidden | Checkbox | Textarea | Select | Dialog | Pending | Empty | aria |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| shared heading/root | 6 | 6 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| overview | 24 | 14 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| organize | 39 | 19 | 1 | 2 | 2 | 1 | 1 | 1 | 0 | 2 | 1 | 0 |
| distill | 12 | 5 | 0 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 |
| review + review footer/unavailable | 139 | 66 | 11 | 8 | 16 | 1 | 4 | 1 | 5 | 6 | 1 | 2 |
| shared inventory | 10 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |

Phase 4.4B 必须逐序列比对 action、form field name、hidden value、copy、href、target/rel、aria和 DOM order；dynamic map只比较 source occurrence和 map condition，不伪造固定 runtime item数。

## 15. Current runtime coverage

Personal Knowledge visual baseline运行在 `390×844` 和 `1440×900`，URL固定为 `/?view=knowledge`。Fixture真实状态：

- `knowledgeMode=overview`；
- local `workspaceId=""`；
- `knowledge.available=true`；
- 1 个 confirmed/high document；
- 8 个 module count cards；
- pending intake `0`；
- distillation batch `0`；
- review item `0`；
- pending proposal `0`。

当前测试显式断言仅 `#knowledge` 可见，然后做 screenshot；因此真正保护的是 shared heading、overview 4-card grid、overview actions、inventory和 local overview href的视觉结果。它不代表四个 mode全覆盖。

未覆盖：

- workspaceId/chat/workspace update；
- unavailable error；
- organize empty/ready/failed/running/completed；
- proposal apply；
- distill capture；
- questions answer；
- documents review/draft/gaps；
- batch document confirm；
- intake batch/single failed error；
- document confirm/revise/preview dialog；
- review empty guide和 footer dialog interaction。

## 16. Phase 4.4B static and interaction strategy

### Static protection

对未进入 fixture 的 branch，以 Phase 4.4A source contract做搬迁前后归一化 comparison：

- condition sequence；
- action sequence和 occurrence；
- form/input/hidden names与 values；
- required/defaultValue/placeholder；
- Pending/button copy；
- href/target/rel；
- workspaceId/local conditions；
- DOM/className/aria order。

不要新增 lifecycle snapshot、修改 fixture业务状态、连接真实知识库或提交任何 form。

### Minimal read-only runtime assertions

Phase 4.4B 可在现有 Personal Knowledge 390/1440 case中增加：

1. heading `知识与 AI`；
2. `.knowledge-overview`、4 个 action cards和 `.knowledge-inventory`；
3. WorkspaceTools visible actions；
4. `知识补充/处理待确认/继续蒸馏/开始本轮整理` exact href；
5. 可额外导航 `review=intakes`，验证空 guide和三个 review filter href；
6. 真实 click打开/关闭 `+ 记录待蒸馏判断` dialog，但不填写、不提交；
7. screenshot仍在原 overview时点，不更新既有 baseline。

## 17. Knowledge source-of-truth safety

Visual server明确设置：

- `OPC_DATA_BACKEND=json`；
- `OPC_DATA_DIR=tests/visual/fixtures/personal`；
- `OPC_KNOWLEDGE_ROOT=tests/visual/fixtures/personal/knowledge-base`；
- `OPC_PROJECT_ROOT` 同一 deterministic fixture root。

Fixture只有测试专用 workspace JSON和一份 confirmed knowledge Markdown，不连接生产账号、真实 Supabase或 Vanya真实个人知识库。现有 Knowledge visual case不提交 action；本轮复跑前后 fixture和 tracked snapshot均无 Git diff。

Phase 4.4B 仍只能执行 open/close/href assertions。任何 confirm/promote/revise/apply/start/create都属于写操作，禁止在 browser/visual acceptance中触发。

## 18. Risk matrix

| Surface | Risk | Reason |
|---|---|---|
| overview | LOW | read-only counts/links；当前有 visual baseline |
| organize shell/source selection | HIGH | locked sources与batch routing未有 runtime coverage |
| distill capture | MEDIUM | 只写 pending draft，但字段/active-project contract需保持 |
| review dispatcher | HIGH | questions/documents/intakes三路和 nested document groups |
| batch apply | HIGH | formal knowledge + source move + changelog原子事务 |
| document confirm | HIGH | 直接修改 local source frontmatter |
| document revise | HIGH | 生成、定位、校验、回滚后才允许写回 |
| question answer | HIGH | 必须停在 pending intake，不能直接正式化 |
| intake promote | HIGH | 从 JSON draft跨入真实待整理目录，存在 partial/permission errors |
| workspace update | HIGH | 独立 workspace confirm/reject语义，与 local root不同 |
| href routing | MEDIUM | 18 个 occurrences，但可由有限 HomePage map覆盖 |
| workspaceId/local split | HIGH | 两套 source-of-truth和 action权限不能合并 |

`BLOCKER: 0`。High表示 Phase 4.4B 必须机械比对，不表示应先重构或拆多个 mode component。

## 19. Minimal Phase 4.4B change set

推荐只修改：

1. `app/page.js`；
2. 新增 `components/personal-workspace/PersonalKnowledgeView.js`；
3. `tests/visual/visual-baseline.visual.spec.mjs`（只增加 read-only assertions）；
4. `docs/PHASE4_PERSONAL_ARCHITECTURE_PLAN.md`；
5. `docs/CODEX_RESULT.md`。

不需要新增 shared leaf、Context、barrel、router、test fixture或 snapshot。不得修改 `app/actions.js`、`lib`、CSS、database、Migration或其他 Personal Views。

## 20. Verification and freeze proof

- `npm test`: `117/117 PASS`。
- `npm run build`: `PASS`。
- `npm run test:browser`: `15/15 PASS`；390/1024/1440和 Task Drawer真实 pointer click保持通过。
- `npm run test:visual`: final deterministic run `42 passed / 12 skipped`；38 PNG + 6 computed contracts全部匹配，snapshot update `NONE`。
- Runtime guards：pageerror `0`；console error `0`；ReferenceError `0`；horizontal overflow `0`。
- 初次 isolated visual复跑未链接 baseline `.env.local`，仅 Integrations 390/1440因配置状态卡片减少而 diff；Personal Knowledge两档已匹配。没有接受差异；临时只读链接同一环境后全量复跑通过，环境链接未提交。
- Date portability：使用未提交的 process-level `2026-08-24` deterministic clock完成只读验证；这是 `KNOWN TEST PORTABILITY DEBT`，本轮没有修 harness或 production date。
- CSS hashes保持 Phase 4.3B：globals `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；foundation `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；Light OS `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；Company Pilot `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；IA overrides `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`。

## 21. Stop condition

Phase 4.4A 范围内 blocker为 `0`，可以批准独立 Phase 4.4B。但本报告不授权自动执行 extraction；Phase 4.4B 必须单独批准，并在 complete static comparison与四道门禁全绿后停止。
