# Phase 5.2B — Team Today Command Center Implementation Review

日期：2026-08-25

Branch：`codex/opc-visual-system-v5`

Base：`0c767d5183badf516553944b83fceac215ef75e5`

Implementation commit：`a1289107edd3ceb355056baf4ea84a31647b2ab9`

## Verdict

`PASS / TODAY COMMAND CENTER READY`

本轮只迁移Team Today presentation ownership。`TodayView.js`内容SHA在迁移前后均为`24bea0f14ed194f84ae82dc7d7ad491dca0e92b6`；产品JSX、DOM、文案、action/formAction、field、hidden value、href、permission、Top 3与Daily Plan业务逻辑均未修改。

## V5 owner

新增`app/styles/v5/team-today.css`并在`app/layout.js`的`team-shell.css`之后加载：

- 620 lines；100 rules；132 selector entries；283 declarations。
- root scoped：132/132，100%。
- bare selector：0；`!important`：0；`:has()`：0；route/href selector：0。
- 新token：0；全部使用现有`--v5-*`token。

这不是EOF override：Globals、Light OS与IA中已由V5完整接管的current Today/Plan/Routine owner在同一implementation commit退役，V5文件只有`.team-workspace-app`bounded winner；shared primitives、Drawer/Dialog与historical dead Today selector继续保留。

Legacy retirement：

| Source | Rules | Selector entries | Declarations |
|---|---:|---:|---:|
| `app/globals.css` | 79 | 113 | 205 |
| `light-operating-system.css` | 3 | 3 | 7 |
| `work-os-ia-overrides.css` | 10 | 17 | 26 |
| Total | 92 | 133 | 238 |

## Presentation result

- Page identity保持plain；日期与“我的范围”都是secondary metadata。
- Plan Status成为flat operating bar；submitted collapsed state不再是structural Card。
- Top 3保留唯一primary canvas边界，1440为856px主列；Quick Capture固定280px并以subtle utility surface降权。
- Task rows使用divider、small priority marker与唯一真实status surface；type与scope均为plain metadata。
- Task Map数字是不可交互metadata，无tab affordance；group保持heading + rows。
- Waiting/Collaboration使用正常正文权重；AI Evidence改为tertiary annotation，低于operational state。
- Results成为divider-led evidence footer。

390顺序保持Header → Plan → Top 3 → Quick → Map → Attention → Results；1024保持Top 3先于Quick的单列；1440保持1160px canvas与856/280 primary composition。三档horizontal overflow均为0。

## Card Soup

使用Phase 5.2A相同口径，Today body不计form control、task row divider、focus ring与Drawer：

| Viewport | Submitted closed before → after | Plan open before → after | Shadow | Pill-like before → after |
|---|---|---|---:|---|
| 1440 | `6/6 → 2/2` | `7/7 → 3/3` | 0 | `3 → 1` |
| 1024 | `6/6 → 2/2` | `7/7 → 3/3` | 0 | `3 → 1` |
| 390 | `6/6 → 2/2` | `7/7 → 3/3` | 0 | `2 → 1` |

保留的两个submitted structural surfaces是Top 3 primary canvas与Quick Capture utility；Plan open时仅增加Daily Plan conditional workflow surface。

## Human visual review

已实际查看1440、1024、390的before、after与diff：第一眼先看到Plan state与Top 3；Top 3明显主导；Quick是utility；Plan清楚但不霸屏；Task Map像工作列表而非tabs；Waiting高于AI Evidence；Results自然收尾；Card Soup明显下降；页面更安静但仍保持工作密度；绿色只用于accent/status/action；390已形成mobile Work OS顺序而不是桌面硬stack。

## Snapshot and computed contracts

Initial no-update full visual：`35 passed / 12 skipped / 7 failed`。失败严格为3张Today direct、3份Team computed，以及desktop Drawer backdrop；31张untouched PNG全部通过。

Intentional update：

- `TODAY_COMMAND_CENTER`：Today 390/1024/1440共3张。
- `TODAY_BACKDROP_ONLY`：desktop Task Drawer 1张；Drawer panel本体无变化。
- Result Dialog snapshot：0张更新。
- Team computed JSON：3份，增加Page Header、Plan Status/Detail、Primary Grid、Focus、Quick、Task Row、Map、Attention、Results有限guards，并补充Drawer/Dialog panel background/padding/radius guards。

Frozen computed values：`workspaceShell`、`workspaceNav`、`navLinks`、`primaryButton`、`ghostButton`、Drawer/Dialog既有字段、Project card/container全部diff 0。Projects/Review/Tools与全部non-Team PNG diff 0。

## Hydration #418 investigation

完整visual中再次捕获到既有Personal hydration `#418`，涉及Personal Today与Personal `?view=projects&create=task`，跨390/1024/1440且从未出现在Team Today。Trace与production fixture循环定位到visual helper直接改写已有`input[type=date]` value：完整归一化约第11次可复现；拆分验证中style injection 80/80、text normalization 80/80稳定，date input mutation在第72次复现。

Phase 5.0.5已经用repository Date Proxy与fixture date固定视觉时间，这段DOM input改写既重复又会与React hydration竞争。因此只删除测试层date input mutation；未增加retry、sleep或错误豁免，pageerror/console guard继续原样生效。删除后full visual连续两次`42 passed / 12 skipped`，全部snapshot diff 0。

## Verification

- `npm test`：126/126 PASS。
- `npm run build`：PASS。
- `npm run test:browser`：15/15 PASS；390真实Task Row → Drawer →“提交工作结果”→ Result Dialog pointer flow PASS。
- Visual run #1：42 passed / 12 skipped。
- Visual run #2：42 passed / 12 skipped。
- Computed contracts：6/6 PASS。
- pageerror / console error / ReferenceError：0。
- horizontal overflow 390/1024/1440：0。

## Remaining debt / stop point

Deterministic fixture只覆盖submitted Daily Plan；其他七个state继续由static action/field contract保护，未虚报runtime visual coverage。Drawer/Dialog redesign、Projects migration、shared primitives与historical dead Today selectors仍留给后续批准阶段。

Phase 5.3未开始；main未merge；阿里云未部署。
