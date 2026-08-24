# Frontend Stabilization Phase 3 — CSS Migration Plan

日期：2026-08-24

稳定产品基线：`d35b568fb96606ada6fcf296ce63f2777796cfec`

前置保护：`npm run test:browser` + `npm run test:visual` + `docs/CSS_OWNERSHIP_MAP.md`

本计划不是 redesign，也不是一次性重写。每阶段只做一个可回滚的机械移动；CSS 值、DOM、className 和产品行为不在同一阶段修改。

## Phase 3.1 — Foundation prefix extraction

**Status: COMPLETED / PASS（2026-08-24）**

实际结果：原 `globals.css:1–43` 已逐字移动到 `app/styles/foundation.css`；Root Layout 以 `foundation.css` → `globals.css` 顺序导入。迁移前片段与迁移后文件均为 43 行、943 bytes、SHA-256 `869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`；拼接两文件后与迁移前完整 globals 逐字节同 hash。聚合 rule/selector/declaration/media/important 指标不变。

构建证据：production manifest 和实际 HTML 都把 foundation CSS chunk 放在 globals chunk 前；emitted marker 顺序为 first root → box-sizing → html/body base → globals remaining rules → second root。现有 21 张 PNG diff `0`，3 份 computed-style contract 全部匹配。

移动：只移动当前连续 prefix `globals.css:1–43`（第一套 `:root`、`*`、`html`、`body` base）到单一 foundation 文件，并确保它仍在剩余 globals 之前加载。

不移动：第二套 `:root` 6015、6032–6069 的 late typography/form/tap rules、Card/Button/form controls、任何 Today/Projects/Nav/media rule。第一阶段不合并 token、不改值。

保持顺序：保留一个明确 import entry；build 后检查 emitted CSS 中第一套 root → legacy rules → 第二套 root 的 marker 顺序。若 Next build 不能稳定保持顺序，立即撤回文件拆分，不换 bundling 方案硬顶。

验收：Login 390/1440、Today 三档、全量 `test:browser`、全量 `test:visual`；computed contract 必须逐项相同。

Rollback criteria：任何 screenshot diff、computed-style diff、runtime/console error、overflow、390 Drawer pointer click 失败，或 emitted order 无法证明与基线一致。

## Phase 3.2 — Freeze and extract the terminal IA patch stratum

**Status: COMPLETED / PASS（2026-08-24）**

实际结果：Phase 3.1 后的连续尾层 `globals.css:6897–7199` 已逐字移动到 `app/styles/work-os-ia-overrides.css:1–303`；Root Layout 以 foundation → globals → IA overrides 顺序导入。迁移前后尾层均为 303 行、5,703 bytes、SHA-256 `e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`；三文件拼接后与 Phase 3.0 完整聚合 CSS 逐字节同 hash，聚合指标不变。

构建证据：production manifest 和实际 HTML 都按 foundation chunk → globals chunk → IA chunk 输出；第二套 root 与 Company pilot 继续位于 globals，IA chunk 最后加载。21 张 PNG diff `0`，3 份 computed-style contract 全部匹配。

移动：仅把连续尾部 `6940–7242` 作为 `Work OS IA overrides` 独立文件，仍加载在所有其他 CSS 之后。

不移动/不清理：`.today-command-surface`、mobile nav、report/settings selectors，即使静态 consumer 不明；不重排 7191/7205 media blocks。

保持顺序：原 block 内逐字、逐规则顺序不变；新文件必须继续是最后一个 CSS stratum。

验收截图：Today/Drawer/Dialog、Review、Tools、Members/Workflow/Integrations 的 390/1440；Today 1024；全量 browser/visual。

Rollback criteria：nav columns、mobile z-index、Today/Review/Settings 任一 diff，或最终 winner 与 ownership map 不同。

## Phase 3.3 — Company pilot stratum

**Status: COMPLETED / PASS（2026-08-24）**

