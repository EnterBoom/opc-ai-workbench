# Infrastructure Migration A0 — Supabase Canada → Alibaba Cloud Read-only Audit

Date: `2026-08-24`

Scope: infrastructure audit and migration design only

Audit status: `A1.0 PARTIAL — SOURCE / APP / PUBLIC HOST PASS; HOST INTERNALS AND TOPOLOGY BLOCKED`

## 1. Safety record

This audit performed no database write, dump, restore, deployment, service
restart, DNS/Nginx/environment change, port opening, key rotation, user change,
or Alibaba Cloud configuration change.

Source SQL sessions used both:

- `default_transaction_read_only=on`;
- explicit `BEGIN READ ONLY` transactions.

Only counts and catalog metadata were queried. No business row content,
password hash, token, cookie, secret value, or credential was printed or added
to Git.

Evidence labels used below:

- `LIVE_DB`: current source PostgreSQL catalog/count query;
- `LIVE_API`: current source Auth settings endpoint or production HTTPS check;
- `REPO`: current branch source inspection;
- `CONSOLE`: current logged-in Alibaba Cloud tab title/list state only;
- `USER_CONFIRMED_EXTERNAL_API`: a current independent API result supplied by
  the operator; not re-executed by Codex;
- `BLOCKED`: not currently verifiable without a new temporary read-only host or
  Supabase Management API access path.

## 2. Current architecture

```text
Internet users / Feishu
        |
        v
Alibaba Cloud public host
  Nginx :80/:443
        |
        +--> Next.js Work OS :127.0.0.1:3002
        |
        +--> Feishu Worker (long connection)
                  |
                  v
Supabase Platform, Canada / ca-central-1
  Auth /auth/v1/*
  PostgREST /rest/v1/*
  PostgreSQL 17
```

The application and Worker both depend on the same hosted Supabase source of
truth. Feishu is an interaction/delivery channel, not a second database.

## 3. Source Supabase inventory

### 3.1 Project and database

| Item | Current result | Evidence |
|---|---:|---|
| Region | Canada / `ca-central-1` | `LIVE_DB`: authenticated session-pooler connection to the Canada endpoint succeeded |
| PostgreSQL | `17.6` | `LIVE_DB` |
| Transaction mode during audit | `read only` | `LIVE_DB` |
| Applied OPC migrations | `001–018` | `LIVE_DB` |
| Public tables | `45` | `LIVE_DB` |
| Public indexes | `83` | `LIVE_DB` |
| Public foreign keys | `106` | `LIVE_DB` |
| Public sequences | `0` | `LIVE_DB` |
| Public views | `0` | `LIVE_DB` |
| Public materialized views | `0` | `LIVE_DB` |
| Public RLS-enabled tables | `45 / 45` | `LIVE_DB` |
| Public policies | `89` | `LIVE_DB` |
| Public functions | `50` | `LIVE_DB` |
| Public non-internal triggers | `22` | `LIVE_DB` |
| Public internal constraint triggers | `422` | `LIVE_DB`; excluded from application-trigger count |

The earlier approximate trigger count was `41`. The current catalog result is
`22` user/non-internal public triggers. A1 comparisons must use the catalog
definition above and must not use `41` as an acceptance target.

Current non-system schemas:

`auth`, `extensions`, `graphql`, `graphql_public`, `opc_private`, `pgbouncer`,
`public`, `realtime`, `storage`, `supabase_migrations`, `vault`.

Base table / index counts by schema:

| Schema | Tables | Indexes | RLS tables | Policies | Non-internal triggers | Functions |
|---|---:|---:|---:|---:|---:|---:|
| `auth` | 23 | 91 | 16 | 0 | 1 | 4 |
| `public` | 45 | 83 | 45 | 89 | 22 | 50 |
| `realtime` | 3 | 6 | 1 | 0 | 1 | 15 |
| `storage` | 8 | 17 | 8 | 0 | 4 | 17 |
| `supabase_migrations` | 1 | 1 | 0 | 0 | 0 | 0 |
| `vault` | 1 | 2 | 0 | 0 | 0 | 5 |

Enabled extensions:

| Extension | Version | Schema |
|---|---|---|
| `pg_stat_statements` | `1.11` | `extensions` |
| `pgcrypto` | `1.3` | `extensions` |
| `plpgsql` | `1.0` | `pg_catalog` |
| `supabase_vault` | `0.3.1` | `vault` |
| `uuid-ossp` | `1.1` | `extensions` |

