# OPC Current State

## Production state

Current stable branch: `main`

Current company-pilot branch: `agent/zhufeng-ai-work-assistant-v01`

### Release status

- V2.2.4 Multiplayer Collaboration: `ACCEPTED / FROZEN`.
- V2.2.5 Team Onboarding UX: `ACCEPTED`.
- Company pilot production deployment: `LIVE / P0 CLEAR`.
- Production URL: `https://opc.chengfengjiaoyu.cn`.
- Production code release: `d35b568fb96606ada6fcf296ce63f2777796cfec` (Phase 2 Architecture Closure RC; previous release `7be3eaa` remains available for rollback).
- V2.3 AI Work Coach: `NOT_STARTED`.
- Deployed production plan baseline: `OPC Today UI & Semantic Work Loop — DEPLOYED / P1 ACCEPTANCE OPEN`.
- Today UI and semantic work loop: `DEPLOYED / 112 TESTS PASS / BUILD PASS`.
- Migrations 016–018: `APPLIED`; remote migration history is `001–018`.

The company pilot is deployed to Aliyun behind Nginx and HTTPS. The Next.js
application listens on `127.0.0.1:3002`; the application and Feishu Worker run
as separate enabled systemd services. The Mac Feishu Worker remains disabled.

### Verified production pilot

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
- `npm test`: `112/112 PASS`; `npm run build`: `PASS` locally and on production.
- My Work now uses compact Top 3 rows, a 320px quick-record rail, a de-duplicated
  task map, collapsed collaborator checkboxes and a URL-addressable task drawer.
- Web and Feishu use the same AI semantic interpreter and confirmation gate.
  A production DeepSeek smoke test ignored the report title, date, section names
  and result placeholder, merged the cross-line task description and split the
  second action; the database task count for both synthetic candidates remained
  `0` before confirmation.
- Migration 018 task-edit scope passed the local authenticated SQL matrix for
  self, direct manager, project owner and business Boss, while colleague, pure
  Owner/Admin and cross-Workspace actors were denied. Same-day report sync,
  revisions and field-level work events passed.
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
  and a fresh employee/direct-manager task-edit and Feishu round trip remain pending; no
  existing member role was changed to manufacture test evidence.
- Unresolved P0: `0`.
- Unresolved P1: `3` — real Boss acceptance, fresh employee/direct-manager
  edit and Feishu round trip, and exact authenticated three-viewport automation.

### Release closure

- GitHub implementation branch: `codex/opc-role-work-loop-ui`; `main` remains
  unmerged.
- One-time deployment key `codex-opc-today-ui-2026-08-22` was removed from the
  server, a fresh SSH attempt was denied, and the local private key plus transfer
  archives were deleted.
- Temporary server and local deployment archives, environment transfer files
  and the one-time SSH key were removed. The removed key was confirmed unable
  to authenticate before its local private key was deleted.
- Rollback backup `/etc/opc/backups/20260822-today-ui-7be3eaa` preserves the
  previous `def0dc9` units. Approved rollback assets remain at `/opt/opc-ai-workbench`,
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

## Active development state

