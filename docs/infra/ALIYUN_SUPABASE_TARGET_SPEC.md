# Alibaba Cloud Dedicated ECS Target Specification — A1.0

Date: `2026-08-24`

Scope: provisioning readiness and host inventory closure only

Execution status: `SPECIFIED / NOT CREATED / NOT DEPLOYED`

## 1. A1.0 decision

Target: `DEDICATED ECS`

Verdict:

`BLOCKED — HOST INTERNAL INVENTORY AND NON-OVERLAPPING NETWORK TOPOLOGY NOT VERIFIED`

The target specification is complete enough for review, but it is not approved
for execution. No instance, disk, VPC, vSwitch, security group, route, DNS
record, certificate, key, service, container, or database was created or
changed in A1.0.

## 2. Current Work OS host inventory

Current public facts:

| Item | A1.0 result |
|---|---|
| Alibaba product | Simple Application Server (SWAS) |
| Instance label | `Ubuntu-iyfx` |
| Region | China North 2 / Beijing (`cn-beijing`) |
| Public HTTPS health | `200` |
| HTTP | `301` to HTTPS |
| Publicly reachable ports | `22`, `80`, `443`; SSH authentication denied |
| Publicly closed/filtered ports checked | `3000`, `3002`, `3310`, `5432`, `6543`, `8000`, `8443` |

Required internal facts remain unverified:

| Item | Status |
|---|---|
| vCPU count/model/load | `BLOCKED` |
| RAM total/available | `BLOCKED` |
| Swap total/use | `BLOCKED` |
| Disk devices, filesystem, capacity/free | `BLOCKED` |
| Disk IOPS/latency/queue pressure | `BLOCKED` |
| OS release/kernel | `BLOCKED` |
| Docker/Compose versions and containers | `BLOCKED` |
| Node.js/npm versions | `BLOCKED` |
| systemd/Nginx service state | `BLOCKED` |
| Internal listeners and process owners | `BLOCKED` |
| SWAS availability zone/private IP/CIDR | `BLOCKED` |
| Existing Service Interconnection state | `BLOCKED` |

Reason: BatchMode SSH returned `Permission denied (publickey)`. Existing Alibaba
Workbench/console tabs belonged to another browser-control session, and a fresh
console navigation timed out. No access-control bypass was attempted.

Minimal unblock action: open a fresh Alibaba Workbench terminal for
`Ubuntu-iyfx`, ensure it is not controlled by another Codex/browser session,
and explicitly hand that tab to this task. The alternative is explicit approval
for one time-limited public key; only the public key may be supplied, and it
must be removed immediately after this read-only probe. Never provide a private
key, root password, permanent key, or weakened SSH configuration.

Read-only probe to run after authorization:

```sh
nproc
lscpu
free -h
swapon --show
df -hT
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS
uptime
vmstat 1 5
iostat -xz 1 5
cat /etc/os-release
docker version
docker compose version
docker ps --format '{{.Names}}\t{{.Status}}\t{{.Ports}}'
node --version
npm --version
systemctl --no-pager --type=service --state=running
systemctl --no-pager status opc.service opc-feishu-worker.service nginx.service
ss -lntup
ip -brief address
ip route
```

Output must be reduced to numeric inventory and service/listener metadata; no
environment values, process command lines containing credentials, or business
data may be recorded.

## 3. Browser/API reachability decision

Current architecture does not require a browser-accessible Supabase endpoint.
The browser calls same-origin Work OS routes. The Next.js server and Feishu
Worker construct Supabase Auth/REST requests on the server.

A1.0 evidence:

- no `@supabase/supabase-js` browser client;
- server-side endpoint/key loader is centralized in
  `lib/backend/supabase.mjs`;
- 33 production JavaScript chunks had zero matches for the current Supabase
  endpoint, `/auth/v1`, or `/rest/v1`.

Decision: target Supabase API, Studio, database, and administration surfaces
remain private. No public target API hostname, public IPv4, or Internet ingress
is required. Re-evaluate this decision before shipping any future client-side
Supabase consumer.

## 4. Exact ECS purchase specification

| Field | Required selection |
|---|---|
| Billing | subscription or pay-as-you-go per operator choice; no purchase in A1.0 |
| Region | China North 2 / Beijing (`cn-beijing`) |
| Availability zone | `BLOCKED`: select only after current SWAS AZ and live SKU availability are visible; do not silently substitute region |
| Instance family/type | general purpose x86, `ecs.g8i.xlarge` |
| Compute | `4 vCPU / 16 GiB RAM` |
| Architecture | `x86_64` |
| OS image | Alibaba Cloud public image, Ubuntu Server `24.04 LTS`, x86_64, latest available patched image at creation time |
| System disk | `40 GiB`, encrypted ESSD PL1 |
| Data disk | `100 GiB`, encrypted ESSD PL1, dedicated to PostgreSQL/Supabase durable data |
| Public IPv4/EIP | `NO` |
| Public bandwidth | `0` |
| IPv6 Internet exposure | `NO` |
| Instance name | `opc-supabase-prod-01` |
| Hostname | `opc-supabase-prod-01` |
| Deletion protection | enabled before production data exists |
| Automatic release | disabled |
| Security group | new dedicated stateful SG; rules in section 6 |
| Monitoring | CloudMonitor agent/host metrics plus container/PostgreSQL health |
| Snapshots | automatic data-disk snapshots; final retention follows the migration plan |