Application enums are `public.knowledge_visibility` and
`public.workspace_role`. Auth, Realtime, and Storage also have service-owned
enum/type metadata. The official restore dry run must confirm that all five
enabled extensions exist in the selected self-hosted PostgreSQL 17 image before
the final restore.

### 3.2 Exact public row counts

Snapshot time: `2026-08-24`. Counts are expected to drift after this audit.

| Table | Rows | Table | Rows |
|---|---:|---|---:|
| `assistant_runs` | 0 | `comment_mentions` | 0 |
| `comments` | 0 | `delivery_cohorts` | 2 |
| `delivery_day_plan_publications` | 1 | `delivery_day_plans` | 50 |
| `delivery_exception_events` | 0 | `delivery_exceptions` | 0 |
| `delivery_groups` | 1 | `delivery_learners` | 0 |
| `delivery_progress` | 0 | `departments` | 21 |
| `feishu_binding_codes` | 1 | `feishu_directory_users` | 31 |
| `feishu_events` | 21 | `feishu_user_bindings` | 1 |
| `knowledge_items` | 0 | `notification_outbox` | 226 |
| `notifications` | 226 | `profiles` | 55 |
| `project_decisions` | 0 | `project_members` | 19 |
| `project_milestones` | 0 | `project_modules` | 1 |
| `project_risks` | 0 | `projects` | 9 |
| `report_policies` | 4 | `report_policy_members` | 53 |
| `report_policy_viewers` | 0 | `runner_job_events` | 0 |
| `runner_jobs` | 0 | `task_checklist` | 46 |
| `task_collaborators` | 4 | `task_dependencies` | 9 |
| `task_metrics` | 14 | `tasks` | 41 |
| `work_events` | 48 | `work_records` | 10 |
| `work_reports` | 3 | `work_results` | 1 |
| `workspace_ai_settings` | 0 | `workspace_invitations` | 0 |
| `workspace_members` | 109 | `workspace_runners` | 0 |
| `workspaces` | 60 |  |  |

### 3.3 Auth inventory and current configuration

| Item | Current result | Evidence |
|---|---:|---|
| Auth users | 55 | `LIVE_DB` |
| Identities | 57 | `LIVE_DB` |
| Identity providers | email 27; phone 30 | `LIVE_DB` |
| Sessions present | 101 | `LIVE_DB` |
| Sessions with no `not_after` bound | 101 | `LIVE_DB` |
| Refresh tokens | 104 total; 101 not revoked | `LIVE_DB` |
| MFA factors | 0 | `LIVE_DB` |
| SSO providers / domains | 0 / 0 | `LIVE_DB` |
| Anonymous users | 0 | `LIVE_DB` |
| Public signup | disabled | `LIVE_API` |
| Email provider | enabled | `LIVE_API` |
| Phone provider | disabled | `LIVE_API` |
| Social OAuth providers | all disabled | `LIVE_API` |
| SAML | disabled | `LIVE_API` |
| Passkeys | disabled | `LIVE_API` |
| Mailer auto-confirm | disabled | `LIVE_API` |

The 30 historical phone identities do not mean phone login is currently
enabled. They are database identity rows; the live Auth setting has the phone
provider disabled.

Code/config use:

- email/password login: `USED`;
- email OTP: `IMPLEMENTED`, with numeric OTP verification through the Work OS;
- magic-link login: `NOT USED` as a user-facing login path;
- Supabase social OAuth: `NOT USED`;
- Supabase SSO/SAML: `NOT USED`;
- MFA: `NOT USED`;
- anonymous Auth: `NOT USED`;
- Feishu OAuth/SSO: `USED`, but implemented by the Work OS and Feishu APIs;
  the server provisions/recovers a Supabase session afterward.

Custom SMTP state could not be re-verified through the public Auth settings
endpoint. It remains `BLOCKED`, not assumed configured.

### 3.4 Auth migration preservation

Supabase's current official Platform-to-self-hosted restore path states that
the dump includes `auth.users` and related database data. This should preserve
existing password hashes and identities, so the acceptance target is:

> Existing users can sign in with the same email and password after restore.

This remains a dry-run acceptance requirement, not an A0 proof. Version/schema
compatibility must be tested using a dedicated existing test account.

Existing platform access and refresh tokens are not a preservation target.
Self-hosted JWT/API secrets must be newly generated, so platform-issued tokens
will be invalid and all users must sign in again after cutover.

### 3.5 Storage, Realtime, Edge Functions

