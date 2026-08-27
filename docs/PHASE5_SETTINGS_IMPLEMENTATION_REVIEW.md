# Phase 5.6C — Settings / Configuration Workbench V5 Implementation Review

日期：2026-08-27

分支：`codex/opc-visual-system-v5`

基线：`9416c021679449a4855b9730d3b1a9c12c2bce6b`

Implementation commit：`e8d4797e5cc9ee08fa8c2a945170ec053e9d8e61`

结论：`COMPLETE / PASS`

## 1. Scope and product contract

本轮把四个 Settings surface 收口为同一个 `CONFIGURATION WORKBENCH`，但保留四种不同任务语法：

- Members：`PEOPLE / ROLE ADMINISTRATION`。
- Workflows：`RULE CONFIGURATION`。
- Integrations：`CONNECTION TRUTH + CONFIGURATION`。
- Workspaces：`LOCAL WORKSPACE LIFECYCLE ADMINISTRATION`。

四个 `<main>` 仅增加 `.settings-page` 语义 root；原有 `account-settings-shell`、`members-settings-shell`、`settings-workflow-shell`、`workspace-settings-shell` 均保留。DOM 顺序、字段名、hidden values、form/action wiring、权限判断、redirect、连接状态语义、默认工作台保护和 destructive action contract 未改变。未修改 Server Action、backend、数据库、Migration、Team、Personal、Management 或 Auth。

## 2. Presentation owner

新增唯一 owner：`app/styles/v5/settings.css`。

| Metric | Result |
|---|---:|
| Lines | 933 |
| Bytes | 22,638 |
| Rules | 146 |
| Selector entries | 197 |
| Declarations | 424 |
| Root scoped | 197/197 (100%) |
| Max specificity | `0,4,0` |
| Max selector | `.settings-page .ai-provider-settings .stack-form > .button` |
| Bare selectors | 0 |
| `!important` | 0 |
| `:has()` | 0 |
| ID selectors | 0 |
| route/query/href selectors | 0 |
| New tokens | 0 |

`settings.css` 直接使用既有 `--v5-*` token，没有创建第二套 token、generic Settings framework、Context、store、compatibility layer 或 adapter。

## 3. Card-soup result

数值格式为 `full outline / rounded / shadow / max outlined nesting`。三档 viewport 结果一致。

| Surface | Before 390 / 1024 / 1440 | After 390 / 1024 / 1440 |
|---|---|---|
| Members | `2 / 2 / 0 / 1` | `2 / 2 / 0 / 1` |
| Workflows | `0 / 0 / 0 / 0` | `0 / 0 / 0 / 0` |
| Integrations | `8 / 8 / 0 / 1` | `2 / 2 / 0 / 1` |
| Workspaces | `3 / 3 / 0 / 1` | `3 / 3 / 0 / 1` |

Members 的两条 outline 是真实 member objects；Workflows 保持 divider/native-details rule configuration；Integrations 从 status card wall 降为两个真实 configuration boundaries；Workspaces 保持 default/active/archived lifecycle objects。最大 outlined nesting 为 1。

## 4. Connection, permission, and destructive truth

- Integrations 明确保持 `configured != online`：凭据齐全仍显示“未在线验收”，没有把配置完成误报为在线。
- Owner/Admin/Member surface 继续由现有权限条件决定；Boss 可进入 Workflows，direct manager 被服务端拒绝。
- service-role 缺失时 Members 明确显示服务器能力缺失，创建按钮 disabled；没有 UI 假成功。
- 默认 Personal workspace 不出现 rename/archive/delete form。
- active/archived local workspace 保持原 lifecycle action；危险 disclosure 通过真实 pointer click 打开，必须输入目标 workspace 名称，测试未执行 destructive submit。
- UI visibility 不替代 Server Action、RLS 或 RPC authority。

## 5. Legacy retirement

相对 `9416c02`：

