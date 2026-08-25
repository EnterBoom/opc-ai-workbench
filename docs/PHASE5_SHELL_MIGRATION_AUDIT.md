# Phase 5.1A — V5 Foundations / Team Shell CSS Migration Contract Audit

日期：2026-08-25

分支：`codex/opc-visual-system-v5`

审计基线：`85c3cb3aa9689035b06678914640b54ecf1b13fe`

## 1. Verdict

**PHASE 5.1A VERDICT: READY FOR V5 SHELL IMPLEMENTATION**

**JSX CHANGE REQUIRED: YES — one semantic root class only.**

当前结构足以表达Shell，不需要`V5Shell`、`AppChrome`、layout provider、Context或导航框架。但`.workspace-app / .workspace-nav / .workspace-shell`同时服务Team、Personal、Management与Workflow Settings；若只写同名全局selector，Personal/Management必然发生未授权diff。依赖`:has()`或`href*="team="`区分会把route形状变成CSS API并升级specificity。因此5.1B唯一必要的JSX变化是：

```diff
- <main className="page-shell workspace-app">
+ <main className="page-shell workspace-app team-workspace-app">
```

位置仅限`components/TeamWorkspace.js`的正常TeamWorkspace root；`TeamWorkspaceUnavailable`、Personal、Management、Settings均不加。DOM层级、顺序、文案、href、aria、permission与行为不变。

## 2. Evidence and current cascade

当前加载顺序固定为：

1. `app/styles/foundation.css` — 43行
2. `app/globals.css` — 5,970行
3. `app/styles/light-operating-system.css` — 685行
4. `app/styles/company-pilot.css` — 241行
5. `app/styles/work-os-ia-overrides.css` — 303行

总计7,242行。SHA-256分别为：

- Foundation：`869fea5a5faadc12f9183d88df781c8b377fddde7b13c49bf85a9b896f54c613`
- Globals：`e71d76564cf5c4b04effe64e19583ee754d96e4e7cc650d6764cdd72d6ada265`
- Light OS：`3445ac2a14fc8b1af1b282a86a8317bf5dd2d8334eb57c05fcdb0e36413ce4f2`
- Company Pilot：`2c5ce02bab2fea476267ae1d78c9a19890b604acc001ac9793b8f056164888ff`
- IA：`e18c73bc4d20cdee9a81c13aee2f09a87fdbe42ba67b74aafc02ef28aebab32a`

Foundation与Company Pilot没有本审计所列Shell class selector。Foundation仍提供`:root`旧token、box sizing、body字体/背景；Company Pilot不参与Shell winner。`.workspace-app`当前没有CSS occurrence，只是结构class，不能区分Team/Personal。

Winner判断按真实import order、media applicability、specificity、`!important`与现有computed contract核对。`D/T/M`分别表示1440/1024/390。

## 3. Frozen Team DOM contract

```text
main.page-shell.workspace-app
├─ div.top-nav-wrap.workspace-nav
│  └─ nav.top-nav
│     ├─ div.sidebar-brand-row
│     │  ├─ a.brand-link
│     │  │  ├─ span.brand-mark "AI"
│     │  │  └─ span.brand-copy > strong + small
│     │  └─ button.sidebar-toggle
│     └─ div.nav-links
│        ├─ a.nav-link[.active][aria-current]
│        │  ├─ span.nav-icon
│        │  ├─ span.nav-title
│        │  └─ span.nav-count (conditional)
│        └─ details.workspace-switcher
│           ├─ summary
│           └─ div.workspace-menu
└─ div.shell.workspace-shell
   ├─ p.action-feedback (conditional)
   ├─ div.team-heading-tools
   │  ├─ section.scope-banner.team
   │  │  ├─ div > strong + span
   │  │  └─ div.scope-banner-actions
   │  │     ├─ span.role-chip
   │  │     └─ a.button.ghost (permission conditional)
   │  └─ div.workspace-tools
   │     ├─ button.tool-button.search-trigger
   │     ├─ details.tool-menu (notification)
   │     └─ command/dialog popovers when open
   └─ exactly one current Team View
```

冻结行为：五个Team nav label/href、`aria-current`、Management显隐、WorkspaceSwitcher destinations、SidebarToggle/localStorage、search、notifications、mark-read、ScopeBanner copy/role/management href、query routing全部保持。