`ecs.g8i.xlarge` is the current documented 4-vCPU/16-GiB g8i size. The ECS buy
page is authoritative for per-zone stock. If unavailable in the selected zone,
stop and re-review the zone/type/cost; do not silently downgrade, change
architecture, or purchase a burstable instance.

The OS public image ID changes as Alibaba publishes patched images, so A1.1 must
record the selected immutable image ID in its evidence before creation. A
Marketplace or prebuilt Docker/Supabase image is not allowed.

## 5. VPC, vSwitch, routes, and egress

The current host is SWAS. Its VPC is assigned by Alibaba and is not a target ECS
VPC that this plan can select.

Required target topology:

```text
Existing SWAS, cn-beijing
  Alibaba-assigned SWAS VPC
          |
          | SWAS Service Interconnection
          | same-region VPC peering; future approved change
          v
New user-managed ECS VPC, cn-beijing
  private vSwitch -> opc-supabase-prod-01 (no public IP)
```

Provisioning fields:

| Field | Requirement |
|---|---|
| Target VPC ID | create/select in A1.1 after inventory closure; record exact ID |
| Target VPC CIDR | private RFC1918 range proven not to overlap the SWAS VPC or any connected VPC |
| Target vSwitch ID/CIDR | one private subnet in the selected zone; record exact ID/CIDR |
| Peering | SWAS Service Interconnection to the target VPC, same account and region |
| Route validation | SWAS private IP to ECS private IP and return path both pass |
| Internet ingress | none |
| Package/image egress | existing shared VPC NAT/SNAT if present; otherwise stop for separate cost approval |
| OSS backup path | use the Beijing internal OSS endpoint; bucket creation is a later approved action |

Do not assign a provisional CIDR while the current SWAS CIDR is unknown.
Overlapping CIDRs can prevent the peering path from working.

Alibaba documents that first-time Service Interconnection enablement in a
region can stop all SWAS instances there for about one minute. Treat it as a
separate maintenance-window action. It is free, but it changes the production
network and is not part of A1.0 or automatic ECS creation.

## 6. Security-group and listener specification

Inbound rules on the dedicated ECS SG:

| Port/protocol | Source | Decision |
|---|---|---|
| `443/tcp` | exact SWAS private IP or narrow SWAS private CIDR only | allow target Supabase HTTPS API |
| `22/tcp` | none from Internet; private bastion/Workbench source only if the selected admin path requires it | deny by default |
| `80/tcp` | none | deny; no public ACME HTTP challenge |
| `5432/tcp` | none outside the ECS host | deny |
| `6543/tcp` | none outside the ECS host | deny |
| `8000/tcp` | ECS host/container network only | deny across VPC; Nginx proxies locally |
| `8443/tcp` | none | deny |
| `9901/tcp` | loopback/container-local only | deny |
| Studio/postgres-meta ports | loopback/container-local only | deny |
| ICMP | exact SWAS private IP/CIDR temporarily for route verification, then remove unless monitoring needs it | restricted |

No inbound rule may use `0.0.0.0/0` or `::/0`. Because traffic crosses SWAS/ECS
VPC peering, rules use verified source private IP/CIDR; cross-VPC source-SG
references are not assumed.

Container publication rules:

- Nginx binds ECS private IP `:443`;
- Envoy binds loopback or a private Docker network at `:8000`;
- PostgreSQL, Supavisor, Studio, postgres-meta, and Envoy admin are never bound
  to a public interface;
- Docker's iptables rules must be checked after startup because a container port
  publication can bypass assumptions made from host firewall rules.

## 7. Private URL, DNS, and TLS

Chosen production pattern:

- private URL: `https://supabase-api.internal.chengfengjiaoyu.cn`;
- Alibaba PrivateZone A record: target ECS private IPv4;
- public DNS A/AAAA record: none;
- TLS terminator: Nginx on the dedicated ECS;
- upstream: local Envoy `http://127.0.0.1:8000` or the equivalent private Docker
  network address;
- certificate: Alibaba Cloud certificate or another publicly trusted
  certificate validated by DNS, deployed without exposing port 80;
- application and Worker use the same private HTTPS URL.

This keeps bearer tokens encrypted across the peered private network without a
managed-load-balancer bill. The existing SWAS reverse proxy is not used for the
database API because that would recouple the app and backend failure domains.
An internal ALB is deferred; add it only when measured availability/throughput
or certificate operations justify the extra cost.

Certificate issuance, DNS records, PrivateZone, Nginx configuration, and app
environment changes are future approved actions. None were performed in A1.0.

## 8. Administration path

Preferred order:

