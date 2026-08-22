# 珠峰 AI Work OS 公司试点 V0.1

## Status

`COMPLETED — production phases 1–5 passed on 2026-08-22`

## Goal

以飞书作为员工日常入口、珠峰 AI Work OS 作为唯一工作后台，在不破坏 V2.2.4 / V2.2.5 已验收协作语义的前提下完成：

1. 飞书通讯录同步、首次使用自动建号和飞书免登；
2. 今日计划、周报、双周报、AI 草稿和人工确认；
3. 跃迁计划交付能力作为项目按需启用模块；
4. 销售 AI 助手作为工具库工具，不合并 SCRM；
5. 小范围跨部门、跨上下级真实试点。

## Fixed boundaries

- Supabase 仍是共享工作数据、Auth 和 RLS 的事实源。
- 飞书只承载消息、提醒、轻操作和免登，不建立第二套任务库。
- `assignee`、`collaborator`、`waiting_on`、`work_events`、`work_results` 和 notification outbox 语义保持不变。
- AI 只生成可编辑草稿，员工确认后才形成正式报告。
- 跃迁教练任务复用核心 `tasks`；交付特有数据使用 `delivery_*` 表。
- 销售助手保留独立数据服务，只在用户主动调用时接收最小项目上下文。
- SCRM 本阶段不修改。

## Acceptance result

- 公司试点生产部署、飞书 SSO/Worker、账号权限、GitHub 收口和安全清理均为 `PASS`。
- 生产版本 `cc402aa`；最终本地测试 `92/92 PASS`，构建 `PASS`。
- 详细证据见 `docs/CODEX_RESULT.md` 的 2026-08-21 至 2026-08-22 记录。