## 4. Exact selector occurrence and winner inventory

Specificity使用`(id,class/type,pseudo-element)`三元组。`Mixed`表示该rule仍贡献部分property，但另一些property被后层接管。

### 4.1 Globals base: shell, brand, navigation and switcher

| Selector / occurrence | Media | Spec | Properties | Current winner |
|---|---|---:|---|---|
| `.page-shell` `globals:176` | base | (0,1,0) | `min-height` | D/T/M live |
| `.shell` `globals:180` | base | (0,1,0) | width, margin, padding | D/T live；M width被`globals:5737`后写；max-width由Light:109补充 |
| `.top-nav-wrap` `globals:190` | base | (0,1,0) | sticky/top/z/padding/background/backdrop | 非sidebar routes live；Team desktop的position被`.workspace-nav`覆盖，z-index 30仍live |
| `.top-nav` `globals:199` | base | (0,1,0) | width/flex/gap/padding/border/radius/bg/shadow | generic live；Team由`.workspace-nav .top-nav`组合覆盖 |
| `.brand-link` `globals:213` | base | (0,1,0) | inline-flex/alignment/gap | D/T live；M brand row hidden |
| `.brand-mark` `globals:219` | base | (0,1,0) | display/alignment/bg/color/weight/letter spacing/shadow + 34px sizing | Mixed；size/radius/font由Light:94赢，其他仍live |
| `.brand-copy` `globals:234` | base | (0,1,0) | grid/gap | D/T live |
| `.brand-copy strong` `globals:239` | base | (0,1,1) | 13px/650 | font-size由Light:100的15px赢；weight live |
| `.brand-copy small` `globals:244` | base | (0,1,1) | color/12px/spacing | color/spacing live；12px与Light相同 |
| `.nav-links` `globals:273` | base | (0,1,0) | flex/alignment/gap/wrap | generic live；Team由scoped rules接管 |
| `.workspace-switcher` `globals:280` | base | (0,1,0) | relative positioning | D/T live；M被Light:583隐藏 |
| `.workspace-switcher[open]::after` `globals:284` | base | (0,2,1) | hover bridge position/size/z | D/T live |
| `.workspace-switcher > summary` `globals:294` | base | (0,1,1) | control layout/padding/border/radius/type | D/T live |
| `.workspace-switcher > summary::-webkit-details-marker` `globals:309` | base | (0,1,2) | `display:none` | D/T live |
| `.workspace-menu` `globals:313` | base | (0,1,0) | absolute popover, 250px, padding/border/radius/bg/shadow | D/T live |
| `.workspace-menu-label` `globals:327` | base | (0,1,0) | padding/color/12px | live；font-size与Light:103相同 |
| `.workspace-menu a` `globals:333` | base | (0,1,1) | row layout/padding/radius/12px | live |
| `.workspace-menu a:hover/current` `globals:343` | base | (0,2,1) | selected bg/color | live |
| `.workspace-menu small` `globals:349` | base | (0,1,1) | color/12px | live；font-size与Light相同 |
| `.workspace-menu-divider` `globals:354` | base | (0,1,0) | 1px divider/margin/bg | live |
| `.nav-link` `globals:366` | base | (0,1,0) | inline layout/gap/radius/padding/type/color/transition | Mixed；Team dimensions被scoped Globals/Light覆盖，color/weight/transition仍live |
| `.nav-count` `globals:381` | base | (0,1,0) | count pill complete presentation | live；collapsed positioning另由Globals:563补充 |
| `.nav-link:hover/.active` `globals:397` | base | (0,2,0) | soft bg/accent color/no transform | color live；Team active background被Light:90的(0,3,0)赢 |

### 4.2 Globals Team/sidebar base and collapsed mode

