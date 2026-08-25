# Phase 5.0 — Visual Product Direction Audit

日期：2026-08-25

分支：`codex/opc-visual-system-v5`

源码基线：`189ba2e557e3b249d9377e36a315ba2967d8f710`

## Executive Summary

**PHASE 5.0 VERDICT: `VISUAL DIRECTION READY`**

**PRIMARY VISUAL DIRECTION: `Precision Work OS`**

当前产品已经具备可信、克制、可用的浅色基础，但还不像成熟 Work OS。核心原因不是缺少渐变、图标或动效，而是大部分信息层级依赖“再套一个有边框、圆角、浅背景的容器”表达。页面中的主任务、辅助状态、表单、说明、管理入口经常拥有相近的视觉重量，导致用户需要阅读整个页面后才能判断“现在最该做什么”。

Phase 5不应把系统改成另一套通用SaaS模板，也不应直接重写7,242行CSS。推荐建立小型V5语义token层，并按Team Shell → Team Today → Projects/Task interaction → Team secondary → Personal parity → support surfaces逐View迁移。迁移一处时必须同时收回该处legacy selector ownership，禁止新增第六个全局EOF override层。

## 1. Evidence and Method

本审计实际查看了现有全部38张PNG baseline，包括Team、Personal、Settings、Login与Management的390/1024/1440状态；额外使用现有deterministic fixture只读渲染Team Today与Projects，核对DOM、computed typography和首屏/全页容器数量。没有连接真实生产账号、真实Supabase写入或真实飞书。

关键事实：

- Desktop shell：224px fixed sidebar；1440下主内容1168px；1024下764px。
- Mobile shell：390px主内容362px，固定Bottom Navigation。
- Team Today标题：desktop 34/700，mobile 26/700；Section title 17/700；Body 14/400；secondary/label/caption 12/400。
- Primary button：14px、8px radius；ghost button实际可低至12px。
- Team Project container：22px padding、12px radius、实体surface。
- Dialog：desktop 560px/mobile 356px、14px radius；Task Drawer：desktop 460px，mobile全宽。
- CSS仍为五层：foundation → globals legacy → Light OS → Company Pilot → IA overrides；共7,242行、1,219 rules、1,542 selector entries、256 duplicate exact selectors。
- Phase 3统计的34种正spacing与21种radius仍是当前视觉事实；Phase 5.0没有改token。

量化Card Soup采用一个明确口径：在`.workspace-section`内，统计rendered且面积大于4,000px²的`section/article/aside/div/details`；border、radius、button和status按computed style与语义class计数。该数字用于比较视觉负担，不等于组件总数。

## 2. Why It Does Not Yet Feel Like a Mature Work OS

1. 页面有稳定模块，但缺少稳定“工作焦点”。Today的计划状态、Top 3、快速记录、任务地图、提醒、AI建议和结果几乎都由同等级容器呈现。
2. Card是默认组织方式，而不是只在需要边界、选择或升层时使用。
3. 标题层级已初步建立，但12px辅助文字、label、caption和ghost action使用过多；内容密集时可读性下降。
4. Primary action在Today较清楚，但Projects、Knowledge与Settings内多个按钮共享相似重量。
5. Desktop sidebar具备产品壳，但Settings存在sidebar shell与top horizontal shell两套表现；系统第一印象不连续。
6. Mobile主要是桌面布局依次stack。Team Today尚可，Personal Projects timeline、Management和长设置表单仍显得是桌面内容压窄。
7. 状态、角色、分类、范围与计数都倾向使用chip/pill，降低真正风险状态的信号强度。
8. AI目前视觉表达相对克制，这是优点；但AI建议与普通说明常只靠小标签区分，workflow role还不够明确。

## 3. Design Principles Verdict

