# OPC Current State

Current stable branch: `main`

Current company-pilot branch: `agent/zhufeng-ai-work-assistant-v01`

Current implementation branch: `codex/opc-role-work-loop-ui`

## Release status

- V2.2.4 Multiplayer Collaboration: `ACCEPTED / FROZEN`.
- V2.2.5 Team Onboarding UX: `ACCEPTED`.
- Company pilot production deployment: `LIVE / P0 CLEAR`.
- Production URL: `https://opc.chengfengjiaoyu.cn`.
- Production code release: `def0dc9`.
- V2.3 AI Work Coach: `NOT_STARTED`.
- Current Active Plan: `NONE`.
- Feishu/workbench layering: `DEPLOYED / 102 TESTS PASS / BUILD PASS`.
- Migrations 016–017: `APPLIED`; remote migration history is `001–017`.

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
- `npm test`: `102/102 PASS`; `npm run build`: `PASS` locally and on production.
- Production Owner acceptance passed for `我的工作 / 项目 / 复盘 / 更多 /
  管理态势`, shared submitted-plan state, explicit plan revision, workflow
  settings and old `reports/ai` redirects.
- A production-only `更多` page ReferenceError was found during acceptance,
  fixed in `def0dc9`, redeployed and rechecked. No other server warning/error
  remains after the fix.
- Public login responsive checks passed at `1440×900`, `1024×768` and
  `390×844`. The authenticated Owner surface passed at the real desktop
  viewport; exact authenticated three-viewport automation remains unverified
  because the system-Chrome debugging bridge timed out on the long data page.
- There are currently no active business Boss accounts. Real Boss acceptance
  and a fresh employee/direct-manager Feishu round trip remain pending; no
  existing member role was changed to manufacture test evidence.
- Unresolved P0: `0`.
- Unresolved P1: `3` — real Boss acceptance, fresh employee/manager Feishu
  round trip, and exact authenticated three-viewport automation.

## Release closure

- GitHub implementation branch: `codex/opc-role-work-loop-ui`; `main` remains
  unmerged.
- One-time deployment key `codex-opc-layering-2026-08-22` was removed from the
  server, a fresh SSH attempt was denied, and the local private key plus transfer
  archives were deleted.
- Temporary server and local deployment archives, environment transfer files
  and the one-time SSH key were removed. The removed key was confirmed unable
  to authenticate before its local private key was deleted.
- Approved rollback assets remain at `/opt/opc-ai-workbench`,
  `/opt/opc-releases/fb636d5`, `/opt/opc-releases/ae3450f` and the matching
  `/etc/opc/backups` entries; the active
  runtime environment remains protected at `/etc/opc/opc.env`.
- Non-blocking follow-ups:
  - custom SMTP / Email OTP;
  - sales-assistant cloud deployment;
  - public-security filing within the required post-launch window;
  - four known high-severity dependency advisories handled separately without
    a destructive forced upgrade;
  - member-facing `集成` may be renamed to `账号与绑定` in a later IA pass.

## Release rule

Do not merge `main` or expand beyond the approved role-work-loop plan. Preserve the
accepted Task, Project, Collaborator, Waiting_on, WorkEvent, WorkResult, Review,
Management, Notification, Runner, Knowledge and Feishu boundaries.

OPC remains an AI Work OS for employee work and team collaboration. It is not
CRM, attendance tracking, generic OA or employee surveillance.
