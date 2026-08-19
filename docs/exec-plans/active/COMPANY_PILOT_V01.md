# 珠峰 AI Work OS 公司试点 V0.1

## Status

`ACTIVE — user approved on 2026-08-19`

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

## Acceptance

- 通讯录同步幂等；停用成员不能继续读取 Workspace。
- 首次私聊或飞书免登可按稳定飞书用户身份自动创建/绑定成员。
- 今日计划默认 11:00 截止；策略可覆盖周期和时间；提醒不重复。
- 普通报告按 Workspace 可见；受限管理周报只对指定查看人可见。
- DeepSeek、Qwen、OpenAI 和 OpenAI-compatible 配置只在服务器读取密钥；模型失败回退规则草稿。
- 只有启用 delivery 模块的项目显示交付入口；交付任务走既有任务和飞书通知。
- 测试、构建、迁移和真实飞书验收均报告事实状态。
