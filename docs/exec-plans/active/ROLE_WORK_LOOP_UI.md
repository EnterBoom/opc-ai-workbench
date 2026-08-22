# OPC 角色任务闭环与全站浅色重构

## Status

`ACTIVE — local implementation verified; Migration 016 and production acceptance blocked on Supabase access`

## Goal

把现有项目、日常工作、临时工作、日报、管理态势和 AI 建议收敛为一个可验证的工作闭环：

1. 项目作为公司或部门主线；`routine` 作为持续日常职责；`adhoc` 作为临时支线；
2. 飞书晨间流程完成“回顾上次计划 → 人工确认进度 → 今日计划 → 正式提交 → 同步 Today”；
3. 直属管理者与独立业务 Boss 获得范围正确的日报汇总和成长证据；
4. AI 只基于证据解释、建议和复盘，不打分、不排行、不自动修改未确认业务状态；
5. 逐页完成全站浅色 UI 重排，保留全部已交付业务能力。

## Data and permission changes

- 新增且仅新增 Migration 016：
  - `workspace_members.business_role = employee | boss`，与系统 `owner/admin/member` 分离；
  - `projects.department_id`，空值为公司主线，有值为同 Workspace 部门主线；
  - `report_policies.active_weekdays/prompt_time/followup_time`，默认周一至周日、10:20、10:40，保留 11:00 截止；
  - `work_reports.workflow_state` 保存晨间确认状态；
  - `assistant_runs.run_type/subject_user_id` 保存受限可见的成长轨迹。
- 日报正文保持 Workspace 可见；成长轨迹仅本人、直属管理者和 Boss 可见。
- Boss 可查看全团队业务态势和配置日报节奏，但不获得账号、系统角色或密钥管理权限。
- 直属管理者只能操作自己的直接下属；跨 Workspace 输入必须在数据库函数中拒绝。

## Morning loop

- 10:20 读取今天之前最近一份正式日报及其任务/结果证据，询问完成情况。
- 自然语言反馈先保存原文，AI 只生成待确认的 `complete/continue/waiting/record_result` 建议。
- 支持 `确认进度`、`修改进度：…`；确认前不修改任何任务状态。
- 日常职责每天记录结果但保持有效；项目和临时任务按确认结果推进并写入 `work_events/work_results`。
- 今日草稿标记 `[公司主线] / [部门主线] / [日常] / [临时]`；正式提交后才同步 Today。
- 10:40 仅提醒未完成当前阶段者；11:00 汇总并标记迟交；所有消息按阶段、策略、用户、日期去重。
- 直属管理者只收直接下属摘要；所有已绑定 Boss 收全团队摘要；Owner/Admin 不因系统身份自动接收。

## AI and UI

- 正式日报、周报或复盘提交后生成可失败、可重试的成长运行；失败不阻塞报告提交。
- 成长轨迹只输出推进、稳定习惯、反复阻塞、主线贡献、建议和证据链接；无积分、等级、排名或绩效结论。
- 全站继续使用 Next.js 与现有 CSS：暖白背景、深绿单一强调色、约 224px 桌面侧栏、约 1280px 内容宽度、正文至少 14px、辅助信息至少 12px。
- Today、项目、复盘/日报、AI、管理、内容、知识、执行记录、成员、账号/集成、Workspace、登录均逐页重排；平板折叠侧栏，手机保留四个核心入口与“更多”。

## Acceptance

- 现有测试全部通过并新增角色、晨间状态、提醒去重、权限和成长可见性回归；生产构建通过。
- Migration 016 实际应用并验证 RLS、函数授权和 001–016 远端历史；不可应用时必须记录 `NOT_APPLIED`。
- 使用员工、直属管理者、独立 Boss 三个真实权限视角验收飞书与网页，不使用 service role 绕过业务验收。
- 检查 1440×900、1024×768、390×844、键盘焦点、对比度、横向溢出和控制台错误。
- 跨 Workspace 泄漏、未确认即修改任务、Boss 获得系统管理权限、重复推送、登录或 HTTPS 失败均为 P0，停止上线并回滚应用。