1. Alibaba Workbench/Cloud Assistant with audited, time-limited sessions;
2. Alibaba Bastionhost or an existing private management path;
3. time-limited SSH public key over a private route, removed immediately after
   the maintenance window.

No Internet-facing SSH rule, root password exchange, permanent migration key,
or SSH hardening downgrade is allowed. Studio is disabled when not needed and,
when temporarily started, is reached only through a Workbench/private tunnel.

## 9. Pinned Supabase snapshot

Pin:

- tag and `.supabase-version`: `self-hosted/v0.8.0`;
- commit: `241bb11c0627f2981746d37033f57dbfa81d29b0`;
- tag date: `2026-08-11`;
- gateway: Envoy, not Kong;
- PostgreSQL image: `supabase/postgres:17.6.1.136`.

Pinned Compose image tags:

| Component | Tag |
|---|---|
| Studio | `2026.08.03-sha-022b374` |
| Envoy | `v1.39.0` |
| GoTrue | `v2.189.0` |
| PostgREST | `v14.12` |
| Realtime | `v2.102.3` |
| Storage | `v1.60.4` |
| imgproxy | `v3.30.1` |
| postgres-meta | `v0.96.6` |
| PostgreSQL | `17.6.1.136` |
| Supavisor | `2.9.5` |

Edge Runtime is omitted because repository and Platform Edge Function counts
are both `0`. Analytics and Vector remain disabled. Do not follow `master` or
individual `latest` tags. During A1.1, resolve these tags to architecture-
specific image digests and retain both the upstream tag and digest in the
deployment manifest; do not pull a different snapshot under the same plan.

## 10. SMTP gate

Custom SMTP is `REQUIRED BEFORE A4 AUTH REHEARSAL`, not before ECS creation.
Before A4, record presence and ownership—not secret values—for:

- SMTP provider/host/port and TLS mode;
- sender address/name and verified domain;
- credentials stored outside Git;
- SPF, DKIM, and DMARC state;
- staging recipient policy and rate limits;
- Supabase `SITE_URL`, redirect allowlist, and templates.

Email/password can be restored before SMTP is ready, but email OTP acceptance
must remain `BLOCKED` until a real staging message is delivered and verified.

## 11. Resource budget and monitoring

Expected steady-state memory budget on 16 GiB:

| Workload | Budget |
|---|---:|
| PostgreSQL plus filesystem cache | 5–7 GiB |
| Auth, PostgREST, Envoy, Supavisor | 1.5–2.5 GiB |
| Studio and postgres-meta while enabled | 1–2 GiB |
| Realtime, Storage, imgproxy | 1–2 GiB |
| OS, Docker, logs, agents | 1–1.5 GiB |
| Operational headroom | 3–4 GiB |

This is a capacity envelope, not a guarantee that every maximum occurs at
once. Configure only a small emergency swap file; sustained swapping is an
alert, not usable database capacity.

Required measurements before production cutover:

- CPU/load and memory/swap pressure;
- data/system disk used space, IOPS, throughput, latency, and queue depth;
- PostgreSQL connections, slow queries, WAL growth, checkpoints, and locks;
- Envoy/Auth/PostgREST request rate, p95 latency, and 5xx;
- container health/restart count;
- backup age/checksum and last successful restore-drill age;
- private-route latency/loss and TLS certificate expiry.

No HA database, Kubernetes, internal ALB, Redis, continuous WAL archive, or
autoscaling group is included. Add one only after a measured requirement makes
the single-node design insufficient.

## 12. Approval and next action

Remaining blockers before any purchase:

1. authorized read-only current-host probe;
2. current SWAS AZ/private CIDR/interconnection inventory;
3. proof that the selected ECS VPC/vSwitch CIDR does not overlap;
4. confirmation of `ecs.g8i.xlarge`, Ubuntu 24.04, and ESSD PL1 availability in
   the selected Beijing zone;
5. confirmation that an egress NAT path already exists, or separate cost
   approval for one;
6. explicit user approval of this complete specification and its price.

`NEXT COST-BEARING ACTION: Create Dedicated ECS`

`NEXT ACTION REQUIRES USER COST APPROVAL: YES`

Do not begin A1.1, create cloud resources, enable Service Interconnection, or
change production until every blocker above is closed.

## 13. References verified on 2026-08-24

- [Supabase self-hosting with Docker](https://supabase.com/docs/guides/self-hosting/docker)
- [Supabase self-hosted update guide](https://supabase.com/docs/guides/self-hosting/updating)
- [Supabase self-hosted changelog](https://supabase.com/changelog?tags=self-hosted)
- [Alibaba Cloud SWAS Service Interconnection](https://www.alibabacloud.com/help/en/simple-application-server/user-guide/manage-service-interconnection)
- [Alibaba Cloud g8i instance family](https://www.alibabacloud.com/help/en/ecs/user-guide/general-purpose-instance-families)
- [Alibaba Cloud ECS public images](https://www.alibabacloud.com/help/en/ecs/user-guide/public-mirroring-overview)
- [Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [Ubuntu release lifecycle](https://ubuntu.com/about/release-cycle)
