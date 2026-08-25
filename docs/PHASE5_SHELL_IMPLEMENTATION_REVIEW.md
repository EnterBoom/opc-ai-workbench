# Phase 5.1B — V5 Foundations + Team Shell Implementation Review

日期：2026-08-25

状态：`PASS / APP CHROME READY`

Branch：`codex/opc-visual-system-v5`

Base：`6b2b6054b40141f84e1f12b722a22628e9d40e75`

Implementation：`288c3627f440be6dc9e6767a0ddf4f9e9e697634`

Primary direction：`Precision Work OS`

## 1. Scope and stop point

本轮建立V5 semantic token foundation，并只迁移正常Team Workspace的App Shell、Navigation、Scope context与WorkspaceTools chrome。唯一JSX变化是正常`TeamWorkspace` root新增`team-workspace-app`；`TeamWorkspaceUnavailable`、DOM层级、元素顺序、文案、href、aria、权限、route与业务行为均未改变。

Today、Projects、Review、Tools body，global Button/Form/Card，Task Drawer与Dialog本体全部冻结。未修改Personal、Management、Settings、Members、Integrations、Login、actions、backend、database、Supabase、Migration、IA overrides、Company Pilot、Foundation或dependency。终点是`APP CHROME READY`，不是Today redesign；Phase 5.2未开始。

## 2. Before → after

### 1440 desktop

| Metric | Before | After |
|---|---:|---:|
| Sidebar | 224px fixed | 224px fixed, subtle rail + 1px right divider |
| Main canvas | 1168px / max 1280 | 1168px / max 1280 |
| Rail-to-canvas gutter | 24px | 24px |
| Main padding | 28px 0 72px | 32px 0 72px |
| Nav row | 46px | 44px minimum; 4px group gap |
| Scope full-border container | 1 | 0 |
| Scope structural radius | 9px | 0 |
| WorkspaceTools | scope row right, bordered utility controls | same shell position, transparent tertiary controls |

### 1024 compact desktop/tablet

| Metric | Before | After |
|---|---:|---:|
| Sidebar | 224px fixed | 224px fixed, subtle rail + 1px right divider |
| Main canvas | 764px / max 1280 | 764px / max 1280 |
| Rail-to-canvas gutter | 16px | 16px |
| Main padding | 28px 0 72px | 24px 0 64px |
| Nav row | 46px | 44px minimum; 4px group gap |
| Scope full-border container | 1 | 0 |
| Scope structural radius | 9px | 0 |
| WorkspaceTools | scope row right | same position, lower visual weight |

1024仍是persistent sidebar与生产密度canvas，没有被转成mobile navigation，也没有horizontal overflow。

### 390 mobile

| Metric | Before | After |
|---|---:|---:|
| Bottom nav | 72px fixed | 72px + `env(safe-area-inset-bottom)` fixed |
| Visible columns | 5 + one zero-width legacy track | exact 5 equal columns |
| Canvas gutter | 14px | 16px |
| Main padding | 16px 14px 30px | 20px 16px 32px |
| Nav row | 58px | 58px; 2px gap |
| App bottom safety | legacy body 76px | root `84px + safe area` |
| Scope / tools | stacked bordered context + utility row | flat context rail + full-width utility row |

Mobile没有desktop brand rail、横向导航或多行nav；Today Task Drawer的真实pointer click继续可用。

## 3. V5 token foundation

`app/styles/v5/tokens.css`包含1个`:root` rule、57个declaration，全部为新`--v5-*`变量。它定义Surface、Text、Border、Accent、Status、4–48px spacing、5个radius role、8个type role、popover/overlay shadow与140/180ms motion。没有覆盖`--bg`、`--panel`、`--ink`、`--accent`、`--line`等legacy token。

5.1B只消费Shell所需token；定义但未消费的business status、H1/H2/Card/Overlay roles留给对应后续phase，不为“用上token”扩大迁移。

## 4. Selector ownership

`app/styles/v5/team-shell.css`：

- 433 lines / 10,795 bytes。
- 59 rule nodes / 64 selector entries / 234 declarations。
- root-scoped selector：64 / 64，`100%`。
- bare Team Shell selector：`0`。
- `!important`：`0`。
- `:has()`、route/href selector：`0`。

加载顺序为既有Foundation → Globals → Light OS → Company Pilot → IA，然后`v5/tokens.css` → `v5/team-shell.css`。最后加载本身不是ownership依据；每个Team rule都从唯一`.team-workspace-app`root开始。

旧`.workspace-nav/.workspace-shell/.nav-link/.scope-banner/.workspace-tools`shared rules继续服务未迁移的Personal、Management与Settings。Team通过更窄semantic root取得V5 winner，因此当前是bounded compatibility bridge，不是新的global EOF override stratum。等其他surface迁移后，shared legacy owner才具备安全retirement条件。

## 5. Legacy retirement

经Phase 5.1A确认并在同一implementation commit退役：