| Selector / occurrence | Media | Spec | Properties | Current winner |
|---|---|---:|---|---|
| `.workspace-nav` `globals:404` | base | (0,1,0) | fixed/inset, 210px, padding, right border, bg, backdrop | D/T position/inset/border live；width/padding/bg由Light:58赢；M由Light:565赢 |
| `.workspace-nav .top-nav` `globals:414` | base | (0,2,0) | full-height vertical rail; remove border/radius/bg/shadow | D/T live；gap由Light:69赢；M尺寸由Light:577补充 |
| `.workspace-nav .brand-link` `globals:428` | base | (0,2,0) | padding | D/T live |
| `.sidebar-brand-row` `globals:432` | base | (0,1,0) | flex/alignment/space-between/gap | D/T live；M hidden byLight:583 |
| `.sidebar-toggle` `globals:439` | base | (0,1,0) | 28px control/border/radius/bg/type | D/T live；M ancestor hidden |
| `.sidebar-toggle:hover/focus-visible` `globals:454` | base | (0,2,0) | border/bg | D/T live |
| `.workspace-nav .nav-links` `globals:460` | base | (0,2,0) | vertical flex/fill/gap | D/T display/direction live；gap由Light:72赢；M display/grid由Light:587赢 |
| `.workspace-nav .nav-link` `globals:468` | base | (0,2,0) | width/min-height/padding | width live；D/T size由Light:75赢；M由Light:594赢 |
| `.workspace-nav .nav-index` `globals:474` | base | (0,2,0) | width/color/12/tabular | display被Light:81隐藏；其余不产生可见结果 |
| `.nav-icon` `globals:481` | base | (0,1,0) | grid/size/radius/bg/color/type | Mixed；Team size/bg/type由Light:84赢，display/radius/color live |
| `.workspace-nav .nav-title` `globals:493` | base | (0,2,0) | flex fill | D/T live |
| `.workspace-nav .workspace-switcher` `globals:497` | base | (0,2,0) | width/margin-top | D/T live；M hidden |
| `.workspace-nav .workspace-switcher > summary` `globals:502` | base | (0,2,1) | width/justify | D/T live |
| `.workspace-nav .workspace-switcher[open]::after` `globals:507` | base | (0,3,1) | popover bridge direction | D/T live |
| `.workspace-nav .workspace-menu` `globals:514` | base | (0,2,0) | popover opens upward/left | D/T live；≤960由Globals:5616切回down/right |
| `.workspace-shell` `globals:521` | base | (0,1,0) | width/max/margin/padding for 210px rail | all widths被后续Light的layout declarations接管 |
| `.workspace-nav/.workspace-shell` `globals:529` | min-width 961 | (0,1,0) | transitions | D/T live；M not applicable |
| `html.sidebar-collapsed .workspace-nav` `globals:537` | min-width 961 | (0,2,1) | 72px collapsed width/padding | D/T live |
| `html.sidebar-collapsed .workspace-shell` `globals:542` | min-width 961 | (0,2,1) | 72px left margin | D/T live when collapsed |
| collapsed brand/nav family `globals:546–583` | min-width 961 | (0,3,1) to (0,3,3) | stack brand; hide copy/index/title; center links; badge/switcher compact | D/T live when collapsed |

### 4.3 Shell utilities and context

| Selector / occurrence | Media | Spec | Properties | Current winner |
|---|---|---:|---|---|
| `.action-feedback` `globals:1188` | base | (0,1,0) | status margin/padding/border/radius/bg/type | live; shared, not a 5.1B visual target |
| `.workspace-tools` `globals:1913` | base | (0,1,0) | relative/z/flex/right/gap/margin | live; shared across Team/Personal |
| `.tool-button` `globals:1922` | base | (0,1,0) | compact control layout/border/radius/bg/type | live; shared |
| `.tool-button:hover/focus` `globals:1937` | base | (0,2,0) | border/bg | live |
| `.tool-button kbd` `globals:1942` | base | (0,1,1) | metadata color/12px | live |
| `.tool-menu` + summary/marker/popover `globals:1946–1973` | base | (0,1,0) to (0,1,2) | relative details and elevated popover | live; shared |
| `.scope-banner` `globals:2470` | base | (0,1,0) | flex/gap/margin/padding/full border/radius/bg | Team + Personal live；Team bg/border partially overridden bynext rule |
| `.scope-banner > div/strong/span` `globals:2481–2489` | base | (0,1,1) | internal grid/type/colors | live |
| `.scope-banner.team` `globals:2493` | base | (0,2,0) | Team border/bg | Team live; exact Team-only retirement candidate |
| `.scope-banner-actions` `globals:2497` | base | (0,1,0) | forced flex/column flow/alignment/gap | Team live; exact Team-only retirement candidate |
| `.scope-banner-actions .button` `globals:2503` | base | (0,2,0) | compact padding/12px | Team live; candidate for scoped tertiary action |
| `.role-chip` `globals:2507` | base | (0,1,0) | neutral chip padding/radius/bg/type | Team + Personal live；keep shared |
| `.team-heading-tools` `globals:2525` | base | (0,1,0) | grid `1fr auto`, start, 10px | Team-only live; retire/move |
| `.team-heading-tools .workspace-tools` `globals:2531` | base | (0,2,0) | 2px top margin | Team-only live; retire/move |

