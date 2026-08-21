# OPC Current State

Current stable branch: `main`

Current company-pilot branch: `agent/zhufeng-ai-work-assistant-v01`

## Release status

- V2.2.4 Multiplayer Collaboration: `ACCEPTED / FROZEN`.
- V2.2.5 Team Onboarding UX: `ACCEPTED`.
- Company pilot production deployment: `ACTIVE / PHASES 1–4 PASS`.
- Production URL: `https://opc.chengfengjiaoyu.cn`.
- Production code release: `cc402aa`.
- V2.3 AI Work Coach: `NOT_STARTED`.
- Current Active Plan: `COMPANY_PILOT_V01 — ACTIVE`.

The company pilot is deployed to Aliyun behind Nginx and HTTPS. The Next.js
application listens on `127.0.0.1:3002`; the application and Feishu Worker run
as separate enabled systemd services. The Mac Feishu Worker remains disabled.

## Verified production pilot

- ICP footer, HTTPS redirect, HSTS, certificate renewal and public health:
  `PASS`.
- Feishu SSO public callback and real Owner session: `PASS`.
- Real Feishu `帮助`, work-record and `今日工作` messages: `PASS / attempts=1`.
- Cloud Worker: `active / enabled / ws client ready`; Mac Worker:
  `disabled / no process`.
- Supabase public signup: `DISABLED`; direct anonymous signup: `DENIED`.
- Owner provisioning through `/settings/members`: `PASS`.
- Temporary login, forced first password change and fresh new-password relogin:
  `PASS`.
- Member management denial, self-only member information and Workspace
  isolation: `PASS`.
- Feishu directory sync preserves `owner/admin`; SSO does not clear a real
  conversation binding; cloud accounts do not see server-local JSON Workspace
  names.
- Dedicated acceptance employee: `DELETED`; Auth, Profile, personal Workspace,
  Membership and related-row residue: `0`.
- Current organization baseline: `53` Auth users, `31` active team members,
  `1` active Owner.
- `npm test`: `92/92 PASS`; `npm run build`: `PASS` locally and on production.
- Production deployment added no migration. Company-pilot migrations 012–015
  remain applied; historical migrations were not rewritten.
- Unresolved P0: `0`.

## Remaining release closure

- GitHub branch: `agent/zhufeng-ai-work-assistant-v01`; Draft PR #4 is updated
  against `main` and remains unmerged.
- Phase 5: remove temporary deployment archives and the one-time SSH key while
  retaining the approved server rollback releases/backups.
- Non-blocking follow-ups:
  - custom SMTP / Email OTP;
  - sales-assistant cloud deployment;
  - public-security filing within the required post-launch window;
  - four known high-severity dependency advisories handled separately without
    a destructive forced upgrade;
  - member-facing `集成` may be renamed to `账号与绑定` in a later IA pass.

## Release rule

Do not merge `main` or start the broader V2.3 automatically. Preserve the
accepted Task, Project, Collaborator, Waiting_on, WorkEvent, WorkResult, Review,
Management, Notification, Runner, Knowledge and Feishu boundaries.

OPC remains an AI Work OS for employee work and team collaboration. It is not
CRM, attendance tracking, generic OA or employee surveillance.