实际结果：Phase 3.2 后的连续尾层 `app/globals.css:6656–6896` 已逐字移动到 `app/styles/company-pilot.css:1–241`；Root Layout 以 foundation → globals → Company Pilot → IA overrides 顺序导入。迁移前后 block 均为 241 行、3,811 bytes、SHA-256 `2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`；四文件拼接后仍与 Phase 3.0 聚合 CSS 的 SHA-256 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd` 逐字节一致，聚合指标不变。

构建证据：Next 将 Company Pilot 与 IA 合并到同一个 final CSS chunk；manifest 与实际 HTML 均为 foundation → globals → final chunk，而 final chunk 内 Company marker offset `0`，IA Today marker offset `3131`。因此 Company 继续晚于第二套 root/reduced-motion，IA 继续晚于 Company。21 张 PNG diff `0`，3 份 computed-style contract 全部匹配。

移动：连续 `6699–6939` 的 reports、delivery、tool library 与其 900/620 media，加载在 Phase 3.2 文件之前、legacy/light layer 之后。

不移动：Projects core、Today、workspace-nav、第二套 root；不把 report/settings duplicate 合并。

保持顺序：Company pilot block 内部和其相对 6940 EOF patch 的前后关系不变。

验收截图：Projects、Review、Tools、Workflow Settings、Integrations、Members 390/1440；browser/visual 全量。

Rollback criteria：Delivery/Report/Tool/Settings diff、form computed contract 变化、任何 5xx/runtime error。

## Phase 3.3.5 — Pre-3.4 visual coverage expansion

**Status: COMPLETED / PASS（2026-08-24）**

实际结果：没有执行 Phase 3.4 CSS migration，也没有修改产品 CSS、JSX、DOM、className 或业务逻辑。新增一个独立的 deterministic Personal JSON fixture server，继续复用现有 Supabase owner fixture 覆盖 Management。新增 `14` 张 PNG：Personal Today `390/1024/1440`，Personal Projects / Content / Knowledge / Runs `390/1440`，Management Dashboard `390/1024/1440`；总 PNG baseline 从 `21` 增至 `35`。

Computed-style：新增独立的 `3` 份 Personal / Management contract（390/1024/1440），保护 Personal shell/hero/card/primary button/input，以及 Management shell/metric grid/panel/report command 的关键 display、width/max-width、padding、grid columns、radius、background、font-size 与 overflow；原 `3` 份 contract 未更新，总计 `6` 份。

Personal Review：`BLOCKED / KNOWN STRUCTURAL GAP`。当前 `view=review` 被个人 view whitelist 与导航接受，但 `app/page.js` 没有对应可见实体 section；本轮没有截图固化空白结构，也没有修复产品页面。

基线证据：已有 `21` 张 PNG diff `0` 且未更新；新增 baseline 首轮定向生成后立即只读复跑为 `17 passed / 4 skipped`、diff `0`。完整 visual 为 `39 passed / 12 skipped`，35 张 PNG 与 6 份 computed contract 全部匹配。fixture state SHA-256 在两次运行前后均为 `927d20544666e21ea1caa11f80db559ea793e5c593dd577e4ba830d3b084816e`，没有测试写回。

## Phase 3.4 — Light operating-system stratum

**Status: COMPLETED / PASS（2026-08-24）**

实际结果：Phase 3.3 后 `app/globals.css:5971–6655` 从语义起点 `/* V2.3 role work loop — one restrained light operating system */` 起，完整逐字移动到 `app/styles/light-operating-system.css:1–685`。迁移前 block 与迁移后文件均为 685 行、12,859 bytes、SHA-256 `3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`。`globals.css` 从 6,655 行 / 118,698 bytes 降为 5,970 行 / 105,839 bytes；其新 SHA-256 为 `e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`。

机械等价：foundation + globals + Light OS + Company Pilot + IA 的总计仍为 7,242 行 / 129,155 bytes，拼接 SHA-256 仍为 Phase 3.0 的 `95873f7d42e284b64f123652ada0f86e8a201fb51df63e69103c8aebf5cc05dd`。聚合 rule node `1,219`、selector entry `1,542`、unique selector `1,151`、duplicate exact selector `256`、declaration `3,626`、media block `18`、`!important` `13`，全部不变。

构建证据：manifest 与构建 HTML 均为 foundation `ac1509c488f80e5d` → globals `cccee647d11fe2d6` → final `1ce2bf1fa4a03681`。Final chunk 内 Light OS second root offset `0`、workspace marker `699`、card `1923`、button `7395`、1100/960/720 media `7777/8155/8469`、reduced-motion `10229`，随后 Company marker `10380`，最后进入 IA marker 与 media。实际 emitted order 保持 foundation → globals → Light OS → Company Pilot → IA。

验收结果：35 张 PNG 全部 diff `0`，6 份 computed-style contract 全部匹配，未更新 snapshot。1024px 的 Team / Personal / Management shell 均为 `764px`；Management metric grid 为 `254px 254px 254px`。390px mobile Nav `z-index:60`、Drawer `70`；desktop Nav `30`、Drawer `40` 均保持。

移动：连续 `6014–6698`，包括第二套 root、late base、light shell/nav/card/Today/Project、1100/960/720 和 reduced-motion rules，作为一个完整 stratum。

不移动：暂不按 owner 拆开该 block，不合并两套 root，不将 media query 汇总到文件尾。

保持顺序：该文件必须晚于 legacy `1–6013`、早于 Company pilot 和 IA patch。先证明整个 stratum 的 emitted order，之后才讨论内部拆分。

验收截图：全部 35 个 PNG、6 个 computed contract；尤其核对 mobile Nav z-index 60、Drawer 70，desktop Nav 30、Drawer 40，以及 Team/Personal/Management 的 Card/Button/form/shell winners。Personal Review 仍是单独的已知结构 blocker，不得在 CSS migration 中顺手修复或用空白截图掩盖。

Rollback criteria：任何 baseline diff，或 721–960 / 961–1100 overlap 的 computed winner 改变。

## Phase 3.5 — Legacy ownership migration（feature-touch only）

**Status: FROZEN after Phase 3.5A audit。Phase 3.5B NOT RECOMMENDED / NOT_STARTED。**

Phase 3.5A 已完成只读 ownership / winner audit，详见 `docs/LEGACY_CSS_WINNER_AUDIT.md`。当前 `app/globals.css:1–5970` 仍是跨 Personal、Team、Management、Settings、Dialog、Timeline、Knowledge 与 responsive 的 multi-owner implementation layer，不是已被新strata整体覆盖的dead theme。

三档 exact-selector/property winner matrix中，`3,453` 个legacy key有`3,354`个仍在至少一档贡献最终值，仅`99`个被后续层三档全部遮蔽。可完全遮蔽的rule fragments分散在多个owner和media block中，不形成高收益bounded migration family。

**Phase 3.5A verdict: FREEZE CSS / MOVE TO PERSONAL ARCHITECTURE。** 下一阶段建议进入 Phase 4 Personal Workspace Architecture Stabilization；第一项单独修复Personal `view=review`无visible section的结构缺口，然后沿现有Server Component边界拆分`app/page.js`。不得把该产品修复混入CSS cleanup。

未来如有真实feature touch，只允许从当前legacy选择明确owner的连续/封闭family；必须先补对应route baseline。`/desktop` family `17–170` 是相对bounded但收益低且无visual baseline，当前不批准迁移。

不移动：Today、Projects、workspace-nav、Task Drawer、复杂 timeline、全部 mobile media 不作为本阶段第一刀；dead CSS cleanup 另开任务。

保持顺序：先记录 selector occurrence 和 winner，再移动完整 dependency group。需要跨历史段组合的 family 暂缓，不为了“文件漂亮”改变 cascade。

验收：对应页面截图 + 全量 browser/visual；涉及 Personal Workspace 时先确认实体route和deterministic coverage。Phase 3.5A本身已通过116 unit、build、15 browser与39/12 visual门禁，snapshot diff为0。

Rollback criteria：无法列清 consumer、source-order dependency 或 runtime path；任何 unexplained screenshot diff。

## 每阶段固定门禁

1. 开始前记录 `globals.css`/目标 CSS checksum 与 baseline commit。
2. 单个 commit 只做 CSS 搬迁；不改值、class、DOM、JS 行为、业务数据。
3. `npm test`、`npm run build`、`npm run test:browser`、`npm run test:visual` 全部 PASS。
4. 对 baseline diff 必须人工判断；不允许通过扩大 threshold、mask 大区域或更新 snapshot 来“解决”未知 diff。
5. 任何 winner/source-order 不一致立即回滚该阶段，不在迁移 commit 内现场 redesign。
6. AGENTS.md 保护规则等 Phase 3.0 验收后另行批准；本轮不修改。