### 4.4 Globals responsive occurrences

| Selector / occurrence | Media | Spec | Properties | Current winner |
|---|---|---:|---|---|
| `.workspace-nav` `globals:5577` | max 960 | (0,1,0) | sticky top layout/background | 390被later Light:565完全取代；不适用于1024/1440 |
| `.workspace-nav .top-nav` `globals:5587` | max 960 | (0,2,0) | horizontal card dimensions/border/bg | 390 width/height/margin/padding被Light:577覆盖；border/radius/bg/gap仍live |
| `.workspace-nav .nav-links` `globals:5598` | max 960 | (0,2,0) | row/wrap/width | 390 display/layout被Light grid接管，残余flex declarations inert |
| `.workspace-nav .nav-link` `globals:5605` | max 960 | (0,2,0) | auto width/36px | 390 width仍live；min-height被Light:594赢 |
| `.workspace-nav .workspace-switcher/menu` `globals:5610–5616` | max 960 | (0,2,0) | top-nav placement/down-right menu | 390 switcher hidden；otherwise ≤960 live |
| `.workspace-shell` `globals:5623` | max 960 | (0,1,0) | centered 1180/padding | 390被Light:615赢 |
| `.top-nav/.nav-links/.workspace-switcher` `globals:5629–5638` | max 960 | (0,1,0) | generic top-nav stacking | Team 390 partly matched，scoped Light controls final shell |
| `.shell` `globals:5737` | max 960 | (0,1,0) | `min(100%-24px,1180px)` | 390 width matched but later `.workspace-shell` wins width |
| `.workspace-tools/.tool-button` `globals:5775–5781` | max 620 | (0,1,0) | stretch/equal controls | 390 live; shared |
| `.team-heading-tools` `globals:5785` | max 620 | (0,1,0) | one column | 390 live; Team-only retire/move |
| `.scope-banner/.scope-banner-actions` `globals:5788–5794` | max 620 | (0,1,0) | vertical context/actions | 390 live; base scope shared, actions Team-only |
| `.workspace-nav .nav-index` `globals:5836` | max 620 | (0,2,0) | hidden | same result asLight base |

### 4.5 Light OS and IA occurrences

