# Phase 5.6B — Management Evidence-Based Control Room Implementation Review

日期：2026-08-27

状态：`COMPLETE / PASS`

Branch：`codex/opc-visual-system-v5`

Base：`9c506aeff82964e5756f6fd2bf415f053be12ab7`

Implementation commit：`2e2d42ed1cd27c71cd57b1bd41801581c94510be`

## 1. Verdict

Management 已从等权 Dashboard Card Wall 收口为 `EVIDENCE-BASED MANAGEMENT CONTROL ROOM`。

页面继续遵守既有业务顺序和 authority：

> Observed Evidence > Derived Management Summary > AI Recommendation

Attention 是首要介入队列；Daily report 是 operating compliance strip；Growth 是 evidence reading rows；AI insights 是降权后的 annotation/recommendation layer；Metrics 是 scan rail；Risk 是 intervention category index；Project、Member、Candidate、Retrospective 与 Repeated Issues 保持各自业务含义和原对象下钻入口。

本轮没有新增 KPI、员工评分、排名、绩效结论、AI 自动执行或状态变更能力。Management 保持只读。

## 2. Product and authority freeze

- `app/management/[id]/page.js`：业务 diff `NONE`。
- `lib/management-dashboard.mjs`、`lib/insights.mjs`、backend、actions、permissions、database、Migration：`NONE`。
- Team、Personal、Settings、Auth 产品源码：`NONE`。
- Permission semantics：Owner、Admin、Boss、Direct Manager、ordinary Member 的服务端 authority 未修改。
- Business data、builder input、section data order、links、status computation：`UNCHANGED`。
- Temporary product layer：`NONE`；没有 feature flag、compat adapter、context 或 store。

`components/ManagementDashboard.js` 只增加/替换 bounded Management presentation hooks，并移除 Management 对 generic `.card`、`.dashboard-panel-heading`、`.panel-index` 与 `.growth-track-item` presentation hook 的依赖。没有 component split，也没有 generic Management card abstraction。

## 3. Preserved Management sections

按源码既有顺序保留：

1. Workspace identity / scope
2. Attention / intervention queue
3. Daily report compliance
4. Evidence-based growth
5. AI management insights
6. Execution metric scan
7. Risk categories
8. Project health
9. Project results
10. Member task scope
11. Candidate outputs / retrospectives
12. Repeated issues

所有 Attention、Risk、Project、Member、Candidate、workflow/review 下钻链接保持原 href 语义。Candidate output 仍明确为待人工验收的 proposed result；Retrospective 仍是已保存事实；Repeated Issues 仍是 deterministic derived pattern，不与 AI recommendation 混同。

## 4. Card Soup result

Audit baseline：`15 full-outline / 15 rounded / 1 shadow / depth 1`。

最终 deterministic populated fixture：

| Viewport | Visible candidates | Full outline | Rounded | Shadow | Max outlined nesting |
|---|---:|---:|---:|---:|---:|
| 390×844 | 28 | 5 | 5 | 0 | 1 |
| 1024×768 | 28 | 5 | 5 | 0 | 1 |
| 1440×900 | 28 | 5 | 5 | 0 | 1 |

保留的完整 boundary 只服务有明确业务对象边界的 project/candidate 等对象。Metric、risk group、growth evidence、AI insight 和 member summary 使用 divider、scan row、section rhythm 或轻量 surface，不再成为等权卡片墙。

## 5. Management CSS owner

新增唯一 owner：`app/styles/v5/management.css`。

| Metric | Result |
|---|---:|
| Physical lines (`wc -l`) | 858 |
| Bytes | 22,377 |
| Rules | 135 |
| Selector entries | 155 |
| Declarations | 430 |
| Root scoped | 155 / 155 = 100% |
| Bare selectors | 0 |
| `!important` | 0 |
| `:has()` | 0 |
| ID selectors | 0 |
| route/query/href selectors | 0 |
| New token definitions | 0 |
| Maximum specificity | `0,4,1` |

全部 selector 以 `.management-page` 为 root，只消费既有 `--v5-*` token。`app/layout.js` 仅增加该 owner import；没有 `management-primitives.css`、generic dashboard framework 或额外 CSS owner。

## 6. Legacy retirement

相对 base `9c506ae`：

| Legacy owner | Lines | Bytes | Rules | Selectors | Declarations | `!important` delta |
|---|---:|---:|---:|---:|---:|---:|
| `app/globals.css` | -321 | -6,792 | -67 | -82 | -172 | 0 |
| `app/styles/light-operating-system.css` | -87 | -1,871 | -19 | -35 | -33 | 0 |
| `app/styles/company-pilot.css` | 0 | 0 | 0 | 0 | 0 | 0 |
| `app/styles/work-os-ia-overrides.css` | 0 | 0 | 0 | 0 | 0 | 0 |

