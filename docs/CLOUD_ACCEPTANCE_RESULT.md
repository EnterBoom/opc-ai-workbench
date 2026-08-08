# OPC Cloud Multiplayer Acceptance Result

## Run

- Version: `V2.2.1 Cloud Multiplayer Acceptance`
- Branch: `test/v2.2.1-cloud-multiplayer`
- Demo run ID: `20260808060732`
- Demo workspace ID: `520d345c-73d9-44b3-8649-b760cb904333`
- Tester: `NOT_STARTED`
- Date: `2026-08-08`

## Environment

- Deployment URL: `http://127.0.0.1:3002/login` (local app connected to cloud Supabase; no separate public deployment config found)
- Supabase project: `vijucpzkomybahtpeadw.supabase.co`
- Browser(s): `NOT_STARTED`
- Separate browser profiles/incognito used: `NOT_STARTED`

## Summary

- P0 failures: `0`
- P1 failures: `0`
- P2 observations: `0`
- Overall: `BLOCKED` pending manual multiplayer acceptance; the user explicitly requested no automatic six-account acceptance.

## Cases

| Case | Status | Evidence / actual behavior | Severity if failed |
|---|---|---|---|
| A1 six users can log in | NOT_RUN | Six accounts seeded; manual login intentionally deferred. | P0 |
| A2 personal + team workspace visible | NOT_RUN | Manual session check intentionally deferred. | P0 |
| A3 personal/team isolation | NOT_RUN | Manual session check intentionally deferred. | P0 |
| B1 owner organization structure correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| B2 member self organization context correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| B3 member cannot admin org | NOT_RUN | Manual acceptance intentionally deferred. | P0 |
| C1 assignee Today pool correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| C2 collaborator pool correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| C3 waiting-on-me pool correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| C4 waiting-for-others semantics correct | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| D1 cross-account create + assignee + collaborator | NOT_RUN | Manual acceptance intentionally deferred. | P0/P1 |
| D2 waiting target propagates to other user | NOT_RUN | Manual acceptance intentionally deferred. | P0/P1 |
| D3 waiting clear persists and event recorded | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| D4 clear all collaborators persists | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| E1 assignment notification | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| E2 collaborator notification | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| E3 waiting-on-you notification | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| E4 @ mention notification | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| F1 work result attribution | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| F2 review/team visibility boundaries | NOT_RUN | Manual acceptance intentionally deferred. | P0/P1 |
| G1 owner/admin management view | NOT_RUN | Manual acceptance intentionally deferred. | P1 |
| G2 member manager access rejected | NOT_RUN | Manual acceptance intentionally deferred. | P0 |
| H1 multi-session refresh consistency | NOT_RUN | Manual acceptance intentionally deferred. | P0/P1 |

## P0 failures

None recorded yet.

## Seeder / environment notes

- Initial run `20260808060604` failed at `POST /rest/v1/tasks` with `400 All object keys must match`.
- Retry `20260808060652` failed because the normalizer supplied `blocker: null` despite the database `NOT NULL` default.
- The acceptance seeder was minimally hardened to normalize bulk rows and preserve the task blocker default. Final run `20260808060732` succeeded.
- The two partial runs remain in cloud storage because cleanup was explicitly not run.

## P2 observations

None recorded yet.

## Screenshots / references

Add local screenshot names, URLs or notes here. Do not commit files containing passwords, service-role keys or private credentials.

## Decision

After the test, choose exactly one:

- `V2.2.1 PASS → merge V2.2 and begin V2.3 AI Work Coach`
- `V2.2.1 FAIL → create V2.2.2 cloud-fix active plan`
- `BLOCKED → fix environment/deployment before product changes`
