# Infrastructure Migration Plan — Supabase Canada → Alibaba Cloud

Status: `A1.0 SPEC COMPLETE / PROVISIONING BLOCKED — DO NOT EXECUTE`

Decision: `DEDICATED ECS`

Source audit: [SUPABASE_ALIYUN_MIGRATION_AUDIT.md](./SUPABASE_ALIYUN_MIGRATION_AUDIT.md)

## 1. Decision

Recommended target: `DEDICATED ECS`

Do not deploy self-hosted Supabase on the existing Work OS host.

The current dataset is small, but data size is not the deciding factor. The
existing host already carries the public Nginx, Next.js application, and
Feishu Worker; its current CPU/RAM/disk/IO headroom could not be re-verified.
Putting PostgreSQL and the Supabase service stack on it would couple every app
restart, disk incident, capacity spike, patch window, and rollback to the same
failure domain.

A dedicated ECS adds one instance and one private-network path, but gives the
database independent storage, backups, maintenance, security-group rules, and
recovery. That is the smaller production risk.

## 2. Same host vs dedicated ECS

| Dimension | Option A — same host | Option B — dedicated ECS |
|---|---|---|
| CPU/RAM | competes with Next.js, Worker and Nginx; current headroom blocked | reserved for PostgreSQL/Supabase; independently measurable |
| Disk/IOPS | app logs/builds and WAL/data share disk pressure | dedicated ESSD and separate capacity alarms |
| Failure domain | one host failure removes app, Auth and database | app and database failures are isolated |
| Backups | same-host backup staging can amplify disk incidents | backup jobs and snapshots isolated from app host |
| Security | more local ports/processes on Internet-facing host | database SG can allow only the app host/private admin path |
| Maintenance | DB patch/restart risks public app/Worker | DB maintenance has its own window |
| Cost | one host; lowest direct bill | one additional ECS, ESSD, snapshots/OSS |
| Complexity | fewer hosts but tightly coupled operations | VPC/SG/monitoring required; cleaner ownership |
| App latency | loopback | low same-region peering latency; verify after interconnection |
| Operational risk | high due to shared blast radius | lower; recommended |

Final recommendation: `DEDICATED ECS`.

## 3. Target architecture

```text
Internet / Feishu
       |
       v
Existing Alibaba host
  Nginx :443
  Work OS App :127.0.0.1:3002
  Feishu Worker
       |
       | SWAS Service Interconnection / VPC peering
       | private CIDR, SG-authorized source only
       v
Dedicated Alibaba ECS — no public database ports
  Envoy API Gateway :8000 (private)
      +-- Auth /auth/v1/*
      +-- PostgREST /rest/v1/*
      +-- Realtime / Storage only if retained by pinned default stack
  Supavisor (private)
  PostgreSQL 17
  Studio + postgres-meta (private/admin only)
       |
       +--> encrypted off-host backup / OSS
       +--> ECS automatic snapshots and cross-region copy
```

PostgreSQL `5432`, pooler ports, Studio, postgres-meta, Envoy admin `9901`, and
Docker management are never publicly exposed.

The current browser bundle does not call Supabase directly. The target API
therefore stays private at
`https://supabase-api.internal.chengfengjiaoyu.cn`: PrivateZone resolves it to
the ECS private IP, Nginx terminates TLS on the ECS, and local Envoy remains on
port `8000`. Public DNS has no A/AAAA record for this name. DNS, certificate,
Nginx, and application environment changes are later approved actions, not
A1.0 work.

## 4. Initial target sizing

Supabase's current self-hosting guide lists 2 cores/4 GB RAM/40 GB SSD as the
minimum and 4 cores/8 GB+/80 GB+ SSD as the recommendation for all components.
This production plan starts above the minimum:

- dedicated ECS: `4 vCPU / 16 GB RAM`;
- encrypted ESSD PL1 data disk: `100 GB` initial;
- separate system disk;
- swap: small emergency buffer only, not database capacity;
- region: Alibaba Cloud `cn-beijing`;
- network: a user-managed ECS VPC/vSwitch whose CIDR does not overlap the
  Alibaba-managed SWAS VPC; same-region Service Interconnection/VPC peering is
  required before application traffic can use the private path;
