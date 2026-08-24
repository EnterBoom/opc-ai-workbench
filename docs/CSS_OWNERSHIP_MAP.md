# CSS Ownership Map — Phase 3.0 Baseline

日期：2026-08-24  
分支：`codex/opc-role-work-loop-ui`  
生产 UI 基线：`d35b568fb96606ada6fcf296ce63f2777796cfec`  
分析文件：`app/globals.css`，SHA-256 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`

本文件只记录当前 cascade 的事实和迁移风险。Phase 3.0 没有修改、移动、合并或删除任何 CSS。

## 1. Inventory 口径

PostCSS 对当前文件的统计为：7,242 行、1,219 个 rule node、1,542 个 selector entry、1,151 个 unique selector、256 个重复 exact selector、3,626 条 declaration、13 个 `!important`、18 个 media block。规则可能同时属于一个业务 ownership 和一个 responsive ownership；下面的 line range 是当前近似范围，不是建议的移动边界。

## 2. Ownership groups

| 组 | Selector / family 与当前大致行范围 | 主要 consumer | 跨页面 | 重复 / override dependency | Media dependency | 迁移风险 |
|---|---|---|---|---|---|---|
| A. Foundation | `:root` 1–22、6015–6030；`*` / `html` / `body` 24–43、6032–6039；typography/form normalization 6041–6069 | `app/layout.js` 与全部页面 | 是 | 两套 token；第二套 root 必须继续晚于第一套 | `body` 在 6572 仍有 mobile override | High：不能把第二套 root 提前与第一套合并 |
| B. Primitives | `.card` 638、731、6154；form controls 750–808、6050–6054、6491–6498；`.button` 813–853、6056–6064、6501；notice/status/dialog 1650–1791、4999–5208 | 全部 app/components | 是 | Card/Button/form 都是多段合成，不存在单一 canonical block | reduced-motion 与页面断点会改变交互态 | High |
| C. Shell / Navigation | `.page-shell` / `.shell` 219–240；workspace nav/shell 447–630、5619–5684、6071–6122、6527–6628、7205–7242 | `TopNav.js`、`TeamWorkspace.js`、个人/设置/管理 shell | 是 | `.workspace-shell` 7 次；`.workspace-nav` 与 nav-links 各 5 次 | 961、960、1100、720 多段交叠 | Critical-to-move |
| D. Team Today | 旧 team Today 2577–2832；`today-*`、task map、drawer、semantic confirmation 3008–3616；light/IA patches 6194–6318、6533、6639、6941、7001–7040、7209 | `TodayView.js`、`TeamWorkspace.js` | 主要单页，drawer/dialog primitive 跨层 | 新旧 Today family 共存；`.today-command-surface` 5 次且无当前 literal consumer | 1180、820、560、1100、720 | Critical-to-move |
| E. Projects | 个人 timeline 1792–1964、3974–4385；团队 Project/Task 2628–2755、2807–2828、3632–3669、6320–6489；Delivery 6699–6906 | `ProjectsView.js`、`app/page.js`、`MonthCalendar.js`、Delivery forms | 是 | personal/team/management project presenters 同名或近似 family；team card padding 2633→6320 | 1100、960、900、720、620 | High |
| F. Review | review/report families 1674–1789、4751–4998、6700–6799、7001–7040 | `ReviewView.js`、个人 review/report、workflow settings | 是 | 旧 report feed/settings 与 company-pilot/IA patch 相叠 | 900、620、1100、720 | High |
| G. Tools | tool menu 1965–2016；WorkspaceTools 1990–2080；tool library 6751–6822 | `ToolsView.js`、`WorkspaceTools.js`、TopNav notification/search | 是 | generic `.tool-*` 同时覆盖 shell popover 与业务工具卡 | 960、900、720、620 | Medium-High |
| H. Knowledge / Runs | run status 1245–1536、run details 5000–5600；knowledge 4386–4998、6250–6318 | `KnowledgeView.js`、`RunsView.js`、个人 Knowledge/Runner | 是 | 多代 knowledge grid / run presenter；`.knowledge-grid` 6 次 | 960、820、620 | High |
| I. Settings / Members / Integrations | integration 2393–2576；members 2833–3007、3632–3669；settings shells/forms 6506–6679、6800–6939、7041–7189 | `app/settings/**`、Provision/Integration/Workflow components | 是 | auth/settings shell 共用 card/form/nav primitive；report settings 6 次 | 1100、960、900、720、620 | High |
| J. Management | dashboard 707–1536；management 2790–2806、3673–3973、6250–6489、7001–7034 | `ManagementDashboard.js`、`app/management/**` | 是 | management card/grid families 大量同形，依赖 shared card winner | 1180、1100、960、820、720、620 | High |
| K. Auth / Login | 293–312、6506–6512、6671–6679、6927–6939 | `app/login/page.js`、`AuthForm.js`、不可用/error shells | 是 | Auth card 同时受 `.card`、form、button 后写规则影响 | 720、620 | Medium-High |
| L. Personal Workspace / legacy compatibility | desktop shell 45–213；个人 hero/card/task/content/calendar/timeline 631–2576、3974–5600 | `app/page.js` 与个人工作台组件 | 是 | 历史 presenter 与新团队 family 共享 `.card`、`.button`、status 等 primitive | 1100、960、820、720、620、560 | High，当前浏览器矩阵覆盖不足 |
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

`app/layout.js` 当前只加载一次 `./globals.css`。因此所有页面共享同一个 cascade，文件顺序就是 winner 顺序。

| 当前顺序 | 内容 | 风险 |
|---|---|---|
| 1–43 | 第一套 token、box-sizing、html/body base | 低风险连续 prefix，但 token 不是最终 winner |
| 45–3007 | desktop/personal shell、auth/nav、primitive、dashboard、timeline、team 基础、settings | 多 ownership 混装，且被后续 light theme 改写 |
| 3008–3616 | Today semantic work surface 与 1180/820/560 overrides | Today/Drawer 高风险区 |
| 3617–5618 | Management、Project timeline/detail、Knowledge、Dialog、Runner/legacy | 跨个人与团队；browser matrix 不完整 |
| 5619–6013 | 960/1100/620 responsive append | 早于后写 light base，部分同 specificity rule 被 6014 后规则反向覆盖 |
| 6014–6698 | 第二套 root、base typography/form、light shell/nav/cards、Today/Project、1100/960/720、reduced-motion | 当前视觉系统主要 winner 层 |
| 6699–6939 | Company pilot reports/delivery/tools + 900/620 media | Settings/Review/Projects/Tools 共享 |
| 6940–7242 | Work OS IA EOF patches + 1100/720 media | 最后 winner 层；禁止继续无归属 append |

### 必须保持 source order 的高风险 rule groups

1. 两套 `:root`：6015 必须继续晚于 1；Phase 3.1 不合并 token 或改值。
2. `workspace-shell/nav/nav-links`：447–630 → 5619–5684 → 6071–6122 → 6527–6628 → 7205–7242。
3. primitive 合成链：Card 638→731→6154；Button 813→6056→6501；form controls 750→6050→6491/6498。
4. mobile layering：`.task-edit-drawer` base z-index 40，≤720 为 70；Bottom Nav ≤720 为 60。两者不能拆散或交换。
5. Today/Project late sizing：Today base/semantic block 3008–3616 仍被 6014 后 light rules覆盖；`.team-project-card` padding 2633→6320。
6. EOF IA patches：`.today-command-surface` 6941/7209 与 nav-links 7206 是最后 winner；即使当前 consumer 不明，也必须原序保留。
7. 18 个 media block 的相对顺序：相同 selector/specificity 在 960、1100、720 等交叠区由后写规则决定，不能按 breakpoint 自动排序。

## 5. Visual protection attached to this map

- 21 个 PNG baseline：Login 390/1440；Today 390/1024/1440；Task Drawer、Result Dialog、Projects、Review、Tools、Members、Workflow Settings、Integrations 均为 390/1440。
- 3 个 computed-style baseline：390/1024/1440，保护 Workspace Shell、Nav/Bottom Nav、Card、Primary/Ghost Button、Today Task Row、Task Drawer/Panel、Dialog、Project container。
- Screenshot 运行使用只读 deterministic fixture，不读取生产 Cookie 或真实数据；日期文本与 date input 只在测试页面中归一化，动画/caret 只在截图时关闭。
- 当前没有发现 random ID、网络图片或生产数据噪声。跨 OS 字体栅格差异仍需在引入 CI 时重新生成对应平台 baseline，不能用放宽大面积 pixel threshold 掩盖。

## 6. Ownership protection rules（建议，尚未修改 AGENTS.md）

1. 禁止继续在 `globals.css` EOF 无 ownership 追加 hotfix。
2. 新样式必须在本 map 标注 owner、consumer 和 responsive dependency。
3. 同一 commit 禁止同时搬 CSS、改值、改 class/DOM。
4. CSS migration commit 不做 visual redesign。
5. Duplicate selector 未经逐项确认不得合并；“同名”不等于“重复无用”。
6. Media query 未通过 screenshot + computed-style + browser baseline 不得重排。
7. CSS 移动后必须检查 production build 中的实际 emitted order，不能只相信 source import 顺序。