| Candidate principle | Verdict | 当前证据与Phase 5解释 |
|---|---|---|
| Operating System, Not Card Dashboard | ADOPT | 当前Today/Projects存在Card Soup；未来以workspace、list、divider和object detail组织。 |
| Hierarchy Before Decoration | ADOPT | 当前层级主要靠容器；先建立type/action/surface roles。 |
| Fewer Containers | ADOPT | 必须减少嵌套border，但保留真正的interactive/elevated boundary。 |
| Restrained Color | ADOPT | 现有绿色基础可保留；状态色改为语义信号而非模块装饰。 |
| One Primary Action per Context | ADOPT | Page、Drawer、Dialog分别只能有一个默认primary。 |
| Consistent Density | ADOPT | 工作工具保持14px主体密度，但消除无规则的padding与小字。 |
| Quiet Premium | ADOPT | 高级感来自比例、对齐、字重和interaction state，不增加AI glow。 |
| Mobile Is Same Product | ADOPT | 信息优先级一致，布局模式允许不同；不能只做纵向堆叠。 |

## 4. P0 / P1 Page Scores

评分1–5；`5`表示当前已形成稳定且成熟的视觉语言，不代表功能完整度。

| Surface | Hierarchy | Type | Spacing | Containers | Actions | Navigation | Density | Status | Consistency | Responsive | Total / 50 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Team Today | 3 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 3 | 3 | **29** |
| Team Projects | 2 | 3 | 2 | 1 | 2 | 3 | 2 | 3 | 2 | 2 | **22** |
| Task Drawer | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 3 | **29** |
| Team Review | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 3 | 4 | **35** |
| Team Tools | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | 3 | 3 | **28** |
| Personal Today | 2 | 3 | 2 | 1 | 2 | 3 | 2 | 2 | 2 | 2 | **21** |
| Personal Projects | 2 | 3 | 2 | 1 | 1 | 3 | 1 | 2 | 2 | 1 | **18** |
| Personal Knowledge | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 3 | 3 | 3 | **28** |
| Personal Review | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 3 | 4 | 4 | **36** |

### Per-surface issue ownership

| Surface | Main issue | Severity | Scope | Future owner |
|---|---|---|---|---|
| Team Today | 六个工作区块接近同权，Top 3没有压过辅助信息 | High | System + Page | V5 tokens/surface + Team Today owner |
| Team Projects | Project→summary→task→form→details多层容器与同权action | Critical visual | Pattern + Page | Project workspace + task pattern owners |
| Task Drawer | 长表单可用，但保存/结果/评论关系不够明确；mobile首屏看不到action footer | High | Pattern | Drawer/form/action owners |
| Team Review | 阅读节奏最好，但daily/weekly/evidence仍缺少明确摘要层 | Medium | Page | Review owner |
| Team Tools | 六张等权入口卡使“最常用/管理员/辅助”无区别 | High | Pattern + Page | Tool launcher + Tools owner |
| Personal Today | hero、metrics、focus、attention、calendar、projects、runs均为card | Critical visual | System + Page | Personal Today after Team parity |
| Personal Projects | timeline、scope tabs、project tabs、project card、task card、编辑控件同时竞争 | Critical visual | Pattern + Page | Project patterns after Team migration |
| Personal Knowledge | 状态复杂但入口平铺；workflow progression不够突出 | High | Interaction + Page | Knowledge owner |
| Personal Review | 结构清晰但过于空白，缺少evidence grouping与可扫读摘要 | Medium | Page | Review owner |

### P2 support-surface findings

| Surface | Current visual evidence | Severity | Future owner |
|---|---|---|---|
| Members | Desktop使用top shell而非Workspace sidebar；mobile每个成员成为超长表单Card | High consistency | App shell + member form |
| Workflow Settings | Desktop grid可用；mobile顺序stack但Bottom Nav横切长表单，field group层级弱 | High mobile | Settings form + shell |
| Integrations | Desktop信息完整；mobile飞书接入步骤仍保留双栏，文字被压成极窄列 | Critical mobile | Integration page responsive |
| Login | 当前最克制、层级清楚的surface之一；主要缺少与App Chrome的身份连续性 | Low-Medium | Auth owner |
| Management | Desktop/1024/390都是超长Dashboard；mobile字体与cards缩小后仍需读完整页面 | Critical visual | Management patterns, after core Team |

## 5. Top 10 Systemic Visual Problems