- Branch: `codex/opc-visual-system-v5`.
- Governance bootstrap base: `c28e9ed279330a020b238e2bba2bb0e3fe722c11`; the exact completed governance commit is the branch HEAD containing this state and is reported in the task completion record.
- The V5 branch has not been merged into `main` and has not been deployed to production.
- Phase 5.1 Team Shell: `PASS`.
- Phase 5.2 Today: `PASS`.
- Phase 5.3 Projects + Task Interaction: `PASS`.
- Phase 5.4A Secondary Team Views Audit: `PASS`.
- Phase 5.4B Review: `PASS`.
- Phase 5.4C Secondary Views: `PASS`.
- Phase 5.4: `CLOSED`; no Phase 5.4D.
- Phase 5.5A Personal Workspace V5 Parity + Legacy Retirement Contract Audit: `COMPLETE / PASS`.
- Phase 5.5B Personal Shell + Today: `COMPLETE / PASS` at implementation commit `c893616600b4c630ff6c5884e7379732d1bbf03a`.
- Phase 5.5C Personal Projects + Task: `COMPLETE / PASS` at implementation commit `8741844ead4dcbf3420dc5729e74b9426673c049`.
- Personal now has additive `.personal-workspace-app` and root-scoped `personal-shell.css`, `personal-today.css`, `personal-projects.css`, `personal-knowledge.css` and `personal-secondary.css`. Projects retains all four lifecycle scopes; the rich Personal Task remains native-details based and independent from Team Drawer. Knowledge is a human-confirmed workbench；Content、Runs与Review分别保持Personal workflow、explicit candidate acceptance与read-only evidence review语义。
- Phase 5.5D: `COMPLETE / PASS`。Checkpoint A Personal Knowledge implementation为`c7c4841e9a0a2c834b24cc6de31e2fa0436ace67`；Checkpoint B Personal Content/Runs/Review implementation为`03bcbc96b7120f8a611714a49222f17704092feb`。
- Phase 5.5E Personal Workspace Closure: `COMPLETE / PASS`，implementation commit为`715f53c36feecd2ae882158e2fc03d446018019f`。Personal五个V5 owner共`483/483` selectors root scoped，harmful dual presentation owner与temporary product layer均为0；72 PNG与6 computed未修改。`PERSONAL WORKSPACE V5 = CLOSED`，`PHASE 5.5 = COMPLETE`。
- Phase 5.6: `IN PROGRESS`。Phase 5.6B Management Evidence-Based Control Room=`COMPLETE / PASS`，implementation commit为`2e2d42ed1cd27c71cd57b1bd41801581c94510be`。Phase 5.6C Settings Configuration Workbench=`COMPLETE / PASS`，implementation commit为`e8d4797e5cc9ee08fa8c2a945170ec053e9d8e61`；四页使用同一`.settings-page`边界但保持People/Role、Rule、Connection Truth与Local Lifecycle四种独立语法。5.6D Auth=`READY / NOT STARTED`。
- Current development regression baseline:
  - `npm test`: `153/153 PASS`;
  - build: `PASS`;
  - browser: `96/96 PASS`;
  - visual: `82 passed / 44 skipped` on two consecutive full runs;
  - PNG: `78`;
  - computed contracts: `6`;
  - runtime errors: `0`.
- Phase 5.5A re-verification: unit `138/138`, build PASS, browser `30/30`, visual `63 passed / 24 skipped`, all 59 PNG and 6 computed contracts diff 0; 42 Personal viewport × route/mode read-only runtime checks had 0 pageerror/console/ReferenceError/hydration/overflow.
- Phase 5.5B–5.5E changed only approved Personal presentation owners/hooks, regression fixtures/tests, target snapshots and safe legacy retirement. Product behavior, data, actions, permissions and migrations are unchanged；5.5E两轮visual中Personal及Team/Management/Settings/Login全部diff 0。
- Phase 5.6B只修改bounded Management presentation hooks、新root-scoped `management.css`、safe legacy retirement及test-only regression evidence。Management route/backend/actions、Team、Personal、Settings、Auth、business/data/permission/database/Migration均未改变；全部非Management visual baseline diff 0。完整证据见`docs/PHASE5_MANAGEMENT_IMPLEMENTATION_REVIEW.md`。
- Phase 5.6C只为四个Settings `<main>`增加`.settings-page`、新增root-scoped `settings.css`、安全退休Settings-exclusive legacy owners并补充test-only fixtures/contracts。Server authority、actions、business/data/permission/database/Migration、Management、Team、Personal、Auth均未改变；全部非Settings visual baseline diff 0。完整证据见`docs/PHASE5_SETTINGS_IMPLEMENTATION_REVIEW.md`。
- `docs/exec-plans/active/V2.2.md` is a completed historical plan. It remains in place for project history, but it is not current Phase 5 authority and cannot override `docs/PROJECT_CONSTITUTION.md`.

## Project-wide release rule

Do not merge `main` or expand beyond the approved role-work-loop plan. Preserve the
accepted Task, Project, Collaborator, Waiting_on, WorkEvent, WorkResult, Review,
Management, Notification, Runner, Knowledge and Feishu boundaries.

OPC remains an AI Work OS for employee work and team collaboration. It is not
CRM, attendance tracking, generic OA or employee surveillance.