- no public IPv4 required if Alibaba Workbench/bastion, package egress, backups,
  and monitoring are available through private/NAT paths.

The extra RAM is deliberate headroom for PostgreSQL page cache, Auth,
PostgREST, Studio/meta, gateway and restore operations. The current data volume
does not justify a larger instance. Resize only after A1 load/IO measurements.

Use the current official Docker snapshot and pin:

- release tag and `.supabase-version`: `self-hosted/v0.8.0`;
- release commit: `241bb11c0627f2981746d37033f57dbfa81d29b0`;
- the Compose files and their image tags;
- per-architecture image digests resolved and recorded during A1.1 before
  startup;
- PostgreSQL `17` (current source is `17.6`);
- Envoy as the default gateway.

Do not track `master` unpinned. Do not start a new PostgreSQL 17 container on a
PostgreSQL 15 data directory.

The pinned `v0.8.0` images are Studio `2026.08.03-sha-022b374`, Envoy
`v1.39.0`, GoTrue `v2.189.0`, PostgREST `v14.12`, Realtime `v2.102.3`, Storage
`v1.60.4`, imgproxy `v3.30.1`, postgres-meta `v0.96.6`, Edge Runtime `v1.74.0`,
PostgreSQL `17.6.1.136`, and Supavisor `2.9.5`. Edge Runtime is listed only to
make the upstream snapshot auditable; it is omitted from this target because
repository and Platform Edge Function counts are both zero.

## 5. Supabase component plan

| Component | Plan |
|---|---|
| PostgreSQL 17 | required; version-aligned restore target |
| Supavisor | private connection pooling; no Internet exposure |
| Envoy | required default gateway; private `8000`; no Kong legacy baseline |
| Auth | required; `API_EXTERNAL_URL` includes `/auth/v1` |
| PostgREST | required |
| Studio | retain for operations but private/VPN/bastion only |
| postgres-meta | retain with Studio; private; current config uses `postgres`, not legacy `supabase_admin` |
| Realtime | keep pinned default for first rehearsal; current publication has zero tables; remove later only if measured value justifies customization |
| Storage/imgproxy | keep pinned default for first rehearsal; current buckets/objects are zero |
| Edge Runtime | omit; repository and operator-reverified Platform counts are both zero |
| Analytics/Vector | do not enable; now optional and not required by Auth/REST/Storage/Realtime |
| GraphQL | do not enable; source has no `pg_graphql` extension and fresh PG17 defaults it off |

Kong is not the target. It is only a temporary compatibility override if an
explicit staging failure proves Envoy cannot meet an existing route contract.

## 6. Self-hosted configuration boundary

Application environment variables changed at cutover:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

`OPC_DATA_BACKEND` remains `supabase`. `OPC_PUBLIC_URL` remains the public Work
OS origin.

Self-hosted-only configuration includes, without recording values:

- `SUPABASE_PUBLIC_URL`
- `API_EXTERNAL_URL` ending in `/auth/v1`
- `SITE_URL`
- `POSTGRES_PASSWORD`
- JWT/asymmetric signing keys
- legacy `ANON_KEY` / `SERVICE_ROLE_KEY` for first-cutover compatibility
- publishable/secret keys for later migration
- `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD`
- `PG_META_CRYPTO_KEY`
- Realtime encryption key
- SMTP sender/host/port/user/password
- Auth redirect allowlist and email templates

Use newly generated target secrets. Do not reuse the Platform JWT secret or
database password. Secret files remain outside the repository and have
root/service-only permissions.

## 7. Migration method

Use the official Platform-to-self-hosted path. Do not use a raw whole-cluster
`pg_dump` as the primary method.

Official export artifacts:

```text
roles.sql   <- supabase db dump --role-only
schema.sql  <- supabase db dump
data.sql    <- supabase db dump --use-copy --data-only
```

The CLI applies Supabase-specific filtering for internal schemas and reserved
roles. A1 uses the exact current CLI help/output and official documentation;
commands are not executed in A0.