| Selector / occurrence | Media | Spec | Properties | Current winner |
|---|---|---:|---|---|
| `.workspace-nav` `Light:58` | base | (0,1,0) | 224px/padding20×14/bg | D/T winner；M被Light:565 |
| `.workspace-shell` `Light:63` | base | (0,1,0) | 1280 width/max/margin/padding28/72 | D winner；T width/margin被Light:515；M被Light:615 |
| `.workspace-nav .top-nav` `Light:69` | base | (0,2,0) | gap28 | D/T/M winner |
| `.workspace-nav .nav-links` `Light:72` | base | (0,2,0) | gap3 | D/T winner；M gap2 byLight:587 |
| `.workspace-nav .nav-link` `Light:75` | base | (0,2,0) | 46px/padding10×12/radius9/14px | D/T winner；M byLight:594 |
| `.workspace-nav .nav-index` `Light:81` | base | (0,2,0) | hidden | D/T/M winner |
| `.workspace-nav .nav-icon` `Light:84` | base | (0,2,0) | 24px/transparent/15px | D/T winner；M size byLight:610 |
| `.workspace-nav .nav-link.active` `Light:90` | base | (0,3,0) | selected bg + left accent inset | D/T winner；M shadow direction byLight:607 |
| `.brand-mark` `Light:94` | base | (0,1,0) | 38px/radius10/12px | D/T winner |
| `.brand-copy strong` `Light:100` | base | (0,1,1) | 15px | D/T winner |
| `.brand-copy small/.workspace-menu small/.workspace-menu-label` `Light:103` | base | (0,1,0/1) | 12px | same final value asGlobals |
| `.shell` `Light:109` | base | (0,1,0) | max-width1280 | D/T/M live |
| `.workspace-shell` `Light:515` | max 1100 | (0,1,0) | width `100%-260`, left240/right20 | 1024 winner；390 superseded bylater breakpoints |
| `.workspace-shell` `Light:540` | max 960 | (0,1,0) | centered `100%-32`, top18 | 390 superseded byLight:615 |
| `body` `Light:559` | max 720 | (0,0,1) | bottom padding76 | 390 winner; bottom-nav safety contract |
| `.workspace-nav` `Light:565` | max 720 | (0,1,0) | fixed bottom/z60/72px/full width/padding/border/bg | 390 winner |
| `.workspace-nav .top-nav` `Light:577` | max 720 | (0,2,0) | full size, zero margin/padding | 390 winner for listed props |
| brand row/switcher `Light:583` | max 720 | (0,2,0) | hidden | 390 winner |
| `.workspace-nav .nav-links` `Light:587` | max 720 | (0,2,0) | grid/5 columns/full size/gap2 | 390 winner except columns byIA:267 |
| `.workspace-nav .nav-link` `Light:594` | max 720 | (0,2,0) | vertical 58px control/padding/radius8/12px | 390 winner |
| `nth-of-type(n+6)` `Light:604` | max 720 | (0,3,0) | hide secondary overflow | 390 winner |
| `.workspace-nav .nav-link.active` `Light:607` | max 720 | (0,3,0) | top accent inset | 390 winner |
| `.workspace-nav .nav-icon` `Light:610` | max 720 | (0,2,0) | 22px/15px | 390 winner |
| `.workspace-shell` `Light:615` | max 720 | (0,1,0) | full width/margin0/padding16×14×30 | 390 winner |
| `.team-heading-tools` `Light:620` | max 720 | (0,1,0) | gap10 | same asbase; Team-only retire/move |
| `.scope-banner` `Light:623` | max 720 | (0,1,0) | padding14 | 390 winner; shared Personal/Team rule, keep |
| `.workspace-nav .nav-links` `IA:267` | max 720 | (0,2,0) | auto-fit min58 columns | 390 final columns winner |

## 5. Responsive current winner and 5.1B target

Current computed baseline：

| Contract | 1440 current | 1024 current | 390 current |
|---|---|---|---|
| `.workspace-nav` | fixed, 224px, z30 | fixed, 224px, z30 | fixed bottom, 390px, z60 |
| `.workspace-shell` | 1168px; max1280; padding28/0/72 | 764px; max1280; padding28/0/72 | 390px; max1280; padding16/14/30 |
| `.nav-links` | flex | flex | grid; IA auto-fit; five visible + hidden overflow track |

5.1B必须采用以下一个明确matrix：

| Shell item | 1440 | 1024 | 390 |
|---|---|---|---|
| Sidebar/nav mode | persistent 224px left rail | persistent 224px left rail | fixed bottom navigation |
| Content | max1280; computed约1168px | computed约764px | full width |
| Main gutter | rail→canvas 24px；top32/bottom72 | left240/right20；top24/bottom64 | inline16；top20/bottom32 |
| Nav | vertical; 5 role-aware links | vertical; no compact icon-only rail | exactly 5 visible columns; secondary overflow stays hidden |
| Brand | full product name + `团队协作` | same | hidden with sidebar row |
| Workspace switcher | bottom of rail; compact control | same | hidden; no route/behavior change |
| Scope context | flat metadata rail, no card radius; role/management action remain | same | readable stacked context, no text deletion |
| WorkspaceTools | right-aligned tertiary controls, no surrounding card | same; may wrap as one clear second row | full-width utility row below context |
| Bottom nav | none | none | 72px + `env(safe-area-inset-bottom)`; body reserve 84px + safe area |
| Safe area | n/a | n/a | bottom nav padding and body reserve consume safe-area inset |
| Body padding | none from Team shell | none from Team shell | bottom reserve only |

Width proportions remain becausePhase 5.0 already judged224/1168 and224/764合理。5.1B改变hierarchy/surface/gutter rhythm，不借视觉重做改IA或把1024变icon rail。

## 6. V5 CSS architecture and token contract

### File plan

5.1B只创建两个文件：

```text
app/styles/v5/tokens.css
app/styles/v5/team-shell.css
```

不创建`primitives.css`。全站`.button/.card/input/select/textarea/.status-pill`仍跨Personal、Settings、Login、Management；本阶段直接切换会违反untouched contract。真正可复用primitive在5.2/5.3出现第二个稳定consumer时再建立。

