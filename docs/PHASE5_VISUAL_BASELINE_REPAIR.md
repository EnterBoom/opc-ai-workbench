# Visual Baseline Provenance + Personal Projects Family Repair

Date: 2026-08-27

## Verdict

**VISUAL BASELINE INTEGRITY VERDICT: `PASS`**

The stored Personal Projects-family baselines are now aligned with the final Phase 5.5C CSS, and browser/visual regression commands can no longer silently reuse a `.next` build whose source provenance is unknown or stale.

- Branch: `codex/opc-visual-system-v5`
- Repair source base: `06a7a1f35c41262750a68e52bea5f022f9c45e67`
- Root cause: `C — STORED BASELINE WAS STALE / WRONG`
- Contributing harness gap: `B — BUILD PROVENANCE WAS NOT ENFORCED`
- Baseline integrity: `PASS`
- Checkpoint A: `READY TO RETRY`
- Checkpoint B: `NOT STARTED`
- Phase 5.5E: `NOT STARTED`
- Main merge / Alibaba deployment: `NOT EXECUTED`

## Scope gate

This was a test-infrastructure and baseline-integrity repair, not a product phase.

| Surface | Result |
|---|---|
| Product JS / JSX | `NONE` |
| Product CSS | `NONE` |
| Business / data / permission semantics | `NONE` |
| Server Action / database / Migration | `NONE` |
| Test infrastructure | `YES — BUILD PROVENANCE GUARD` |
| Snapshot modification | `EXACTLY 8 AUTHORIZED PNG` |
| New / deleted snapshot | `0 / 0` |

## Confirmed root cause

The prior HOLD diagnosis remains correct:

1. Commit `8741844ead4dcbf3420dc5729e74b9426673c049` committed final Personal Projects CSS and screenshots that did not represent that final CSS.
2. The stale PNGs showed a four-sided rounded schedule advisory and a stretched Project edit button.
3. The committed final CSS and the accepted Phase 5.5C contract require a divider-led advisory and a compact `justify-self: start` edit button.
4. `npm run test:visual` previously started `next start` without proving `.next` belonged to the checked-out source.
5. Knowledge WIP was isolated and ruled out as a cause.

No product CSS or JSX was changed to make the screenshots pass.

## Repository-owned build provenance

Added `scripts/ensure-visual-build.mjs` and integrated it into both:

- `npm run test:visual`
- `npm run test:browser`

The guard computes a stable SHA-256 fingerprint over ordered repository paths and bytes. Current inputs include:

- `package.json` and `package-lock.json`;
- `next.config.*`, `postcss.config.*`, `middleware.*`, `jsconfig.json`, `tsconfig.json` when present;
- every regular file under `app/`, `components/`, `lib/`, `public/`, and `src/` when present.

It excludes build output, dependencies, screenshots, test output, temporary files and documentation. It does not use Git SHA or filesystem modification time.

The ignored marker is written only after a successful canonical build:

```text
.next/.opc-visual-build-provenance.json
```

Marker fields are version, combined fingerprint, source fingerprint, build-environment fingerprint, input count, creation time and Node version. Environment values and credentials are not written to the marker.

Final accepted marker:

- fingerprint: `3e8e8b17901e974a562b1a5d3d5f99910becbfbe60df5e5af62322fb7aaa0633`
- input count: `116`
- Node: `v22.23.2`

Decision behavior:

| State | Behavior |
|---|---|
| `.next` or marker missing | canonical `npm run build` |
| marker corrupt | canonical `npm run build` |
| source/build-env fingerprint mismatch | canonical `npm run build` |
| all fingerprints match | reuse current `.next` |
| build fails | fail command; do not write marker |

## Build-time and test-runtime environment audit

The current render path references these public build variables:

- `NEXT_PUBLIC_ICP_NUMBER`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The guard explicitly overrides developer-local `NEXT_PUBLIC_*` values for the canonical build. It also scrubs inherited API-key/secret variables and supplies only non-sensitive fixture placeholders needed to reproduce the repository's existing configured Integrations baseline. The protected Playwright child command receives the same canonical test environment; individual Playwright servers continue to set their existing mock Supabase/JSON backend values.

This resolved a second portability dependency discovered during the first guard calibration: without a local `.env.local`, Integrations 390/1440 rendered the unconfigured state. No Integrations snapshot was accepted or changed. After canonical fixture environment ownership was added, both returned to diff 0.

## Guard regression tests

Added four repository-owned temporary-directory tests:

1. missing marker requires a build;
2. matching marker reuses the build;
3. source byte change invalidates the marker and rebuilds;
4. corrupt marker is rejected and rebuilt.

The stale-source proof changes only an isolated temporary fixture and never edits product source.

## Pre-update failure manifest

After a fresh canonical build with a matching marker, the complete no-update suite produced exactly:

- `64 passed / 30 skipped / 8 failed`;
- all 8 failures in the Personal Projects family below;
- the other 60 PNG: diff 0;
- all 6 computed contracts: PASS.

No snapshot update occurred before this exact manifest was established.