Restore sequence in the isolated target:

1. prepare the pinned PostgreSQL 17 self-hosted stack;
2. confirm all source extensions are available;
3. run a diagnostic rehearsal without a single transaction to identify version
   or service-schema mismatches;
4. rebuild/reset only the disposable staging database;
5. run the final rehearsal with `ON_ERROR_STOP=1` and one transaction;
6. restore roles, schema, then data with triggers disabled only for import;
7. restart/recreate only staging services that require refreshed metadata;
8. perform catalog, row-count, Auth, RLS and application acceptance.

Do not hand-edit dump content until a specific reproducible mismatch is
identified and recorded. PostgreSQL 17-only settings and newer Auth/Storage
columns are known mismatch classes; any filter becomes a reviewed migration
artifact with a before/after diff.

## 8. Migration phases and gates

### A1 — Prepare self-hosted staging

- close the A1.0 host-inventory and SWAS-network-topology blockers;
- obtain explicit cost approval for `Create Dedicated ECS`;
- provision dedicated ECS, ESSD, private SG and monitoring;
- separately approve and schedule SWAS Service Interconnection because first
  enablement can briefly interrupt regional SWAS instances;
- pin the current self-hosted release;
- generate target-only secrets;
- start the stack without production DNS/config changes;
- verify service health, private routing and no public DB/admin ports.

Gate: all containers healthy; PostgreSQL 17; Envoy routes Auth/REST; public
scan shows no `5432/6543/8000/8443/9901`.

### A2 — Schema restore rehearsal

- obtain official `roles.sql` and `schema.sql` under a controlled migration
  workspace;
- restore to disposable staging;
- verify schemas, extensions, 45 public tables, 83 indexes, 106 FKs, RLS,
  policies, functions, triggers, enums and grants.

Gate: zero unexplained catalog differences.

### A3 — Data restore rehearsal

- restore `data.sql` to fresh disposable staging;
- compare all public table counts plus Auth/Storage service tables;
- do not use or expose business row content in reports.

Gate: exact count parity at the same source snapshot.

### A4 — Auth verification

- verify Auth service schema compatibility;
- test an existing dedicated account with its original email/password;
- test email OTP through configured staging SMTP;
- verify refresh/logout/get-user/forced password-change;
- prove Platform-issued tokens are rejected and re-login is required;
- verify Feishu SSO session provisioning.

Gate: original password works; no password reset required; old session is not
accepted; no password/hash exported to evidence.

### A5 — RLS/function/trigger verification

- compare catalog inventories;
- run owner/admin/member/business-Boss/direct-manager/project-owner and
  cross-workspace authorization matrix;
- verify direct client forgery of notifications/outbox remains denied;
- verify function owner, security mode, search path and execute ACL.

Gate: cross-workspace leakage `0`; unauthorized writes denied.

### A6 — Application staging cutover

- change only the three Supabase application variables in an isolated staging
  app/Worker environment;
- keep legacy anon/service-role JWT compatibility for first cutover;
- run Work OS and Feishu staging against the restored backend.

Gate: full dry-run checklist below passes.

### A7 — Real user test

- use dedicated test users/workspace only;
- complete login, permissions, provisioning, Feishu, notification, report and
  delivery scenarios;
- remove test residue from staging only after evidence capture.

Gate: P0/P1 `0`.

### A8 — Production cutover

- announce a short write freeze;
- keep the application readable or in explicit maintenance mode;
- stop/pause Worker writes and scheduled notification delivery;
- take the final official dump;
- restore the final target and compare acceptance baselines;
- update the three application/Worker variables;
- restart app/Worker in the approved window;
- keep writes frozen through critical smoke tests;
- require every user to sign in again;
- unfreeze only after the rollback gate passes.

Gate: health/Auth/RLS/Feishu/report/provisioning pass before writes reopen.

### A9 — Rollback window

- keep the Canada project running and unchanged;
- do not delete it, pause it, revoke its credentials, or rotate its keys;
- retain the source snapshot manifest and target restore artifacts securely;
- recommended rollback window: `7 days`, followed by explicit retirement
  approval only after backup/restore evidence.

