# CSS Ownership Map — Phase 3.4 Current State

日期：2026-08-24

分支：`codex/opc-role-work-loop-ui`

生产 UI 基线：`d35b568fb96606ada6fcf296ce63f2777796cfec`
分析文件：`app/styles/foundation.css`，SHA-256 `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；`app/globals.css`，SHA-256 `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`；`app/styles/light-operating-system.css`，SHA-256 `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`；`app/styles/company-pilot.css`，SHA-256 `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；`app/styles/work-os-ia-overrides.css`，SHA-256 `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`

Phase 3.1 已将原 `globals.css:1–43` 机械迁移到 `app/styles/foundation.css`。Phase 3.2 已将当时的连续尾层 `globals.css:6897–7199` 机械迁移到 `app/styles/work-os-ia-overrides.css`。Phase 3.3 已将当时的连续尾层 `globals.css:6656–6896` 机械迁移到 `app/styles/company-pilot.css`。Phase 3.4 已将剩余 globals 的连续尾层 `globals.css:5971–6655` 机械迁移到 `app/styles/light-operating-system.css`。五个逻辑 stratum 按 foundation → globals → Light Operating System → Company Pilot → IA overrides 加载；拼接后的 SHA-256 仍为 Phase 3.0 的 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`。没有修改、合并或删除任何 CSS declaration。

## 1. Inventory 口径

PostCSS 对五个 CSS 文件的聚合统计仍为：7,242 行、1,219 个 rule node、1,542 个 selector entry、1,151 个 unique selector、256 个重复 exact selector、3,626 条 declaration、13 个 `!important`、18 个 media block。单文件现状为 `foundation.css` 43 行 / 943 bytes，`globals.css` 5,970 行 / 105,839 bytes，`light-operating-system.css` 685 行 / 12,859 bytes，`company-pilot.css` 241 行 / 3,811 bytes，`work-os-ia-overrides.css` 303 行 / 5,703 bytes。规则可能同时属于一个业务 ownership 和一个 responsive ownership；下面 detailed line references 仍保留 Phase 3.0 原始坐标，已迁移尾层的实际 owner 见 Phase 3.2 / 3.3 / 3.4 记录。

### Phase 3.2 migrated ownership

| Stratum | Owner | 原 Phase 3.1 物理范围 | 内容 / dependency | 状态 |
|---|---|---:|---|---|
| Work OS IA EOF layer | `app/styles/work-os-ia-overrides.css:1–303` | `app/globals.css:6897–7199` | Today command/daily plan、Review history/growth、Workflow settings/policy/bindings、AI provider、1100/720 media，以及 mobile nav 最终 columns winner | **Phase 3.2 migrated**；仍是整个 cascade 最后一层 |

### Phase 3.3 migrated ownership

| Stratum | Owner | Phase 3.2 后原物理范围 | 内容 / dependency | 状态 |
|---|---|---:|---|---|
| Company Pilot layer | `app/styles/company-pilot.css:1–241` | `app/globals.css:6656–6896` | Auth、reports、delivery、tool library，以及 900/620 media | **Phase 3.3 migrated**；晚于 globals，早于 IA overrides |

### Phase 3.4 migrated ownership

| Stratum | Owner | Phase 3.3 后原物理范围 | 内容 / dependency | 状态 |
|---|---|---:|---|---|
| Light Operating System layer | `app/styles/light-operating-system.css:1–685` | `app/globals.css:5971–6655` | 第二套 `:root`、late body/typography/form、button/card、workspace shell/nav、Today/Projects/Management/Auth/Settings、1100/960/720 media 与 reduced motion | **Phase 3.4 migrated**；晚于 globals，早于 Company Pilot 与 IA overrides |

## 2. Ownership groups

| 组 | Selector / family 与当前大致行范围 | 主要 consumer | 跨页面 | 重复 / override dependency | Media dependency | 迁移风险 |
|---|---|---|---|---|---|---|
| A. Foundation — **Phase 3.1 / 3.4 migrated** | Owner: `app/styles/foundation.css:1–43`（第一套 root、box-sizing、html/body base）；第二套 root/body/typography/form 在 `app/styles/light-operating-system.css:1–56` | `app/layout.js` 与全部页面 | 是 | 两套 token；第二套 root 继续晚于第一套 | late `body` 与 1100/960/720 overrides 位于 Light OS | High：完成文件边界，不代表可以合并两套 root |
| B. Primitives | `.card` 638、731、6154；form controls 750–808、6050–6054、6491–6498；`.button` 813–853、6056–6064、6501；notice/status/dialog 1650–1791、4999–5208 | 全部 app/components | 是 | Card/Button/form 都是多段合成，不存在单一 canonical block | reduced-motion 与页面断点会改变交互态 | High |
| C. Shell / Navigation | `.page-shell` / `.shell` 219–240；workspace nav/shell 447–630、5619–5684、6071–6122、6527–6628、7205–7242 | `TopNav.js`、`TeamWorkspace.js`、个人/设置/管理 shell | 是 | `.workspace-shell` 7 次；`.workspace-nav` 与 nav-links 各 5 次 | 961、960、1100、720 多段交叠 | Critical-to-move |
| D. Team Today | 旧 team Today 2577–2832；`today-*`、task map、drawer、semantic confirmation 3008–3616；light/IA patches 6194–6318、6533、6639、6941、7001–7040、7209 | `TodayView.js`、`TeamWorkspace.js` | 主要单页，drawer/dialog primitive 跨层 | 新旧 Today family 共存；`.today-command-surface` 5 次且无当前 literal consumer | 1180、820、560、1100、720 | Critical-to-move |
| E. Projects | 个人 timeline 1792–1964、3974–4385；团队 Project/Task 2628–2755、2807–2828、3632–3669、6320–6489；Delivery 6699–6906 | `ProjectsView.js`、`app/page.js`、`MonthCalendar.js`、Delivery forms | 是 | personal/team/management project presenters 同名或近似 family；team card padding 2633→6320 | 1100、960、900、720、620 | High |
| F. Review | review/report families 1674–1789、4751–4998、6700–6799、7001–7040 | `ReviewView.js`、个人 review/report、workflow settings | 是 | 旧 report feed/settings 与 company-pilot/IA patch 相叠 | 900、620、1100、720 | High |
| G. Tools | tool menu 1965–2016；WorkspaceTools 1990–2080；tool library 6751–6822 | `ToolsView.js`、`WorkspaceTools.js`、TopNav notification/search | 是 | generic `.tool-*` 同时覆盖 shell popover 与业务工具卡 | 960、900、720、620 | Medium-High |
| H. Knowledge / Runs | run status 1245–1536、run details 5000–5600；knowledge 4386–4998、6250–6318 | `KnowledgeView.js`、`RunsView.js`、个人 Knowledge/Runner | 是 | 多代 knowledge grid / run presenter；`.knowledge-grid` 6 次 | 960、820、620 | High |
| I. Settings / Members / Integrations | integration 2393–2576；members 2833–3007、3632–3669；settings shells/forms 6506–6679、6800–6939、7041–7189 | `app/settings/**`、Provision/Integration/Workflow components | 是 | auth/settings shell 共用 card/form/nav primitive；report settings 6 次 | 1100、960、900、720、620 | High |
| J. Management | dashboard 707–1536；management 2790–2806、3673–3973、6250–6489、7001–7034 | `ManagementDashboard.js`、`app/management/**` | 是 | management card/grid families 大量同形，依赖 shared card winner | 1180、1100、960、820、720、620 | High；Phase 3.3.5 已补 390/1024/1440 screenshot + computed contract |
| K. Auth / Login | 293–312、6506–6512、6671–6679、6927–6939 | `app/login/page.js`、`AuthForm.js`、不可用/error shells | 是 | Auth card 同时受 `.card`、form、button 后写规则影响 | 720、620 | Medium-High |
| L. Personal Workspace / legacy compatibility | desktop shell 45–213；个人 hero/card/task/content/calendar/timeline 631–2576、3974–5600 | `app/page.js` 与个人工作台组件 | 是 | 历史 presenter 与新团队 family 共享 `.card`、`.button`、status 等 primitive | 1100、960、820、720、620、560 | High；Today/Projects/Content/Knowledge/Runs 已补 baseline，Review 仍为结构 blocker |
| M. Responsive overrides | 18 个 `@media`：571、2981、2987、3546、3567、3592、5619、5785、5817、6527、6552、6571、6680、6690、6907、6926、7191、7205 | 所有 ownership group | 是 | 248 个 selector entry；同 breakpoint 在不同历史阶段重复出现 | 本组本身即 media dependency | Critical-to-reorder |
| N. Unknown / Shared / Requires confirmation | generic grid/list/layout、动态 `status-*` / `priority-*` / `kind-*`、无 literal consumer candidate，散布 45–7073 | 多页面或运行时数据决定 | 未确认 | 静态 literal 缺失不等于 dead；不能按名字直接归属/删除 | 可能 | High until runtime confirmation |

## 3. Duplicate exact selector map

256 个重复 exact selector 按“主要原因”做互斥分类。一个 selector 可能同时有 responsive 和 historical 特征，表中采用优先级：responsive → token → historical append → likely accidental → unknown。

| 分类 | 数量 | 判定口径 | 代表 |
|---|---:|---|---|
| Intentional responsive override | 162 | 至少一次出现在 media block；移动时必须连同 context 与相对顺序核对 | `.workspace-shell`、`.workspace-nav`、`.workspace-nav .nav-links`、`.today-task-row`、`.auth-card` |
| Theme/token override | 1 | 两套明确的 root token | `:root` 1、6015 |
| Historical append override | 53 | 非 media 重复跨过 6014/6699 append 边界，或在尾部追加层重新定义 | `.card`、`.button`、`input`、`select`、`textarea`、brand/heading families |
| Likely accidental duplicate | 5 | 同一 context 重复且有 declaration property overlap，没有明确 theme/media 边界 | `.desktop-capture form > div button`、`.task-edit-drawer-panel > header`、`.subsection-heading span`、`.text-button`、`.task-card-meta-row` |
| Unknown | 35 | 同一 context 重复，但静态证据不足以判定是组合还是遗留 | `.stack-list`、`.module-card`、`.status-pill`、`.timeline-header`、`.today-section-heading` 等 |
| **合计** | **256** |  |  |

### 指定高风险 families

| Selector | 当前 occurrence | 当前 winner / dependency | Primary classification |
|---|---|---|---|
| `.workspace-shell` | 564；572 `min-width:961`；5666 `max-width:960`；6076；6528 `max-width:1100`；6553 `max-width:960`；6628 `max-width:720` | Desktop base 由 6076 赢；≤1100/≤960/≤720 依次由后写断点覆盖。任一拆分都会改变 margin/width/padding winner | Responsive |
| `.workspace-nav` | 447；572 `min-width:961`；5620 `max-width:960`；6071；6578 `max-width:720` | 6071 晚于旧 960 block；≤720 再由 6578 变为 fixed bottom nav | Responsive + historical |
| `.workspace-nav .nav-links` | 503；5641 `max-width:960`；6085；6600 `max-width:720`；7206 `max-width:720` | Mobile grid 最终 columns 由 7206 赢；不能只搬 6600 | Responsive + EOF append |
| `.today-command-surface` | 6194；6533 `max-width:1100`；6639 `max-width:720`；6941；7209 `max-width:720` | 6941/7209 是 EOF IA winner；当前无 exact JSX literal，仍不可直接删 | Responsive + historical, runtime confirmation required |
| `.card` | 638、731、6154 | 最终由三段共同组成：surface/transition + padding + late border/radius/shadow | Historical append |
| `.button` | 813、6056、6501 | 最终由 base interaction + tap behavior + 42px/14px sizing 合成 | Historical append |
| `input` / `select` | 750、6050、6491 | base border/padding + inherited font + late min-height/radius/font-size | Historical append |
| `textarea` | 750、766、6050、6491、6498 | 除上述合成外，最终 min-height 由 6498 赢 | Historical append |

这些重复项在 Phase 3 migration 前都视为 dependency，不视为清理候选。Likely accidental 也只能在完成视觉与 route coverage 后单独确认，不能随搬迁合并。

## 4. Source order / cascade map

`app/layout.js` 当前按 `./styles/foundation.css` → `./globals.css` → `./styles/light-operating-system.css` → `./styles/company-pilot.css` → `./styles/work-os-ia-overrides.css` 加载。Next production build 将后三个同目录文件合并为一个 final chunk；manifest 与实际 HTML link 顺序为 foundation → globals → final chunk，且 final chunk 内 Light Operating System → Company Pilot → IA overrides。

| 当前顺序 | 内容 | 风险 |
|---|---|---|
| `foundation.css:1–43` | 第一套 token、box-sizing、html/body base | Phase 3.1 owner；内容与顺序逐字等价，token 不是最终 winner |
| `globals.css:1–2964` | 原 44–3007：desktop/personal shell、auth/nav、primitive、dashboard、timeline、team 基础、settings | 多 ownership 混装，且被后续 light theme 改写 |
| `globals.css:2965–3573` | Today semantic work surface 与 1180/820/560 overrides | Today/Drawer 高风险区 |
| `globals.css:3574–5575` | Management、Project timeline/detail、Knowledge、Dialog、Runner/legacy | 跨个人与团队；browser matrix 不完整 |
| `globals.css:5576–5970` | 960/1100/620 responsive append | 早于后写 light base，部分同 specificity rule 被后续规则反向覆盖 |
| `light-operating-system.css:1–685` | 第二套 root、base typography/form、light shell/nav/cards、Today/Project、1100/960/720、reduced-motion | Phase 3.4 owner；当前视觉系统主要 winner 层 |
| `company-pilot.css:1–241` | Company pilot reports/delivery/tools + 900/620 media | Phase 3.3 owner；Settings/Review/Projects/Tools 共享 |
| `work-os-ia-overrides.css:1–303` | Work OS IA EOF patches + 1100/720 media | Phase 3.2 owner；继续是最后 winner 层，禁止无归属 append |

### Phase 3.1 emitted order proof

- `app-build-manifest.json`：`static/css/ac1509c488f80e5d.css`（foundation）先于 `static/css/bbb13c3cceedaef0.css`（globals）。
- Foundation emitted markers：第一套 root offset `0` → box-sizing `511` → html base `540` → body base `564`。
- Globals emitted markers：原后续首条 `.compliance-footer` offset `0`；workspace-nav `5528`；第二套 root `89260`。
- Production HTML 的 stylesheet link index 为 foundation `207`、globals `300`。因此第一套 root/base 继续先于 globals 全部规则，第二套 root 继续晚于第一套。

### Phase 3.2 emitted order proof

- `app-build-manifest.json` 与 production HTML：foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/40575fa137dbc95c.css` → IA `static/css/bd901cbb018e9329.css`。
- Globals emitted markers：原后续首条规则 offset `0`；第二套 root `89260`；Company pilot `.report-action-card` `94196`；均位于 IA chunk 之前。
- IA emitted markers：`.today-command-surface` offset `0`；workflow status `2091`；720px mobile nav auto-fit winner `4114`。IA chunk 是 manifest/HTML 的最后 stylesheet。

### Phase 3.3 emitted order proof

- `app-build-manifest.json` 与 `.next/server/pages/404.html` 均为 foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/38b4d64251d8570a.css` → final `static/css/f9e8413145f8be8c.css`。
- Foundation chunk 的 first root offset 为 `0`；globals chunk 的第二套 root offset 为 `89260`，reduced-motion marker 为 `99535`。
- Next 将 Company Pilot 与 IA 合并到 final chunk；该 chunk 内 Company `.feishu-login-button` offset `0`、report marker `410`、delivery marker `1685`，IA `.today-command-surface` offset `3131`。因此实际逻辑顺序仍是 first root → second root/reduced-motion → Company Pilot → IA，且 IA 继续是最后 winner layer。

### Phase 3.4 emitted order proof

- `app-build-manifest.json` 与 `.next/server/pages/404.html` 均为 foundation `static/css/ac1509c488f80e5d.css` → globals `static/css/cccee647d11fe2d6.css` → final `static/css/1ce2bf1fa4a03681.css`。
- Foundation chunk 的 first root offset 为 `0`；globals chunk 以 legacy `.compliance-footer` 开始且不含第二套 root。
- Final chunk 内 Light OS 第二套 root offset `0`、workspace-nav `699`、card `1923`、button `7395`、1100/960/720 media 分别为 `7777` / `8155` / `8469`、reduced-motion `10229`；Company `.feishu-login-button` offset `10380`；IA `.daily-plan-panel` 的最后 occurrence `13588`、`.settings-workflow-shell` `15560`，其后仍有 IA 1100/720 media。实际逻辑顺序与 source order 一致，IA 继续是最后 winner layer。

### 必须保持 source order 的高风险 rule groups

1. 两套 `:root`：6015 必须继续晚于 1；Phase 3.1 不合并 token 或改值。
2. `workspace-shell/nav/nav-links`：447–630 → 5619–5684 → 6071–6122 → 6527–6628 → 7205–7242。
3. primitive 合成链：Card 638→731→6154；Button 813→6056→6501；form controls 750→6050→6491/6498。
4. mobile layering：`.task-edit-drawer` base z-index 40，≤720 为 70；Bottom Nav ≤720 为 60。两者不能拆散或交换。
5. Today/Project late sizing：Today base/semantic block 3008–3616 仍被 6014 后 light rules覆盖；`.team-project-card` padding 2633→6320。
6. EOF IA patches：`.today-command-surface` 6941/7209 与 nav-links 7206 是最后 winner；即使当前 consumer 不明，也必须原序保留。
7. 18 个 media block 的相对顺序：相同 selector/specificity 在 960、1100、720 等交叠区由后写规则决定，不能按 breakpoint 自动排序。

## 5. Visual protection attached to this map

- 原有 21 个 PNG baseline：Login 390/1440；Team Today 390/1024/1440；Task Drawer、Result Dialog、Team Projects、Review、Tools、Members、Workflow Settings、Integrations 均为 390/1440。
- Phase 3.3.5 新增 14 个 PNG：Personal Today 390/1024/1440；Personal Projects、Content、Knowledge、Runs 390/1440；Management Dashboard 390/1024/1440。当前总计 35 个 PNG。
- 原有 3 个 computed-style baseline 继续保护 Team Workspace Shell、Nav/Bottom Nav、Card、Primary/Ghost Button、Today Task Row、Task Drawer/Panel、Dialog、Project container。新增 3 个独立 contract 保护 Personal shell/hero/card/button/input 与 Management shell/metric grid/panel/report command；当前总计 6 份。
- Screenshot 运行使用只读 deterministic fixture，不读取生产 Cookie 或真实数据；Personal 使用独立本地 JSON/knowledge/content fixture server，Management 使用现有 Supabase owner fixture。日期文本与 date input 只在测试页面中归一化，动画/caret 只在截图时关闭。
- Personal Review baseline 为 `BLOCKED / KNOWN STRUCTURAL GAP`：个人导航和 whitelist 接受 `view=review`，但 `app/page.js` 没有对应可见实体 section。本 map 不把空白 route 固化为正确视觉。
- 首次 Personal Knowledge 390 生成暴露了测试配置把空格路径保留为 `%20` 的噪声；改用 Node `fileURLToPath()` 后真实 fixture 正常读取，overflow 回到 `0`。产品 CSS/JSX 未修改。
- 新 baseline 首轮生成后立即只读复跑 diff `0`；完整 visual 为 39 passed / 12 skipped。当前没有发现 random ID、网络图片、状态写回或日期/动画噪声。跨 OS 字体栅格差异仍需在引入 CI 时重新生成对应平台 baseline，不能用放宽大面积 pixel threshold 掩盖。

## 6. Ownership protection rules（建议，尚未修改 AGENTS.md）

1. 禁止继续在 `globals.css` EOF 无 ownership 追加 hotfix。
2. 新样式必须在本 map 标注 owner、consumer 和 responsive dependency。
3. 同一 commit 禁止同时搬 CSS、改值、改 class/DOM。
4. CSS migration commit 不做 visual redesign。
5. Duplicate selector 未经逐项确认不得合并；“同名”不等于“重复无用”。
6. Media query 未通过 screenshot + computed-style + browser baseline 不得重排。
7. CSS 移动后必须检查 production build 中的实际 emitted order，不能只相信 source import 顺序。
