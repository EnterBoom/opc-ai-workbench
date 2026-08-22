# OPC 飞书协同与网页工作台重新分层

## Status

`ACTIVE — implementation and Migration 017 verified; production deployment pending`

## Goal

把产品收敛为“双入口、单状态”：飞书负责主动询问、自然语言反馈、提醒和汇总；网页负责今日工作、任务推进、项目管理、历史证据、复盘和团队判断。日报与 AI 不再作为一级业务模块。

## Scope

- 一级导航统一为 `我的工作 / 项目 / 复盘 / 更多`，按权限显示 `管理态势`。
- `view=reports` 与 `view=ai` 兼容跳转至复盘，不删除历史报告、成长运行和证据。
- 今日计划在“我的工作”内完成草稿、提交和留痕修订；网页与飞书复用同一份日报状态。
- 工作协同规则进入 `/settings/workflows`；AI Provider 留在系统集成设置。
- Owner/Admin 与业务 Boss 可改协同规则；直属管理者仅查看下属结果。
- Migration 017 只收紧 `save_report_schedule` 权限，不增加表、字段或系统角色。

## Acceptance

- 全部测试与生产构建通过。
- 远端 Migration 历史为 001–017，RPC 保持固定 `search_path` 和既有签名。
- 生产验证导航、双入口状态、规则权限、旧链接兼容、Worker 单实例和 HTTPS。
- 检查 1440×900、1024×768、390×844 的横向溢出与控制台错误。
- 跨 Workspace 泄漏、重复任务、未确认即修改状态、权限越界、登录或 HTTPS 失败均按 P0 回滚。

## Fixed boundaries

- 继续使用 `codex/opc-role-work-loop-ui`，不合并 `main`。
- 不新增第三方依赖，不删除 Migration 016 或历史数据。
- Boss 不获得账号、系统角色和 AI 密钥权限。
- 没有真实 Boss 账号时，不临时修改现有成员身份；如实记录真实 Boss 验收阻塞。