`layout.js`建议顺序：Foundation → V5 tokens → Globals → Light OS → Company Pilot → IA → V5 Team Shell。最后一个文件只允许`.team-workspace-app ...` bounded selectors；禁止裸`.workspace-nav/.button/.card`，并同步retire下表Team-only旧owner。因此它是Team owner，不是同selector EOF override stratum。

### Semantic tokens and first-pass values

Tokens放`:root`是安全的；变量本身不改变任何页面，只有V5 owner消费后才产生视觉变化。不得覆盖`--bg/--panel/--ink/--accent`。

```text
Surface: --v5-bg-app #f4f5f2; --v5-bg-canvas #fbfcf9;
         --v5-bg-subtle #eef1ed; --v5-bg-elevated #ffffff;
         --v5-bg-selected #e4eee8
Text:    --v5-text-primary #18211c; --v5-text-secondary #5f6963;
         --v5-text-tertiary #7b847f
Border:  --v5-border-subtle #dce2dd; --v5-border-strong #bcc8c0
Accent:  --v5-accent #245f49; --v5-accent-hover #1c4d3b;
         --v5-accent-soft #e4eee8
Status:  --v5-status-success #2f6a52; --v5-status-warning #9a671f;
         --v5-status-danger #a84737; --v5-status-info #456b83
Spacing: --v5-space-1 4px; --v5-space-2 8px; --v5-space-3 12px;
         --v5-space-4 16px; --v5-space-5 24px;
         --v5-space-6 32px; --v5-space-7 48px
Radius:  --v5-radius-control 8px; --v5-radius-card 10px;
         --v5-radius-panel 12px; --v5-radius-overlay 14px;
         --v5-radius-full 999px
Type:    --v5-type-display 40px/1.08 700;
         --v5-type-h1 32px/1.15 700; --v5-type-h2 22px/1.28 680;
         --v5-type-h3 17px/1.4 650; --v5-type-body 14px/1.6 400;
         --v5-type-small 12px/1.5 450; --v5-type-label 12px/1.4 650;
         --v5-type-metric 28px/1.1 700
Shadow:  --v5-shadow-popover 0 12px 30px rgba(24,33,28,.10);
         --v5-shadow-overlay 0 24px 64px rgba(24,33,28,.18)
Motion:  --v5-motion-fast 140ms ease; --v5-motion-base 180ms ease
```

5.1B只消费Shell需要的App/Subtle/Elevated/Selected、text、border、spacing、control/popover、Small/Label/Body与motion。H1/H2/Card/Overlay tokens可定义但不用于重做Today body、Project card、Drawer或Dialog。

### Surface and radius mapping

| Element | V5 surface | Border/shadow | Radius |
|---|---|---|---|
| application background | App | none | 0 |
| main canvas | Canvas | none | 0 |
| desktop rail | Subtle | one right divider, no shadow | 0 |
| active nav | Selected | one accent edge + soft fill | control 6–8 |
| inactive nav | Interactive/transparent | none | control 6–8 |
| workspace switcher | control on Subtle | subtle control border | control 8 |
| workspace menu | Elevated | subtle border + popover shadow | panel 12 |
| Scope context | Subtle metadata rail | divider preferred, no full outline/shadow | 0 |
| WorkspaceTools | transparent; controls tertiary | control borders only | control 8 |

Shell structural bordered containers before：sidebar 1 + ScopeBanner 1 = `2`；rounded structural containers：ScopeBanner = `1`。Target：sidebar divider 1 + scope divider 1 = `2` bordered edges，但full bordered container `0`、rounded structural container `0`。Today当前13 bordered/8 rounded不属于5.1指标，留5.2。

## 7. Primitive, button, icon and identity decisions