| Snapshot | Old SHA-256 | New SHA-256 | Playwright diff | Bounding box | Accepted reason |
|---|---|---|---:|---|---|
| `personal-projects-mobile-390.png` | `b889aa93376eb059e09987bc8458e026458e788d28a586dd70a29887902f4b97` | `426346f827b6615ceb4c742b4124c2499de2312f3f0755b8444cb2d12c8774a8` | 1,805 | `(16,638)–(373,1353)` | divider-led advisory + compact edit button |
| `personal-projects-tablet-1024.png` | `808735e80b18abd364c9950a67edce2e1b9dfc167dd07f055b3232920e8e2a9c` | `4affb970f855f4f57f1bbf61168095af0ca1be075cd8855d41630010e0b9edb3` | 1,805 | `(240,527)–(1003,1121)` | divider-led advisory + compact edit button |
| `personal-projects-desktop-1440.png` | `06c760cb3615fc24719c1db35da6446b58cd7c197c125345f9e1f787134f4bb6` | `6a48b7dac32de450f559574b2a38c3ef718dfdb45048f44e27593899a7c8a7c8` | 1,805 | `(248,541)–(1415,1134)` | divider-led advisory + compact edit button |
| `personal-expanded-task-mobile-390.png` | `3e04666072411159aef9753c1092ff2c7460ab154f5189454870b0f652387162` | `866f2141563d9d5705ac4d813dc6656b5a1d818b163f3a0d275397414023890b` | 1,805 | `(16,638)–(373,1353)` | same frozen Project regions under expanded Task state |
| `personal-expanded-task-desktop-1440.png` | `edc8a3a8aff3ae8be549734eff6e55789a366b80ddb025ba4d861652dc3f9c99` | `f1f53e5e3f9ddce5bd8832910abcc6fcb3f8d2350ab0debffafae8210c71362c` | 1,805 | `(248,541)–(1415,1134)` | same frozen Project regions under expanded Task state |
| `personal-project-done-mobile-390.png` | `1837a6a5f66d11c60b53eb8b6182a66862783eefde377f97183bd9defeb2ce6c` | `ec5b2a924eec4d5c28be4420a6bc58dbabda46c7b4d47a703927529315abe2e0` | 1,141 | `(16,638)–(373,744)` | divider-led advisory only |
| `personal-task-edit-dialog-desktop-1440.png` | `16971fb2b68c7fd862200023c1431ae289373ffd92fd70f5f766d1adb5dba5e2` | `454aa893fc0e79308710436b0d94d6825beaf3abb9dacd535d4386bed5dec78b` | 111 | `(282,287)–(344,308)` | compact underlying edit button naturally visible through overlay |
| `personal-project-closing-desktop-1440.png` | `d8475022a66a1ae804faad757202888289a727af149822bac320f34e39e1f4ae` | `93b11441adcfc7f96b6c1d0199ef4279dd1600aefb0f6316f30e896982d7591e` | 1,141 | `(248,541)–(1415,610)` | divider-led advisory only |

The final dialog PNG differs from the pre-update accepted capture only by sub-threshold overlay rasterization (176 pixels with maximum channel delta 1); all accepted no-update runs report comparator diff 0.

## Human visual review

Old / new / diff evidence was inspected for all 8 files before update.

Accepted visible changes were limited to:

- the old rounded four-sided schedule-suggestion object becoming the committed divider-led presentation;
- the old full-row “编辑项目” button becoming the committed compact button;
- the same compact button's natural appearance beneath the Edit/AI Dialog overlay.

No business text, lifecycle state, Project/Task content, navigation, responsive structure or unrelated surface changed.

## Snapshot integrity

| Measure | Result |
|---|---|
| PNG count before / after | `68 / 68` |
| Updated | `8` |
| Added / deleted | `0 / 0` |
| Other existing PNG | `60 diff 0` |
| Computed contracts | `6/6 PASS` |
| Bulk update | `NONE` |

## Verification

| Gate | Result |
|---|---|
| `npm test` | `147/147 PASS` |
| `npm run build` | `PASS` |
| `npm run test:browser` | `36/36 PASS` |
| Browser viewports | `390 / 1024 / 1440 PASS` |
| 390 Team Task Drawer pointer flow | `PASS` |
| Visual update run | `72 passed / 30 skipped` |
| Final visual consecutive run 1 | `72 passed / 30 skipped` |
| Final visual consecutive run 2 | `72 passed / 30 skipped` |
| Final visual consecutive run 3 | `72 passed / 30 skipped` |
| Final accepted pageerror / console / ReferenceError | `0 / 0 / 0` |
| Horizontal overflow | `0` |

One intermediate attempted sequence correctly failed on a previously documented intermittent React hydration `#418` while the 390 computed contract hard-navigated from Today to Projects. It was not retried by Playwright, suppressed, ignored or counted as a pass. Trace evidence was retained, the consecutive counter was reset, and a new fail-fast three-run sequence passed in full. No product/test/snapshot/fixture change was made in response to the flake; it remains a watch item, not a baseline-integrity blocker.

The normal browser run normalized the Personal Projects JSON fixture and stamped the current date as a side effect. It was restored with `apply_patch` to repository SHA-256 `77ea6c145e6c596f8c6fe3c2c51f268985f1c181a457a4cd89e3fcaa4b053148` before the final visual sequence.

## WIP and release boundary

The repair was developed in an independent clean worktree. Knowledge work was not used as an input to any build, render or screenshot decision. Its tracked binary diff fingerprint before integration was `a45b1e46ded6b430ec67bc856714c6a6bd1fd482d4155ba68bc6667be742bf0f`, with a recoverable safety stash retained.

- Product source modification: `NONE`
- CSS modification: `NONE`
- Business behavior modification: `NONE`
- Knowledge leak: `RULED OUT`
- Migration: `NONE`
- Checkpoint A: `READY TO RETRY`
- Checkpoint B: `NOT STARTED`
- Phase 5.5E: `NOT STARTED`
- Main merge: `NOT EXECUTED`
- Alibaba deployment: `NOT EXECUTED`