Management-specific legacy rules和mixed selector arms已精确退出，未按 broad token 或相似命名删除 shared foundation。

`dashboard-panel-heading` 与 `panel-index` 状态：`SPLIT`。Management 已完全退出这两个 bare presentation hook；Team Projects/Review、Personal Today 与 `DashboardPlanningBoard` 仍是真实源码消费者，且冻结的 V5 owner/legacy foundation仍承接其 presentation，所以不能在本轮全局删除。

`growth-track-item` 的 bare Light OS Management owner已退休；Team Review 保持自己的 root-scoped owner。

继续保留的 shared foundation：`workspace-shell`、section heading/note、button、form controls、dialog、empty state、status、focus、mobile navigation。它们没有复制进 `management.css`。

## 7. Browser and role contracts

新增三档 Management browser contract，保护：

- Owner 与 Admin 可进入；Boss authority 可见 workflow link。
- Direct Manager 只看到 direct-report scope，并可进入对应 review link。
- ordinary Member 由服务端拒绝，不以 UI hiding 代替 server authority。
- Attention、report compliance、Growth、AI insight、metric rail、Risk、Project health/results、Member scope、Candidate、Retrospective、Repeated Issues 均有可见主体。
- Attention 使用真实 pointer click 下钻 Team Projects。
- Management `.workspace-shell` 内 form count 为 0，保持 read-only。
- 三档 pageerror、console error、ReferenceError、supported React `#418` 与 horizontal overflow 均为 0。

Fixture 只增加 test-only role token 和 deterministic Management evidence rows，没有修改产品权限或生产数据语义；existing owner/member fixture output保持。

## 8. Visual and computed contracts

最终 snapshot inventory：`74 PNG / 6 computed JSON`。

更新 existing Management PNG：

- `management-dashboard-mobile-390.png`
- `management-dashboard-tablet-1024.png`
- `management-dashboard-desktop-1440.png`

Audit明确批准的 distinct populated state新增2张：

- `management-dashboard-populated-mobile-390.png`
- `management-dashboard-populated-desktop-1440.png`

Personal、Team、Settings、Auth/Login、Knowledge、Projects及所有其他 existing PNG：`diff 0`。

Computed file count保持6。三份 existing Personal/Management computed JSON把 `managementPanel` 改为真实 `.management-project` object，并只新增一个高价值 `managementMain` guard；没有新增 computed 文件或 micro-guard wall。

Targeted no-update首先只出现获批 Management existing PNG/computed diff和缺失的新 populated snapshot。完成人工review后只定向更新上述 Management target；两次完整只读复跑全部diff 0。

## 9. Human visual review

390、1024、1440均通过人工检查：

- 首屏先表达需要介入的 Attention，而不是装饰性 hero。
- Observed fact与derived summary明显高于AI recommendation。
- AI是浅层 annotation zone，不是hero或管理结论。
- Metrics是低装饰scan rail；Risk四组是category index，不是四张等权卡。
- Project真实对象仍有明确轻边界。
- Growth没有score、rank、grade或绩效颜色暗示。
- Proposed candidate明显低于accepted evidence authority。
- 整页保持高密度、可扫读，并属于同一Precision Work OS；没有复制Team/Personal页面模板。
- Mobile没有横向溢出。

Human review：`PASS`。

## 10. Verification

- `npm test`：`152/152 PASS`。
- `npm run build`：`PASS`。仅保留既有 `personal-secondary.css` autoprefixer mixed-support warning；不属于本轮变更。
- `npm run test:browser`：最终 clean full gate `93/93 PASS`。
- `npm run test:visual` #1：`78 passed / 39 skipped`，diff 0。
- `npm run test:visual` #2：`78 passed / 39 skipped`，diff 0。
- PNG：74；computed：6/6 PASS。
- Final supported React `#418`：0。
- Final pageerror / console error / ReferenceError：0。
- 390 / 1024 / 1440 horizontal overflow：0。

预收口运行曾分别在冻结的 Personal rapid-navigation surface捕获既有 intermittent React `#418`，并遇到一次浏览器 `ERR_NETWORK_IO_SUSPENDED`。本轮没有加入retry、sleep、错误suppression或Personal产品修改；清理残留browser/server进程后，同一canonical build fingerprint上的正式完整browser gate一次通过，随后两次完整visual也一次通过。该记录不改变仓库既有 `KNOWN NON-PRODUCT FRAMEWORK RELIABILITY DEBT` 分类。

## 11. Closure

- Phase 5.6：`IN PROGRESS`。
- Phase 5.6B Management：`COMPLETE / PASS`。
- Phase 5.6C Settings：`READY / NOT STARTED`。
- Phase 5.6D Auth：`NOT STARTED`。
- Migration：`NONE`。
- Main merge：`NOT EXECUTED`。
- Alibaba deploy：`NOT EXECUTED`。

本轮在5.6B停止，不开始Settings、Auth或Phase 5.7。