- **Global primitive switch: NO.** `.card/.button/input/select/textarea/.status-pill`保持当前winner与computed diff 0。
- **Button class migration: NO.** 保留`.button`与`.button.ghost`。Scope管理入口在`.team-workspace-app .scope-banner-actions .button.ghost`内表现为tertiary；不重命名class、不新增全站secondary schema。
- **Icons: KEEP glyphs.** `⌂ ▦ ↺ ＋ ◎`不阻塞Shell；5.1B只调整icon background/size/weight。新增icon library=`NO`。
- **Brand: KEEP copy.** `AI`、`珠峰 AI Work OS`、`团队协作`表达产品身份；workspace switcher表达当前workspace。内容不重复删除，只降低mark装饰权重并压缩switcher surface。
- **ScopeBanner: FLATTEN TO CONTEXT RAIL.** 文案、role、permission与management href冻结；只改surface、spacing、alignment。
- **WorkspaceTools: SHELL-LEVEL PRESENTATION ONLY.** 可改位置、weight、tool/popover chrome；search/notification/mark-read/data contract不动。

## 8. Legacy retirement plan

| Selector family | Current owner/winner | V5 owner | 5.1B action |
|---|---|---|---|
| `.team-heading-tools` base + ≤620 + Light≤720 | Globals:2525/5785 + Light:620 | `v5/team-shell.css` | **RETIRE IN 5.1B**：删除这三处完整Team-only declarations |
| `.team-heading-tools .workspace-tools` | Globals:2531 | `v5/team-shell.css` | **RETIRE IN 5.1B** |
| `.scope-banner.team` | Globals:2493 | scoped Team context rail | **RETIRE IN 5.1B** |
| `.scope-banner-actions` + `.button` | Globals:2497/2503 + Globals:5794 | scoped Team context rail | **RETIRE IN 5.1B**；当前consumer只有Team ScopeBanner |
| `.workspace-nav/.workspace-shell` base/responsive | property composite across Globals + Light | `.team-workspace-app > ...` | **DEFER legacy deletion**：Personal/Management/Workflow仍依赖；V5使用unique Team root bridge，后续Personal/support迁移后统一退役 |
| `.workspace-nav .top-nav/.nav-links/.nav-link/.nav-icon/.active` | Globals structure + Light presentation + IA mobile columns | scoped Team nav | **DEFER legacy deletion** for untouched consumers；5.1B不得写裸同名selector |
| collapsed sidebar family | Globals min961 | scoped Team collapse only where target value changes | **KEEP**；behavior contract稳定，避免无收益复制；未来App Chrome convergence再收口 |
| brand generic family | Globals + Light | Team scoped deltas only | **KEEP** for Auth/Personal/support；不得删除generic owner |
| switcher/menu generic family | Globals | Team scoped deltas only | **KEEP**；popover行为与其他routes共用 |
| `.scope-banner` base/children + Light mobile padding | Globals + Light | shared legacy | **KEEP** for Personal；Team由root-scoped complete presentation覆盖 |
| `.role-chip` | Globals shared | shared legacy + Team scoped neutral delta | **KEEP** |
| `.workspace-tools/.tool-button/.tool-menu` | Globals shared | shared legacy + Team scoped deltas | **KEEP**；Personal later migration前不移动 |
| `.page-shell/.shell/.action-feedback` | Globals + Light shared | legacy | **KEEP**；not a Shell visual redesign target |
| IA `.workspace-nav .nav-links` ≤720 | IA final mobile columns | legacy Personal/support | **KEEP/DEFER**；Team scoped exact 5-column rule必须胜出，不删除IA直到其他consumers迁移 |

这不是“旧winner + V5同名selector”双写：V5 owner必须全部以唯一`.team-workspace-app`root开头；能确认Team-only的旧rules同commit删除，跨surface legacy rules保留给未迁consumer并明确有后续退役点。

## 9. Screenshot change contract

### Approved direct targets — 9 PNG

- `today-desktop-1440.png`、`today-tablet-1024.png`、`today-mobile-390.png`
- `projects-desktop-1440.png`、`projects-mobile-390.png`
- `review-desktop-1440.png`、`review-mobile-390.png`
- `tools-desktop-1440.png`、`tools-mobile-390.png`

这些只允许outer chrome、canvas position/gutter、Scope context、WorkspaceTools与nav发生intentional diff；page body object/card/timeline/content不得被重新设计。

### Conditional overlay targets — maximum 4 PNG

- `today-task-drawer-desktop-1440.png`、`today-task-drawer-mobile-390.png`
- `today-result-dialog-desktop-1440.png`、`today-result-dialog-mobile-390.png`

只有首次no-update run证明diff局限于半透明/blur backdrop下的outer shell时才允许定向更新。`.task-edit-drawer-panel`、`.form-dialog`、fields/buttons/content必须diff 0；否则是回归，不得更新。