1. **Container parity flattens hierarchy**：重要任务与辅助说明常使用同一套border/radius/surface。
2. **Card Soup**：Card是默认布局单位，导致card-inside-card与panel-inside-card。
3. **Action hierarchy is incomplete**：Projects与Knowledge同一上下文出现多个相似重量操作。
4. **Typography is numeric, not fully semantic**：34/17/14/12形成基础，但H2/H3/card title/label职责仍混用，12px范围过大。
5. **Spacing rhythm is literal-driven**：34种spacing使8/10/12/14/16/18/20/22等相邻值缺少角色。
6. **Radius and surface roles are ambiguous**：21种radius让control/card/panel/overlay没有稳定层级。
7. **Shell continuity breaks on support routes**：Team workspace使用fixed sidebar，Members/Integrations使用top shell，Workflow Settings又回到sidebar。
8. **Status semantics lose signal**：角色、范围、分类、状态、数量都使用浅色pill；danger/warning无法形成足够对比。
9. **Mobile is often stacked desktop**：长表单、timeline与management grid没有按任务优先级重组；固定导航也会切断内容阅读。
10. **Overlay patterns lack one shared action model**：Drawer适合持续任务工作，Dialog适合创建/确认，但footer、secondary action与mobile full-screen规则未统一。

## 6. Visual Problem Map

### System level

- Token：两套`:root`仍以同名变量覆盖；没有V5语义角色。
- Typography：缺少Display/H1/H2/H3/Body/Small/Label明确contract。
- Spacing：34个literal positive values，没有bounded rhythm。
- Radius：21个literal values，没有control/card/overlay role。
- Surface：白色、off-white、浅绿与transparent混用，层级含义不稳定。
- Border：承担了过多分组职责；divider与spacing用得不足。
- Button/input：基础可用，但primary/secondary/tertiary与危险操作没有完整系统。
- Status：色彩与pill形态同时承担状态、范围、角色、分类，语义过载。

### Shell level

- Sidebar稳定但像route list，command/search与当前context没有成为统一系统chrome。
- Scope banner在mobile占据首屏大块空间，真实工作内容出现过晚。
- Settings shell存在两套导航结构。
- 1440与1024宽度合理；390的主要问题不是overflow，而是优先级和固定导航遮挡阅读节奏。

### Pattern level

- Card/Panel：缺少何时需要边界的规则。
- Section header：数字index、eyebrow、icon badge、title的组合不统一。
- Toolbar：页面操作与对象操作经常处于同一行、同一按钮重量。
- Task row：Team Today相对克制；Projects中的Task编辑器过度展开。
- Drawer/Dialog：应形成“持续对象工作”与“短事务提交”的明确分工。
- Form：label偏轻、字段组分段不足、footer与danger区域不统一。

### Page level

- Today：需要从六块dashboard转为Today Command Center。
- Projects：需要从项目容器转为Project Workspace。
- Knowledge：需要workflow progression，而不是状态入口平铺。
- Review：需要evidence/reflection/decision阅读节奏。

## 7. Card Soup Audit

### Team Today

1440×900首屏：5个大面积bordered containers、3个rounded containers、1个显式button、3个status/scope badges。完整rendered page：13个bordered containers、8个rounded containers、2个button、3个badge。

未来处理：

- `today-plan-status`：**KEEP / flatten surface**，作为command status bar，不做card。
- `today-focus-surface`：**KEEP**，唯一主要工作surface。
- `today-quick-add`：**KEEP / lower elevation**，作为utility rail。
- `today-task-map`：**REMOVE BORDER / use divider**。
- `today-attention-strip`：**MERGE**等待与AI建议，使用priority list。
- `today-result-strip`：**REMOVE BORDER / spacing only**，作为day log。
- `daily-plan-panel`：**KEEP as expanded detail**，只在展开时形成边界。

### Team Projects

1440×900首屏：5个大面积bordered containers、4个rounded containers、5个buttons、2个status badges。完整rendered page：13个bordered containers、9个rounded containers、12个buttons、2个status badges。

未来处理：

- outer `team-project-card`：**KEEP**，但应成为workspace canvas，不是一个大Card。
- health/collaboration summary：**MERGE / use divider**，形成单一project facts rail。
- task list：**KEEP**；单task默认使用row，选中后才进入detail surface。
- milestone/risk/decision：**FLATTEN**为同一object navigation，避免三张折叠卡。
- member panel：**REMOVE BORDER or move to contextual panel**。
- delivery enable card：**KEEP only when actionable**，普通说明不需要独立Card。

