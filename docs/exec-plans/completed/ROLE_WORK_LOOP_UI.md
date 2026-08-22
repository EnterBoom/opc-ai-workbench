# OPC 飞书协同与网页工作台重新分层

## Status

`COMPLETED — deployed as def0dc9; P0 clear; three P1 acceptance gaps recorded`

## Delivered

- 一级导航统一为 `我的工作 / 项目 / 复盘 / 更多`，按权限显示 `管理态势`。
- `view=reports` 与 `view=ai` 兼容跳转至复盘，历史证据保留。
- 今日计划在“我的工作”内完成草稿、提交和留痕修订；网页与飞书复用同一份日报状态。
- 工作协同规则进入 `/settings/workflows`；AI Provider 留在系统集成设置。
- Migration 017 只收紧 `save_report_schedule` 权限，不增加表或字段。
- `102/102` tests and production build passed; remote migrations are `001–017`.

## Production acceptance

- Owner navigation, My Work, Review, More, management, workflow settings and
  old-link redirects: `PASS`.
- HTTPS, app, Nginx, cloud Worker and client-secret isolation: `PASS`.
- More-page production ReferenceError: fixed and reaccepted in `def0dc9`.
- Public login viewports `1440×900 / 1024×768 / 390×844`: `PASS`.
- Remaining P1: no active Boss account; fresh employee/manager Feishu round
  trip not rerun; authenticated exact three-viewport automation unavailable.

## Boundaries preserved

- `main` was not merged.
- No third-party runtime dependency, new table, new field or new system role.
- Boss does not receive account, system-role or AI-secret permissions.
- No existing member role was changed to manufacture test evidence.