| Capability | Current result | Evidence |
|---|---:|---|
| Storage buckets | 0 | `LIVE_DB` |
| Storage objects | 0 | `LIVE_DB` |
| `supabase_realtime` publication | present | `LIVE_DB` |
| Tables in Realtime publication | 0 | `LIVE_DB` |
| Edge Functions in repository | 0 | `REPO`; no `supabase/functions` directory |
| Platform-deployed Edge Functions | 0 | `USER_CONFIRMED_EXTERNAL_API`, 2026-08-24 |

The operator independently re-verified the Platform Edge Functions API result
as `0` on 2026-08-24. This A0 blocker is closed. No Management API credential or
response body was added to Git.

### 3.6 Grants and security metadata

All 45 public tables have RLS enabled. `anon`, `authenticated`, `service_role`,
and `postgres` grants exist across public tables, with row authorization still
enforced by policies for non-bypass roles. The restore acceptance must compare:

- role/grant inventory;
- 45/45 RLS-enabled public tables;
- 89 policies, grouped by table and command;
- 50 public functions plus 2 `opc_private` functions;
- 22 non-internal public triggers;
- function `SECURITY DEFINER`/invoker flags and execute ACLs;
- the five enabled extensions and application enums.

Counts alone are insufficient: A1 must also run the authenticated authorization
matrix because a restored policy with the wrong owner/grant can still have the
right count.

## 4. Application coupling audit

### 4.1 Environment variables

Application cutover variables:

| Variable | Current local status | Purpose | Cutover action |
|---|---|---|---|
| `OPC_DATA_BACKEND` | PRESENT | selects Supabase team backend | keep `supabase`; no semantic change |
| `NEXT_PUBLIC_SUPABASE_URL` | PRESENT | base for Auth and REST requests | replace endpoint only |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | PRESENT | API key and unauthenticated JWT compatibility | replace key only, after staging compatibility check |
| `SUPABASE_SERVICE_ROLE_KEY` | PRESENT | server-only admin/provisioning/Worker access | replace key only |
| `OPC_PUBLIC_URL` | defined in deployment contract | public Work OS origin / Feishu callback | no migration-driven change |

Production runtime environment is documented at `/etc/opc/opc.env`, shared by
the application/Worker deployment. Current value presence on the host is
`BLOCKED` because the previously authorized one-time SSH key was revoked.

No value was read or recorded. The local source locations inspected were
`.env.local` and `.env.example`; only variable names/presence were emitted.

### 4.2 Direct consumers

| Consumer | Coupling |
|---|---|
| `lib/backend/supabase.mjs` | central URL/key loader; Auth, user/admin, REST and RPC clients; workspace, task, notification and provisioning flows |
| `lib/backend/reports.mjs` | work reports, policies, schedule RPC, workspace AI settings |
| `lib/backend/delivery.mjs` | project delivery tables and progress writes |
| `lib/backend/runner.mjs` | runner registration/job/assistant RPCs |
| `lib/feishu-team.mjs` | direct service-role REST/RPC access for Feishu work records, reports, tasks, notifications and outbox |
| `lib/feishu-directory.mjs` | direct service-role Auth Admin and REST access; Feishu member provisioning and session creation |
| `scripts/feishu-bot.mjs` | production Worker entrypoint using the two Feishu adapters above |
| `app/api/auth/[mode]/route.js` | app-owned login/OTP/refresh/logout/get-user/password/Feishu session boundary |
| `app/actions.js` | indirect Server Action consumer of Supabase/report/delivery modules |
| team/runner/tool API routes and server pages | indirect authenticated snapshot, RPC and permission consumers |
| migration/demo scripts | direct service-role maintenance consumers; not part of normal production runtime |

No `@supabase/supabase-js` client is used. Requests are hand-built HTTP calls to
the project base URL.

A1.0 also scanned the production browser bundle. Across 33 generated JavaScript
chunks, the current Supabase endpoint, `/auth/v1`, and `/rest/v1` had zero
matches. Browser components call Work OS same-origin routes; the Next.js server
and Feishu Worker call Supabase. Therefore the current browser does not require
direct access to a target Supabase endpoint. This conclusion must be revisited
if a future client component imports or constructs Supabase requests.

### 4.3 Auth endpoints in use

- `POST /auth/v1/token?grant_type=password`
- `POST /auth/v1/token?grant_type=refresh_token`
- `POST /auth/v1/otp`
- `POST /auth/v1/verify`
- `POST /auth/v1/logout`
- `GET /auth/v1/user`
- `POST /auth/v1/signup` (guarded; production self-signup disabled)
- `/auth/v1/admin/users` list/create/read/update/delete for controlled member
  provisioning and cleanup