| Owner | Rule occurrences | Declarations |
|---|---:|---:|
| Globals `.scope-banner.team` | 1 | 2 |
| Globals `.scope-banner-actions` base + ≤620 | 2 | 6 |
| Globals `.scope-banner-actions .button` | 1 | 2 |
| Globals `.team-heading-tools` base + ≤620 | 2 | 5 |
| Globals `.team-heading-tools .workspace-tools` | 1 | 1 |
| Light ≤720 `.team-heading-tools` | 1 | 1 |
| **Total** | **8** | **17** |

其中原`.scope-banner-actions`的2个`!important`随Team-only owner一并删除。没有整理相邻CSS、删除shared rule或移动media block。

## 6. Snapshot change manifest

### `TEAM_SHELL` — 9 direct

- `today-{desktop-1440,tablet-1024,mobile-390}.png`
- `projects-{desktop-1440,mobile-390}.png`
- `review-{desktop-1440,mobile-390}.png`
- `tools-{desktop-1440,mobile-390}.png`

### `OVERLAY_BACKDROP_ONLY` — 2 conditional

- `today-task-drawer-desktop-1440.png`
- `today-result-dialog-desktop-1440.png`

Drawer/Dialog panel自身width、padding、background、radius、position与buttons computed diff均为0；仅背景Team Shell在overlay下改变。Mobile overlay基线无需更新。

### Untouched

25张Personal、Login、Members、Workflow Settings、Integrations与Management PNG保持diff 0。没有执行全量snapshot update；只使用批准test name定向更新上述targets。首次生成后连续两次完整只读visual run均diff 0。

## 7. Computed-style contract

只更新三个Team JSON，并只改变/扩展：`workspaceShell`、`workspaceNav`、`navLinks`。

| Viewport | Shell | Nav | Nav links |
|---|---|---|---|
| 1440 | padding `28 0 72` → `32 0 72`; width保持1168 | 新保护900px height、20×14 padding、subtle bg、1px right border | 新保护4px gap、782.312px column height |
| 1024 | padding `28 0 72` → `24 0 64`; width保持764 | 新保护768px height、20×14 padding、subtle bg、1px right border | 新保护4px gap、650.312px column height |
| 390 | padding `16 14 30` → `20 16 32`; width保持390 | 新保护72px height、6×8 padding、96% canvas bg、1px top border | legacy 6-track result → exact 5 equal tracks；新保护2px gap、59px height |

`primaryButton`、`ghostButton`、`todayTaskRow`、`taskDrawer`、`taskDrawerPanel`、`dialog`、`projectContainer/card`全部diff 0。三个Personal/Management computed JSON全部diff 0。6/6 computed contracts PASS。

## 8. Visual review

更新前人工查看Today 1440/1024/390的before、after与diff，并查看Projects 1440/390的before/after与diff。

- Sidebar：从传统后台栏转为无shadow、无structural radius的安静OS rail；PASS。
- Active nav：soft selected fill + 2px accent indicator；清晰但不成为大色块；PASS。
- Canvas：保持1168/764信息容量，边界更稳定；没有营销页式窄居中；PASS。
- Scope：完整border/radius均归零，用divider、alignment与type表达context；PASS。
- WorkspaceTools：透明tertiary utility，不与页面primary竞争；PASS。
- Mobile：精确5列，active top indicator清楚，safe-area处理明确；PASS。
- Body density：Today/Projects/Review/Tools对象、Card、form、timeline与row样式未迁移；PASS。
- Card Soup / strange whitespace / marketing feel：没有新增；body既有Card debt仍在后续phase；PASS。

## 9. Verification

- Initial no-update visual：13 failed / 29 passed / 12 skipped。失败精确为9个批准direct targets、desktop overlay test首张、3个Team computed contracts；全部untouched执行项通过。
- `npm test`：126/126 PASS。
- `npm run build`：PASS。
- `npm run test:browser`：15/15 PASS。
- Visual run #1：42 passed / 12 skipped，diff 0。
- Visual run #2：42 passed / 12 skipped，diff 0。
- Runtime：pageerror 0；console error 0；ReferenceError 0。
- Horizontal overflow：1440 / 1024 / 390均为0。
- 390 Task Drawer真实pointer click与Result Dialog open：PASS。

## 10. Remaining debt

- Today与Projects body仍有既有Card density，这是5.1B明确冻结项，不是Shell失败。
- Personal、Management与Settings仍依赖legacy shared shell owners；在对应migration完成前不能删除这些rules。
- 721–960已提供同root的bounded top-layout bridge，但正式visual matrix仍以390/1024/1440为release contract。
- Phase 5.2应只处理Team Today Command Center，不顺带迁Projects、overlays或global primitives。

Remaining blocker：`NONE`。Phase 5.2 technical gate：`READY / NOT STARTED`。

MAIN MERGE：`NOT EXECUTED`。

ALIBABA DEPLOY：`NOT EXECUTED`。
