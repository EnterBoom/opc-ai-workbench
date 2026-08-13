# Codex Execution Result

## V2.2.5 release closure

### Git scope

- Release branch: `release/v2.2.5-company-test`.
- Original main: `8730b0ef1d3536cf36708aa3590e4ccfc37426ec`.
- V2.2.5 implementation source: `367d6a7511f5d0958e81f2403021bcda54200d2c`.
- V2.2.5 P0 fix source: `553c3b17207021a4a22308210acd1555cf1f6407`.
- Product/database migration: `NONE`.
- V2.3 started: `NO`.

### Temporary network-tool cleanup

- Temporary public-tunnel npm command: `REMOVED`.
- Temporary tunnel launcher and operating guide: `REMOVED`.
- Public-tunnel domain/runtime dependency in the current worktree: `NONE`.
- Local tunnel binary, process, service and user configuration residue: `NONE`.
- Reusable `lib/request-origin.mjs`: `PRESERVED / VERIFIED`.
- Same-origin comparison uses the browser Origin and real Host authority,
  includes explicit ports, supports localhost aliases, rejects arbitrary
  origins, and does not trust forwarded headers supplied by the client.

### Real authenticated acceptance

| Case | Status |
|---|---|
| Supabase project public signup | DISABLED |
| Direct anonymous signup | DENIED |
| OPC signup API | 403 SELF_SIGNUP_DISABLED |
| Owner creates employee through Auth Admin | PASS |
| Auth path | `POST /auth/v1/admin/users` |
| Email confirmed / forced first password change | PASS |
| Temporary-password login | PASS |
| First password change / fresh session | PASS |
| New-password relogin | PASS |
| Existing-account attachment | PASS |
| Member forged provision/role/org/remove | 403 PASS |
| Admin Owner mutations | REJECTED; OWNER UNCHANGED |
| Workspace isolation | PASS |
| Member-directory privacy | PASS |
| Existing Demo accounts | 6/6 LOGIN PASS |
| Test-account cleanup | Auth/Profile/Workspace/membership all 0 |
| Service Role client exposure | NONE |

The existing six Demo accounts and Demo Workspace were reused. No reseed,
broad cleanup, or Vanya-account mutation ran. The temporary employee created
for this acceptance was the only account deleted.

### Regression and build

- `npm test`: `82/82 PASS`.
- `npm run build`: `PASS`.
- V2.2.4 multiplayer collaboration regression: `PASS`.
- Notification security regression: `PASS`.
- Migrations present: `001–010`; last migration remains
  `010_v224_notification_trigger_security.sql`.
- Migration 001–010 changed by V2.2.5: `NO`.
- Unresolved P0: `0`.
- Unresolved P1: `0`.

## Release conclusion

- V2.2.4: `ACCEPTED / FROZEN`.
- V2.2.5: `ACCEPTED / RELEASE CANDIDATE`.
- Company test deployment: `NEXT — DOMESTIC CLOUD SERVER`.
- Current Active Plan: `NONE — awaiting domestic cloud deployment / manual company acceptance`.
- V2.3: `NOT_STARTED`.