### 4.4 REST/RPC coupling

The runtime reads or writes the public Work OS tables listed in section 3.2,
including profiles/workspaces/members, projects/tasks/collaboration,
notifications/outbox, Feishu directory/bindings/events/work records, reports,
delivery, runner, results/events and settings.

RPC use includes workspace access/administration, comments, Feishu binding and
event/outbox claims, notification enqueueing, report scheduling, routine duty,
task updates, member organization, and Runner lifecycle functions. Exact
function signatures and execute ACLs must survive the restore.

### 4.5 API-key compatibility warning

The current code sometimes sends the configured anonymous or service-role key
both as `apikey` and as `Authorization: Bearer ...`. The current Envoy gateway
supports new opaque publishable/secret keys, but a zero-code cutover must not
silently replace a legacy JWT with an opaque key under these variables.

Recommended first cutover:

1. use newly generated self-hosted legacy `anon` and `service_role` JWT keys
   under the existing application variable names;
2. prove all Auth/REST/Admin paths in staging;
3. migrate to opaque `sb_publishable_*` / `sb_secret_*` keys only in a separate,
   tested application change.

## 5. Alibaba Cloud current-host audit

### 5.1 Current live evidence

| Item | Result | Evidence |
|---|---|---|
| Provider/product surface | Alibaba Cloud Simple Application Server console | `CONSOLE` |
| Instance label | `Ubuntu-iyfx` | `CONSOLE` |
| Region | China North 2 / Beijing | `CONSOLE` |
| Public DNS | resolves | `LIVE_API` |
| HTTPS health | `200` | `LIVE_API` |
| HTTP behavior | `301` to HTTPS | `LIVE_API` |
| TLS certificate window | `2026-08-21` through `2026-11-19` UTC | `LIVE_API` |
| Public port 22 | reachable; authentication denied | network probe |
| Public ports 80/443 | reachable | network probe |
| Public 3000/3002/3310 | closed or filtered | network probe |
| Public 5432/6543 | closed or filtered | network probe |
| Public 8000/8443 | closed or filtered | network probe |

The external probe proves Internet reachability only. It does not prove that a
port has no private listener behind the security group.

The existing host is a Simple Application Server (SWAS), not an ECS instance in
a user-selected VPC. Alibaba assigns the SWAS network. A dedicated ECS cannot be
specified as being in the "same VPC" or vSwitch. The supported private path is
SWAS Service Interconnection, implemented with VPC peering to a non-overlapping
user-managed VPC in the same region. Enabling it for the first time is a future
network change and can briefly stop regional SWAS instances; it was not enabled
or changed in A1.0.

### 5.2 Internal inventory blocker

The following required items are `BLOCKED` for current-state re-verification:

- CPU cores;
- RAM total/available;
- swap;
- disk size/free, filesystem, IOPS/load;
- OS release;
- Docker and Docker Compose versions;
- Node/npm versions;
- internal service and container inventory;
- exact `opc.service`, `opc-feishu-worker.service`, and Nginx state;
- exact internal listeners/process owners.
- current SWAS availability zone, private CIDR/IP, and interconnection state;
- target VPC/vSwitch/security-group IDs and proof that their CIDRs do not
  overlap the SWAS network.

Reason:

- the previous one-time deployment key was deliberately removed after the last
  production handoff;
- a fresh BatchMode SSH attempt with the current local key returned
  `Permission denied (publickey)`;
- current Alibaba Workbench tabs existed, but were owned by another browser
  control session and a fresh read-only console tab timed out.

No new key, account, port, or cloud configuration was created. Historical
repository records still say the app listens on `127.0.0.1:3002` and that
`opc.service`, `opc-feishu-worker.service`, and Nginx were active at the prior
release acceptance. Those are reference-only and are not represented as a
current A0 host pass.

## 6. Security boundary for the target

- PostgreSQL `5432` must not be Internet-accessible.
- Supavisor/database ports must be limited to the database host/VPC and
  explicitly authorized application/security-group sources.
- Envoy `8000` is private between the Work OS host and database host, or is
  reached only through a controlled TLS reverse proxy.
- Envoy admin `9901` must remain container-local and never be exposed; its
  config dump contains rendered credentials.
- Studio/postgres-meta must be private, VPN/bastion/IP-allowlisted, or disabled
  when not in use.