结论：**CARD SOUP = CONFIRMED**。它已经增加扫描成本，特别是Projects和Personal Today/Projects；不是单纯“看起来不够高级”。

## 8. Typography Audit

当前Team Today computed map：

| Role in current UI | Desktop | Mobile | Issue |
|---|---|---|---|
| Page title | 34/700/1.08 | 26/700/1.08 | 基础正确，但不同页面H1/H2标签不统一 |
| Section title | 17/700/1.55 | same | 与card title距离过近 |
| Task/card title | 14/650/1.55 | same | 密集工具可用，但不能同时承担H3 |
| Body | 14/400/1.55 | same | 合理基础 |
| Secondary/caption/label | 12/400/1.55 | same | 使用面过大，mobile可读性与动作识别不足 |
| Metric | 19/700/1.55 | same | 与section title接近，数据层级不足 |
| Ghost/action label | 可低至12/600 | same | secondary action仍像小标签，不像操作 |

未来语义层建议：Display 36–44；H1 28–34；H2 20–24；H3 16–18；Body 14–16；Small 12–13；Label 12–13且600；Metric 24–32并使用tabular figures。中文不引入装饰性serif作为全局；Review/Knowledge可通过measure与spacing获得editorial感。

## 9. Navigation and Page Shell

- Desktop 224px sidebar + 1168px content在1440下比例合理，主问题是层级，不是宽度。
- 1024保留sidebar并收敛到764px，Today表现稳定；复杂Project controls开始拥挤。
- 390使用Bottom Navigation是正确模式，但scope/banner、search与page title叠加使首要工作内容出现太晚。
- Team与Personal主导航视觉相近；Settings/Integrations/Members的top-shell变体破坏系统连续性。
- 管理态势与日常工作同列会让role-only surface看起来像所有人主任务；应保留权限，不改变IA，但视觉上降为workspace switch/context action。

当前navigation能让人理解模块，却不足以建立“操作系统”第一印象。V5需要稳定的App Chrome：brand/workspace、primary work modules、global command/search、notification、context role和account/switcher各有固定位置。

## 10. Forms, Dialog and Drawer

现有input/select/textarea在14px、8px radius和白色surface上具备一致基础。问题集中在结构：

- label均为12px muted，重要字段与辅助字段无层级。
- Project页面把编辑表单永久展开，工作对象与配置表单混在一起。
- Drawer保存任务、提交结果、评论三个动作分布接近，Primary context不够稳定。
- Mobile Drawer采用全屏是正确方向，但action footer不在初始视口，长表单缺少sticky contextual footer。
- Result Dialog是短事务，居中/全屏宽度和单primary结构合理。

**Drawer应成为Work OS核心interaction pattern。** Desktop用于查看/编辑持续对象并保持列表上下文；mobile变为full-screen sheet。Dialog只处理创建、确认、短提交；简单字段优先inline，不为所有事情弹窗。

## 11. Page Direction

### Team Today → Today Command Center

- 上层只保留今日状态、唯一primary和最重要异常。
- Top 3成为主canvas；Quick Capture成为低权utility rail。
- Task Map、Attention、Results从三张Card降为连续工作日志/列表。
- AI通过“证据建议→下一步”workflow出现，不通过渐变或AI图标装饰。

### Projects → Project Workspace

- Page级项目选择与对象内tabs分开；避免tab套tab。
- Project facts形成一个可扫读rail；task使用list/detail结构。
- 里程碑、风险、决策是同一project object navigation，不是三张独立折叠卡。
- permanent inline form改为select/inspect后编辑的bounded interaction presentation；不改变Server Action或字段语义。

### Knowledge → Guided Knowledge Workflow

- overview/review/organize/distill使用稳定的workflow navigation。
- human confirmation是最高信号，AI proposal必须明显低于确认动作。
- 各mode共享同一type/surface/action系统，不建立四个视觉世界。

### Review → Evidence Reading Surface

