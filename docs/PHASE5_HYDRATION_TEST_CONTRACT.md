# Phase 5.5D — Personal Knowledge Browser Contract Decomposition

Date: `2026-08-27`

Branch: `codex/opc-visual-system-v5`

Base HEAD: `a90efb8ee5afd4db0304c39fed671dc0cbc8cff2`

Status: `SUPPORTED PRODUCT HYDRATION CONTRACT PASS / CHECKPOINT A READY TO RESUME`

## Decision

The release browser contract now tests supported product interaction instead of using one Playwright page to replace eleven SSR documents in rapid succession.

This is a test-contract correction. It is not a product hydration fix and does not prove that React or Next.js has no latent hydration defect.

The former mega test combined two different concerns:

1. Personal Knowledge product correctness across eleven routes and states.
2. Framework stress caused by eleven rapid `page.goto` hard-document replacements on one page.

Only the first concern belongs in `npm run test:browser`. The rapid hard-navigation sequence has been removed from the release contract because it is not a supported user workflow.

## Historical evidence retained

- Rapid repeated hard-document replacement previously produced intermittent minified React error `#418`.
- Cold direct Intakes, real Overview → Intakes navigation, Today → Knowledge navigation, SSR/client values, FormDialog IDs, parsed HTML and Base/WIP behavior had already matched.
- The Next 15.5.21 `__NEXT_HYDRATED` experiment proved that the internal marker exists and resets per document, but the focused eleven-navigation sequence still emitted `#418` on run 7 after six passing runs.
- Therefore the marker was insufficient as a repair. `__NEXT_TEST_MODE`, `__NEXT_HYDRATED` helper code and the experimental build fingerprint were not retained.

Classification:

> Rapid repeated hard-document replacement remains known framework reliability debt. It is not classified as fixed or suppressed.

A future Next.js or React upgrade should re-run an explicit framework stress diagnostic before changing this classification.

## Supported-product browser contract

### Direct route matrix

Each state receives a fresh Playwright test/page lifecycle and exactly one initial `page.goto`:

1. Overview
2. Organize
3. Batch running
4. Batch ready
5. Batch failed
6. Distill
7. Questions
8. Documents / review
9. Documents / draft
10. Documents / gaps
11. Intakes

Every route asserts visible product content, business controls, no pageerror, no console error, no ReferenceError and no horizontal overflow at `390×844`, `1024×768` and `1440×900`.

Client interactivity is protected without submitting or mutating business data:

- Questions opens and closes the Answer FormDialog.
- Each Document state opens and closes its Review FormDialog.
- Intakes opens and closes the two-item batch FormDialog.
- Distill accepts local form input without submission.
- Ready proposal exposes and focuses the human Apply control without submission.
- Overview, empty Organize, Running and Failed are recorded as server-owned presentation surfaces; a real focusable product Link is verified without navigation or mutation.

Human-authority assertions remain explicit: a proposal waits for a human decision, failed generation does not modify formal knowledge, answers enter pending confirmation, document review separates confirmation from revision, and Intakes preserves draft/low-evidence status rather than creating confirmed fact.

### Real user navigation

The release suite now protects these real product paths:

- Overview → Questions → Documents → Intakes using existing Next `<Link>` controls.
- Personal Today → Intakes using the real `知识待确认` metric Link.
- Documents / gaps → Intakes using the real review navigation Link.
- Direct Intakes → browser reload → interactive batch dialog.

The direct-route matrix and Today case use browser-owned deterministic fixtures under `tests/browser/fixtures/`. The Today fixture contains two pending intakes and uses the existing Personal knowledge root, so the real metric naturally points to Intakes without changing product routing, production data, or visual fixtures. The full route fixture is a byte-identical test-owned copy of the preserved uncommitted Knowledge fixture.

## Coverage comparison

The new release contract keeps or strengthens all product coverage from the former mega test:

- all 11 Knowledge states remain covered at all three viewports;
- Intakes now has direct-load, real-navigation, reload and pointer-dialog protection;
- Documents now has direct-route and pointer-dialog protection for review, draft and gaps;
- AI/human authority remains asserted;
- runtime errors still fail globally;
- retries, sleep and error suppression remain zero.

The only removed release behavior is eleven rapid programmatic hard-document replacements on one page.

## Verification

- Direct route matrix: `33/33 PASS`.
- Supported navigation/reload matrix: `12/12 PASS` after correcting fixture selection; the initial fixture-selection attempt produced three URL assertion failures because the full Knowledge fixture correctly prioritized Questions, not runtime or hydration errors.
- Today → Intakes, independent tablet processes: `10/10 PASS`.
- Direct Intakes + batch dialog, independent tablet processes: `10/10 PASS`.
- Full browser run #1: `81/81 PASS`.
- Full browser run #2: `81/81 PASS`.
- Full browser run #3: `81/81 PASS`.
- `npm test`: `148/148 PASS`.
- ordinary `npm run build`: `PASS`.
- final post-build `npm run test:browser`: `81/81 PASS` with the browser-owned fixtures.
- Runtime `#418` in supported contract: `0`.
- pageerror / console error / ReferenceError / horizontal overflow: `0`.
- retries / sleep / suppression: `0 / 0 / 0`.
- Visual suite: `NOT RUN` by this contract.
- Snapshot modification: `NONE`.

## Scope integrity

- Product JSX/JS: `NONE`.
- PersonalKnowledgeView implementation: `UNCHANGED`.
- FormDialog / PendingSubmitButton: `NONE`.
- CSS: `NONE`.
- Actions / business logic / data semantics / permissions / migrations: `NONE`.
- Knowledge product WIP source hashes: `PRESERVED`.

## Final classification

- Supported product hydration: `PASS`.
- Rapid hard-navigation framework stress: `KNOWN NON-PRODUCT RELIABILITY DEBT`.
- Phase 5.5D Checkpoint A: `READY TO RESUME`, not yet passed.
- Checkpoint B: `NOT STARTED`.
- Phase 5.5E: `NOT STARTED`.
