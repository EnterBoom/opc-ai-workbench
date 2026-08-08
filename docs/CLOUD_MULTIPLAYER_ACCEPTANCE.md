# OPC V2.2.1 Cloud Multiplayer Acceptance

## Goal

Verify that the V2.2 collaboration model works in the real cloud with separate authenticated users, not only in unit tests or single-session local testing.

This acceptance is specifically for:

- real Supabase Auth users;
- a real team workspace;
- departments, managers and roles;
- assignee / collaborator / waiting-on separation;
- Today work pools across different users;
- notifications;
- result submission and management visibility;
- personal workspace vs team workspace isolation.

Do not add new product features during this acceptance cycle. Record failures first.

---

## Demo organization

The cloud seeder creates six users.

| Key | Display name | System role | Department | Direct manager | Purpose |
|---|---|---|---|---|---|
| owner | 演示·负责人 | owner | 管理 | — | Workspace owner / manager dashboard |
| contentLead | 演示·内容主管 | admin | 内容运营 | owner | Department lead / project owner |
| contentOps | 演示·内容运营 | member | 内容运营 | contentLead | Primary assignee |
| designLead | 演示·设计主管 | member | 设计 | owner | Cross-team collaborator / waiting target |
| privateOps | 演示·私域运营 | member | 私域运营 | owner | Independent team member |
| deliveryOps | 演示·交付运营 | member | 交付 | owner | Waiting / handoff testing |

The seeder also creates one team workspace, one test project and several project/routine/adhoc tasks.

Passwords are generated at runtime and stored only in `tmp/opc-cloud-demo-<runId>.json`. `tmp/` is gitignored.

---

## Before running

Required local environment variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

`SUPABASE_SERVICE_ROLE_KEY` is a server-side secret. Never commit it and never put it into a `NEXT_PUBLIC_*` variable.

Run the seeder only when intentionally creating demo cloud data:

```bash
OPC_DEMO_ACK=I_UNDERSTAND_THIS_CREATES_CLOUD_DEMO_DATA node scripts/cloud-demo-seed.mjs
```

The command prints a credential table and writes the same credentials to a local `tmp/` JSON file.

---

# Acceptance protocol

Use separate browser profiles/incognito sessions where possible so every account owns an independent login session.

For every case record `PASS`, `FAIL`, or `BLOCKED` in `docs/CLOUD_ACCEPTANCE_RESULT.md`.

## A. Authentication and workspace isolation

### A1. All six accounts can log in

Expected:

- each credential can log in through `/login`;
- no email verification step is required for these admin-created demo accounts;
- each account can enter the app without sharing another account's session.

### A2. Every user has a personal workspace and the shared demo team workspace

Expected:

- account workspace switcher shows the user's personal workspace;
- shared `[DEMO] OPC 多人协作验收 <runId>` workspace is visible to all six users;
- switching between personal and team workspace does not mix tasks/results.

### A3. Personal data is not visible in team workspace

Action:

1. log in as `contentOps`;
2. create a small personal-workspace item;
3. switch to the demo team workspace;
4. inspect Today, Projects, Review and AI.

Expected:

- personal item is absent from team workspace;
- other demo users cannot see it.

Release blocker if failed.

---

## B. Organization relationship

### B1. Owner sees the correct organization

Expected relationships:

```text
演示·负责人
├─ 演示·内容主管
│  └─ 演示·内容运营
├─ 演示·设计主管
├─ 演示·私域运营
└─ 演示·交付运营
```

Expected departments:

- 管理
- 内容运营
- 设计
- 私域运营
- 交付

### B2. Content member sees self context correctly

Log in as `contentOps`.

Expected:

- position = 内容运营;
- department = 内容运营;
- direct manager = 演示·内容主管.

### B3. Member cannot perform admin-only organization changes

Log in as `contentOps` or `designLead`.

Expected:

- full organization administration is not available to normal member;
- server must reject any forged admin organization mutation.

---

## C. Today work-pool semantics

### C1. Assignee pool

Log in as `contentOps`.

Expected under `我主责 / 今日事项`:

- 整理 8 月内容选题清单
- 回复合作方消息

Expected not under Today:

- 下周复盘素材整理

The future project task has no `planned_date` and must stay out of Today.

### C2. Collaborator pool

Log in as `designLead`.

Expected under `我协作`:

- 整理 8 月内容选题清单
- 临时审核直播海报

These tasks must not be presented as designLead's primary ownership.

### C3. Waiting-on-me pool

Log in as `contentOps`.

Expected under `等我处理`:

- 完成主视觉初稿

The task is owned by designLead but is waiting on contentOps.

### C4. Waiting-for-others pool