- Only the application Nginx public surface retains `80/443` exposure.
- Secrets live outside Git with root-only/service-readable permissions; audit
  output records only variable names and presence.
- Alibaba security groups use private source CIDR/IP rules, not `0.0.0.0/0`,
  for database and administration paths. A source-security-group reference is
  not assumed to cross the SWAS/ECS peering boundary.

## 7. A0 risks and blockers

| Risk/blocker | Severity | Required closure |
|---|---|---|
| Current host CPU/RAM/disk/IO/service inventory unavailable | P0 before A1 provisioning decision is executed | grant a time-limited read-only Workbench/SSH session and run the documented host probe |
| SWAS CIDR/AZ/interconnection state unavailable | P0 before ECS creation | open an authorized Workbench/console path; prove a non-overlapping target VPC/vSwitch design |
| Custom SMTP current state not re-verified | P1 before email OTP acceptance | verify Platform Auth mail settings and design self-hosted SMTP |
| Legacy JWT vs opaque API-key behavior | P0 before staging cutover | keep legacy keys for first cutover or ship a separately tested key-handling change |
| Source PG/Auth service schema may be newer than pinned self-host stack | P0 | pin current snapshot, run official restore rehearsal, resolve version mismatches |
| 101 source sessions and 101 unrevoked refresh tokens | expected cutover effect | force re-login; do not claim session preservation |
| Source trigger estimate drift (`41` known vs `22` current user triggers) | acceptance ambiguity | use catalog definition and current `22` baseline |

## 8. Official references checked on 2026-08-24

- [Self-Hosting with Docker](https://supabase.com/docs/guides/self-hosting/docker)
- [Restore a Platform Project to Self-Hosted](https://supabase.com/docs/guides/self-hosting/restore-from-platform)
- [Upgrade to PostgreSQL 17](https://supabase.com/docs/guides/self-hosting/postgres-upgrade-17)
- [Envoy becomes the default API gateway](https://supabase.com/changelog/48048-self-hosted-supabase-envoy-becomes-the-default-api-gateway-b)
- [API_EXTERNAL_URL includes /auth/v1](https://supabase.com/changelog/47093-self-hosted-supabase-api-external-url-to-include-auth-v1)
- [Analytics and Vector become opt-in](https://supabase.com/changelog/46084-self-hosted-supabase-making-analytics-and-vector-opt-in)
- [Self-hosted Docker changelog](https://github.com/supabase/supabase/blob/master/docker/CHANGELOG.md)
- [Alibaba Cloud ECS security groups](https://www.alibabacloud.com/help/en/ecs/user-guide/start-using-security-groups)
- [Alibaba Cloud ECS snapshots](https://www.alibabacloud.com/help/en/ecs/user-guide/snapshot-overview/)
- [Alibaba Cloud ESSD](https://www.alibabacloud.com/help/en/ecs/user-guide/essds)
- [Alibaba Cloud SWAS Service Interconnection](https://www.alibabacloud.com/help/en/simple-application-server/user-guide/manage-service-interconnection)
- [Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [Ubuntu release lifecycle](https://ubuntu.com/about/release-cycle)

## 9. INFRA A0 VERDICT

`DESIGN COMPLETE / SOURCE AUDIT PASS / HOST INTERNAL AUDIT BLOCKED`

Recommended target: `DEDICATED ECS`

The Platform Edge Function blocker is now closed. The host/internal-topology
blocker remains. Do not restore production data or change production
configuration until it is closed.

## 10. INFRA A1.0 VERDICT

`BLOCKED — HOST INTERNAL INVENTORY AND NON-OVERLAPPING NETWORK TOPOLOGY NOT VERIFIED`

Completed read-only findings:

- target remains `DEDICATED ECS` in `cn-beijing`;
- the browser does not directly access Supabase, so no public target API is
  required;
- the existing SWAS and target ECS require approved same-region Service
  Interconnection/VPC peering, not an assumed shared VPC;
- Platform Edge Functions are confirmed as `0` by the operator's independent
  API check;
- the exact provisioning baseline is recorded in
  [ALIYUN_SUPABASE_TARGET_SPEC.md](./ALIYUN_SUPABASE_TARGET_SPEC.md).

Minimal unblock action: open a fresh Alibaba Workbench terminal for
`Ubuntu-iyfx` that is not controlled by another Codex/browser session and
explicitly hand that tab to this task. Alternative: explicitly authorize one
time-limited public key, then remove it immediately after the read-only probe.
Do not provide a private key, root password, or permanent credential.