- 从summary → evidence → reflection → decision/next action建立阅读顺序。
- 降低容器密度，使用measure、divider和时间层级。
- 保持只读/证据边界；不把Review改成绩效Dashboard。

## 12. Reference Product Attributes

不复制品牌，仅借用属性：

| Reference | Suitable attributes | Not suitable for Zhufeng Work OS |
|---|---|---|
| Linear | noise reduction、sidebar/header/panel alignment、dense object workflow；其官方重设计也把sidebar/tabs/headers/panels作为独立里程碑 | 黑色/紫色品牌语言、issue-tracker术语、为开发团队设计的极高快捷键依赖 |
| Attio | refined business typography、view/object separation、table/list density、quick actions | CRM object model、records/lists IA、销售数据语义 |
| Notion | calm content measure、whitespace、divider优先、低噪声阅读 | block-everything自由度、文档优先IA、过弱的状态/执行信号 |
| Raycast | command orientation、focused tool surface、keyboard-first polish | 桌面command launcher形态、dark-first feel、单窗口模型 |

参考来源：[Linear UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)、[Attio workspace navigation](https://attio.com/help/reference/productivity-collaborating/navigating-your-workspace)、[Notion product](https://www.notion.com/product/notion)、[Raycast extensions/manual](https://manual.raycast.com/extensions)。

## 13. Three Visual Direction Alternatives

### Direction A — Precision Work OS — **RECOMMENDED**

- 气质：精确、克制、专业、可信、工具感。
- Typography：系统中文sans；明确H1/H2/H3/Body/Label/Metric；数字tabular。
- Density：中高密度，row/list优先，辅助说明紧凑。
- Surface：app background + primary canvas + utility/elevated overlay；减少Card。
- Border：divider和subtle border；只有对象边界、control和overlay使用完整border。
- Color：warm/cool neutral统一，保留深绿单accent；status低饱和语义色。
- Navigation：稳定sidebar/Bottom Nav + command/search + workspace context。
- 场景：Team Today、Projects、Task Drawer与日常执行。
- 风险：若只做“更扁平”，可能失去可发现性；必须用type/alignment/interaction补回层级。

### Direction B — Editorial Knowledge Workspace

- 气质：安静、阅读、反思、知识沉淀。
- Typography：更宽松measure与行高，标题对比更大。
- Density：中低；surface少，divider和whitespace多。
- Color：接近黑白，绿色只作引用/确认。
- Navigation：content outline与workflow step。
- 场景：Review、Knowledge、正式提交记录。
- 风险：不适合Today/Projects高频执行；可能让工具变成文档站。

### Direction C — Executive Command System

- 气质：决策、异常、态势、数据密集。
- Typography：强metric、紧凑label、tabular figures。
- Density：高；grid和summary rail。
- Surface：高对比panel，少量强调色。
- Navigation：scope/filter/attention优先。
- 场景：Management与风险介入。
- 风险：容易退化为BI Dashboard或监控系统，与员工Work OS北极星冲突。

### Final choice

全产品只采用**Direction A — Precision Work OS**作为主视觉语言。Direction B仅作为Review/Knowledge的阅读节奏变体；Direction C仅作为Management的受控pattern，不形成第二套Design System。

## 14. Visual vs Product Boundaries

| Finding | Classification | Phase 5 default |
|---|---|---|
| Card Soup、type、spacing、surface、button、status | VISUAL | In scope |
| Drawer sticky footer、mobile stacking、progressive disclosure | BOUNDED INTERACTION PRESENTATION | In scope only with unchanged action/data semantics |
| Projects tab层级、Knowledge mode navigation | INFORMATION ARCHITECTURE | Document; only visual grouping by default |
| Task lifecycle、project lifecycle、review evidence、knowledge confirmation | PRODUCT SEMANTIC | Out of scope |

## 15. Audit Conclusion

**VISUAL DIRECTION READY**。架构边界、38张PNG与6个computed contracts足以支持bounded visual migration。唯一implementation prerequisite是先完成repository-owned、test-only deterministic visual clock；本轮没有实施它，也没有开始Phase 5.1。

Product source modification：`NONE`。

CSS modification：`NONE`。

Snapshot update：`NONE`。