Log in as `designLead`.

Expected:

- 完成主视觉初稿 is owned by designLead;
- it clearly indicates waiting on 演示·内容运营;
- it does not lose ownership semantics.

---

## D. Live cross-account collaboration

This section is the most important. Do not only inspect seeded state; mutate it from separate accounts.

### D1. Content lead creates a new task

Log in as `contentLead` and create:

```text
Title: 多人实时协作测试
Assignee: 演示·内容运营
Collaborator: 演示·设计主管
Planned date: today
Waiting on: none
```

Expected:

- contentOps sees it in primary work;
- designLead sees it in collaborator work;
- task source shows contentLead;
- no duplicate task is created.

### D2. Assignee changes waiting target

Log in as `contentOps` and set:

```text
status = waiting
waiting_on = 演示·设计主管
blocker = 等设计确认视觉方向
```

Expected for designLead:

- task appears in `等我处理`;
- notification is created;
- task remains owned by contentOps.

Expected for contentOps:

- task remains in own workflow;
- UI clearly says it is waiting for designLead.

### D3. Waiting target responds

Log in as `designLead`.

Action:

- open the same task;
- add a comment or update collaboration state as supported;
- clear the handoff/waiting relationship through the intended flow.

Expected:

- waiting state is no longer shown after refresh;
- work event history has a waiting-on change;
- no duplicate notification loop is created.

### D4. Remove all collaborators

On the same task, set collaborators to none.

Expected:

- collaborator relation is actually deleted in cloud data;
- designLead no longer sees it in `我协作` after refresh;
- `collaborator_removed` work event exists.

---

## E. Notifications

Verify at least these notification types across separate accounts:

1. assignment;
2. collaborator added;
3. waiting on you;
4. @ mention;
5. due / overdue if the scheduled notification job is available.

For collaboration notifications verify:

- correct recipient;
- correct task link;
- no notification visible to unrelated team member;
- read state is user-specific.

Feishu delivery is a separate integration verification. In-app notification PASS is required for V2.2.1; Feishu can be marked separately.

---

## F. Work result and Review

### F1. Assignee submits a result

Log in as `contentOps` and submit a result for `整理 8 月内容选题清单`.

Example result:

```text
已整理 12 条 8 月选题，其中 4 条进入本周拍摄。
```

Expected:

- result is visible on the task;
- Today / Review reflects the actual submitted result;
- result belongs to contentOps;
- other workspace data is not mixed in.

### F2. Another user's result is visible where team visibility is intended

Log in as owner/admin.

Expected:

- team work result can support management/review view;
- private knowledge or private workspace data is still absent.

---

## G. Management view

Log in as `owner`.

Expected:

- management dashboard is available;
- project health references the demo project;
- waiting/overdue/attention data links back to real tasks;
- AI management insight is based on raw normalized state, not the dashboard aggregate object;
- no online-time, AI-call ranking or private conversation surveillance is shown.

Log in as a normal member.

Expected:

- management dashboard is unavailable or server-rejected.

---

## H. Multi-session refresh consistency

Open the same task in two separate accounts.

Action:

1. account A changes waiting/collaborator/status;
2. account B refreshes;
3. reverse the direction and repeat.

Expected:

- cloud state converges after refresh;
- no stale local-only state masquerades as successful collaboration;
- no cross-account session leakage.

Real-time websocket updates are not required unless explicitly implemented. Refresh consistency is required.

---

# Severity classification

## P0 release blocker

- cannot log in as separate users;
- cross-workspace/private data leak;
- wrong user can access manager-only operations;
- assignee/collaborator/waiting semantics are fundamentally wrong;
- cloud mutation appears successful but is not persisted;
- one user's auth session becomes another user's session.

## P1 must fix before V2.3

- notification recipient/link incorrect;
- collaborator/waiting item appears in wrong Today section;
- work result/review attribution incorrect;
- organization relationship is missing/wrong;
- stale data survives refresh unexpectedly.

## P2 UX optimization

- wording;
- visual hierarchy;
- redundant controls;
- low-priority layout issues.

Do not convert P2 observations into implementation during this acceptance cycle unless they block testing.

---

# Cleanup

After acceptance, use the credentials/state file printed by the seeder:

```bash
OPC_DEMO_ACK=I_UNDERSTAND_THIS_DELETES_CLOUD_DEMO_DATA node scripts/cloud-demo-cleanup.mjs tmp/opc-cloud-demo-<runId>.json
```

Cleanup deletes the demo team workspace, demo users' personal workspaces and the six demo Auth users.

Do not run cleanup until screenshots/evidence and `docs/CLOUD_ACCEPTANCE_RESULT.md` are complete.