### A10 — Source retirement

- verify no application/Worker request reaches the old project;
- complete a target restore drill from off-host backup;
- obtain explicit approval;
- only then schedule source pause/retirement and later credential revocation.

Source retirement is a separate destructive task, not implied by migration
success.

## 9. Dry-run acceptance checklist

### Data/catalog parity

- Auth users: `55` at A0 snapshot, refreshed at dump time;
- identities: `57`, with provider distribution refreshed;
- profiles, workspaces, workspace_members, departments, projects, tasks;
- notifications and notification_outbox;
- all Feishu, report, delivery, work-event/result and runner tables;
- 45 public tables / 45 RLS enabled;
- 89 public policies;
- 50 public functions plus 2 `opc_private` functions;
- 22 non-internal public triggers;
- five enabled extensions;
- index/FK/grant/enum inventory;
- storage buckets/objects;
- Realtime publication membership;
- migrations `001–018`.

Counts are refreshed immediately before each dump; A0 values are not frozen
production expectations.

### Auth

- email/password login with original password;
- email OTP request/verify;
- refresh;
- get user;
- logout;
- `must_change_password` first-login path;
- admin member provisioning;
- password change and fresh relogin;
- old Platform token rejected;
- public signup remains disabled;
- OAuth/SAML/MFA/anonymous remain disabled unless separately approved.

### Authorization/business behavior

- Owner/Admin/Member system roles;
- independent business Boss role;
- direct manager, project owner and ordinary colleague task-edit matrix;
- cross-workspace read/write denial;
- member provisioning and cleanup;
- Feishu directory sync and binding;
- Feishu inbound idempotency and notification/outbox delivery;
- daily plan/report draft/submit/revision/confirmation;
- notification read and direct-write denial;
- report policies/viewers/schedule;
- delivery project/cohort/group/day-plan/progress;
- Runner registration/job lifecycle;
- `work_events` and `work_results` evidence.

### Runtime/security

- Envoy `/auth/v1/*` and `/rest/v1/*` paths;
- `API_EXTERNAL_URL` has exactly one `/auth/v1` suffix;
- no public database/pooler/gateway/admin/Studio ports;
- Studio reachable only by the selected private admin path;
- app and Worker use the same target endpoint/keys;
- no source secrets in logs, docs, process arguments or Git;
- backup job and one isolated restore pass.

## 10. Cutover and write freeze

A short write freeze is required. Without it, source writes after the final dump
would not exist in the target. Long-term dual write is rejected because it adds
two-system consistency and rollback complexity for no current need.

Recommended freeze order:

1. block new Work OS writes with an explicit maintenance response;
2. pause Feishu Worker ingestion/outbox and scheduled jobs;
3. confirm active source write rate is zero;
4. final dump/restore/compare;
5. switch app and Worker together;
6. run critical tests while writes remain frozen;
7. either roll back safely or reopen target writes.

The write-freeze duration is determined by the measured A3 rehearsal, not a
guess. Schedule the window at least twice the rehearsal's p95 duration plus a
fixed verification buffer.

## 11. Rollback strategy and rollback point

Rollback triggers:

- Auth login/original-password failure;
- RLS or cross-workspace failure;
- Feishu ingest/delivery failure;
- sustained API 5xx;
- missing catalog/data rows;
- provisioning/password-change failure;
- unexpected duplicate task/report/notification writes.

Safe rollback sequence while writes are still frozen:

1. restore the old Supabase endpoint/key variables;
2. restart App and Worker;
3. point all traffic back to Canada;
4. verify public health, login, workspace isolation, Worker readiness and one
   controlled Feishu message;
5. retain the new instance and logs for analysis; do not destroy it.

Rollback point:

> The clean rollback point ends when production writes are reopened on the new
> backend.

After the first accepted target write, the Canada source is stale. A later
rollback requires another write freeze and an explicit decision to export/replay
the target delta or accept data loss. This plan does not hide that risk with
long-term dual write.

## 12. Backup and restore design

Minimum production backup set:

### Daily

- one transaction-consistent encrypted logical backup of roles/schema/data;
- upload off-host to a dedicated private OSS bucket;
- retention: `30 days`;
- checksum and manifest contain counts/versions, never secrets.

### Weekly

- weekly full logical backup retained `8 weeks`;
- ECS automatic data-disk snapshot retained `14 days` for fast disk recovery;
- copy one weekly snapshot or backup to a second Alibaba region.

### Longer retention

- one monthly encrypted logical backup retained `12 months`, subject to the
  business/data-retention policy.

### Restore drill

- monthly isolated restore to a disposable private ECS/database;
- verify PostgreSQL/service versions, checksum, catalog counts, Auth login and
  one authorization matrix;
- record RPO/RTO and destroy the disposable environment only through a
  separately approved cleanup task.

ECS snapshots are a fast disk rollback layer, not the only database backup.
Logical off-host backups remain required. Add continuous WAL/PITR only when the
business requires an RPO below 24 hours; it is not part of the minimum A1 stack.

Encrypt:

- ESSD/cloud disks;
- snapshots;
- OSS objects;
- backup transport;
- target secret files.

## 13. Monitoring and operating thresholds

Before production cutover, alert on:

- database disk usage at 70/80/90%;
- memory pressure and sustained swap activity;
- CPU/load saturation;
- ESSD latency/IOPS/throughput;
- PostgreSQL connection/pool saturation;
- WAL growth and failed checkpoints;
- Auth/PostgREST/Envoy 5xx and latency;
- container unhealthy/restart loops;
- backup age/failure and restore-drill age;
- certificate expiry if a target TLS endpoint is introduced.

No automatic database failover is added in A1. Add HA only after the dedicated
single-node stack has measured availability/RTO requirements; premature HA
would multiply operational failure modes.

## 14. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Self-hosted version drift | pin one tested snapshot and image set; update only through staging |
| PG17/Auth/Storage schema mismatch | official three-file dump; diagnostic restore then transactional restore |
| Passwords do not work | dedicated original-password test before cutover; never reset production users to make the test pass |
| Old sessions fail | expected; announce forced re-login |
| Wrong key type | legacy JWT keys for zero-code first cutover; opaque-key migration later |
| Cross-workspace/RLS regression | real authenticated authorization matrix; count parity is insufficient |
| Public database/admin exposure | private peered VPC + SG source-CIDR rules; external port scan |
| Same-host outage | dedicated ECS decision |
| Backup exists but cannot restore | monthly isolated restore drill |
| Rollback loses target writes | keep writes frozen through rollback gate; explicit delta decision after unfreeze |
| SMTP/OTP gap | configure and live-test staging SMTP before production |
| SWAS/ECS CIDRs overlap | record current SWAS CIDR and choose a non-overlapping ECS VPC/vSwitch before creation |
| First Service Interconnection enablement interrupts SWAS | separate approval and maintenance window; do not bundle with provisioning |

## 15. A1 entry gate

A1 may start only when all are true:

- temporary read-only host access is available;
- CPU/RAM/swap/disk/filesystem/load/IO and service/listener inventories are
  recorded without secret values;
- Platform Edge Function count is verified as `0`;
- dedicated ECS budget/region/VPC/SG/backup owner is approved;
- target hostname/private routing and SMTP approach are decided;
- SWAS AZ/CIDR/interconnection state is recorded and target CIDR non-overlap is
  proven;
- no production configuration or data action is bundled into the preflight.

## 16. INFRA A1.0 VERDICT

`BLOCKED — HOST INTERNAL INVENTORY AND NETWORK TOPOLOGY NOT VERIFIED`

Recommended target: `DEDICATED ECS`

The exact requested baseline is recorded in
[ALIYUN_SUPABASE_TARGET_SPEC.md](./ALIYUN_SUPABASE_TARGET_SPEC.md). The next
cost-bearing action is `Create Dedicated ECS`, but it must not start until the
remaining read-only blocker is closed and the user approves the complete spec.
Do not dump, restore, deploy, restart, or change production configuration as
part of A1.0.