### Untouched — exact 25 PNG, diff 0

- Personal（14）：`personal-today-desktop-1440.png`、`personal-today-tablet-1024.png`、`personal-today-mobile-390.png`、`personal-projects-desktop-1440.png`、`personal-projects-mobile-390.png`、`personal-content-desktop-1440.png`、`personal-content-mobile-390.png`、`personal-knowledge-desktop-1440.png`、`personal-knowledge-mobile-390.png`、`personal-runs-desktop-1440.png`、`personal-runs-mobile-390.png`、`personal-review-desktop-1440.png`、`personal-review-tablet-1024.png`、`personal-review-mobile-390.png`
- Login（2）：`login-desktop-1440.png`、`login-mobile-390.png`
- Members（2）：`members-desktop-1440.png`、`members-mobile-390.png`
- Workflow Settings（2）：`workflow-settings-desktop-1440.png`、`workflow-settings-mobile-390.png`
- Integrations（2）：`integrations-desktop-1440.png`、`integrations-mobile-390.png`
- Management Dashboard（3）：`management-dashboard-desktop-1440.png`、`management-dashboard-tablet-1024.png`、`management-dashboard-mobile-390.png`

总数：9 direct + 4 conditional + 25 untouched = 38。5.1B禁止全量`--update-snapshots`。

## 10. Computed-style contract migration

只允许修改三个Team JSON：`computed-styles-{desktop-1440,tablet-1024,mobile-390}.json`。三个`personal-management-computed-styles-*`必须diff 0。

现有对象处理：

- `workspaceShell`：允许layout target变化；desktop/tablet width/max-width维持1168/764与1280，mobile padding预计从`16px 14px 30px`变为`20px 16px 32px`。
- `workspaceNav`：position/z-index/width维持fixed/30/224与mobile fixed/60/390；可新增`height/padding/background-color/border-right-width/border-top-width`保护Shell surface。
- `navLinks`：desktop/tablet继续flex；mobile明确5列，可更新`grid-template-columns`并新增`gap/height`。
- `primaryButton`、`ghostButton`、`todayTaskRow`、`taskDrawer`、`taskDrawerPanel`、`dialog`、`card/projectContainer`：全部字段必须diff 0。特别是Drawer panel与Dialog不属于5.1。

5.1B流程：先运行no-update visual → 记录仅批准targets失败 → 人工review 1440/1024/390 before/after/diff → 定向更新9个direct targets、必要时最多4个backdrop targets及3个Team computed JSON → 全量visual → 立即第二次全量visual，diff 0。

## 11. Exact Phase 5.1B file plan

允许且预期：

```text
app/layout.js
app/styles/v5/tokens.css                 NEW
app/styles/v5/team-shell.css             NEW
components/TeamWorkspace.js              one root class only
app/globals.css                          retire only listed Team-only rules
app/styles/light-operating-system.css     retire only listed Team-only rules
tests/visual/visual-baseline.visual.spec.mjs
tests/visual/__snapshots__/approved targets only
docs/PHASE5_DESIGN_SYSTEM_SPEC.md
docs/PHASE5_VISUAL_ROADMAP.md
docs/CODEX_RESULT.md
```

`work-os-ia-overrides.css`默认不改；它继续服务未迁surface，Team scoped rule隔离其mobile winner。`company-pilot.css`、`foundation.css`默认不改。`primitives.css`、任何View body CSS、actions/backend/database/Migration/package dependency均不在5.1B。

## 12. Baseline verification

- `npm test`: `126/126 PASS`
- `npm run build`: `PASS`
- `npm run test:browser`: `15/15 PASS`
- `npm run test:visual`: `42 passed / 12 skipped`
- PNG: `38/38 PASS`, diff 0
- Computed contracts: `6/6 PASS`
- 390 Task Drawer real pointer click: PASS
- pageerror / console error / ReferenceError / horizontal overflow: `0`
- Snapshot update: `NONE`

本轮CSS/JSX/product/test/snapshot/fixture modification：`NONE`。唯一仓库修改为本审计与阶段文档。

## 13. Gate

**PHASE 5.1B READY: YES.**

唯一强制实现条件：先增加`team-workspace-app`语义root，再写bounded Team selectors；不得用裸global selector、route-dependent`:has()`或全量snapshot update绕过隔离。5.1A不授权自动开始5.1B。