| Owner | Rules | Selectors | Declarations | `!important` |
|---|---:|---:|---:|---:|
| Globals | `607 → 551` (-56) | `733 → 660` (-73) | `1964 → 1816` (-148) | `4 → 4` (0) |
| Light OS | `97 → 84` (-13) | `124 → 109` (-15) | `245 → 214` (-31) | `5 → 5` (0) |
| Company Pilot | `22 → 22` (0) | `28 → 28` (0) | `48 → 48` (0) | `0 → 0` (0) |
| IA | `34 → 3` (-31) | `44 → 3` (-41) | `63 → 5` (-58) | `0 → 0` (0) |

仅退休已被 `.settings-page` owner 接管的 Settings-exclusive rules/selector arms。shared foundation 的 shell、button、form、dialog、status、section typography 和 mobile navigation 仍服务其他真实 consumer，继续保留。

## 6. Regression protection and visual evidence

新增一个 Settings V5 static contract test，以及一个三档 browser contract。Browser 覆盖：

- Members Owner/Admin/Member 权限面、组织 dialog、role/business role controls、移出团队 disclosure。
- service-role unavailable 状态。
- Workflows 已有/新建 native details pointer interaction、字段入口、Boss/manager authority。
- Integrations connection truth、Workspace/Department dialogs、AI provider visibility。
- Local Workspaces default protection、active/archive lifecycle、danger disclosure。
- Card-soup limit、pageerror、console error、ReferenceError 和 horizontal overflow。

Visual baseline：

- 定向更新 6 张 existing Settings PNG：Members、Workflows、Integrations 的 390/1440。
- 新增 4 张 PNG：Workflow 1024、Workspaces 390/1440、Workspaces danger 390。
- 最终总量：78 PNG / 6 computed contracts。
- Computed contract 文件未修改；现有 6/6 全部继续 PASS。
- Management、Team、Personal、Auth baseline 全部 diff 0。
- 更新后 Settings 专项只读复跑：10 PASS / 8 SKIP，diff 0。
- Full visual run #1：82 PASS / 44 SKIP，diff 0。
- Full visual run #2：82 PASS / 44 SKIP，diff 0。

## 7. Human review

Audit 要求的 Settings 390/1024/1440 状态已人工检查；Workspaces danger 390 还通过 Playwright CLI 真实 pointer click 检查。

1. 四页属于同一 Configuration Workbench：PASS。
2. 四种任务仍明显不同：PASS。
3. Members 是 People/Role Administration，不是 HR performance：PASS。
4. Workflows 是 Rule Configuration，不是大表单卡墙：PASS。
5. Binding status 的视觉 authority 低于规则本身：PASS。
6. Integrations 明确区分 configured 与 online：PASS。
7. Integrations status card wall 已消除：PASS。
8. Workspaces 明确为 local lifecycle：PASS。
9. Danger action 明确但未常态警报化：PASS。
10. Owner/Admin/Member 差异正确：PASS。
11. Mobile 无 horizontal overflow：PASS。
12. 与 Management/Team/Personal 同属 Precision Work OS：PASS。

## 8. Final verification

- `npm test`：153/153 PASS。
- `npm run build`：PASS；仅有冻结范围内既有 `personal-secondary.css` autoprefixer warning。
- `npm run test:browser`：96/96 PASS。
- `npm run test:visual` run #1：82 PASS / 44 SKIP，diff 0。
- `npm run test:visual` run #2：82 PASS / 44 SKIP，diff 0。
- Supported hydration #418：0。
- Runtime/pageerror/console error/ReferenceError：0。
- Horizontal overflow：0。
- Migration：`NOT APPLICABLE`。
- Temporary product layer：0。

## 9. Closure

Phase 5.6 remains `IN PROGRESS`。Phase 5.6B Management=`COMPLETE / PASS`；Phase 5.6C Settings=`COMPLETE / PASS`；Phase 5.6D Auth=`READY / NOT STARTED`。Settings is now frozen for 5.6D except for a release blocker.

Main merge：`NOT EXECUTED`。

Alibaba deployment：`NOT EXECUTED`。
