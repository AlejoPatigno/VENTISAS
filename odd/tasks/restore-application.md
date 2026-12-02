# Restore application and mobile usability

## Objective
Restore reliable application operation and usable mobile layouts without risking existing data.

## Scope and constraints
Local investigation and fixes; no remote operations or production database access without explicit authorization. Preserve user data. TDD: strict, per session instructions; test runner to be established (existing npm test is a placeholder). Delivery strategy: ask-on-risk; estimated size unknown, possibly above 400 lines. Routes delegated due to multiple files and investigation.

## Tasks
- [x] T1: Protect report evidence during PDF generation and add regression proof. Route: delegated; multi-file bug fix. Commit: 8a71895. RED observed; GREEN: `node --test tests/report-pdf-evidence.test.js` (1 pass; local loopback requires elevated execution). PDF generator and database mocked.
- [x] T2: Repair service worker installation and stale-cache behavior with regression proof. Route: delegated; multi-file bug fix. Commit: 5e94f3f. RED observed; GREEN: `node --test tests/service-worker.test.js` (5 pass). Real-browser verification pending.
- [ ] T3: Restore local startup and verify primary flows and mobile layout. Route: delegated; broad diagnosis and responsive work.
- [ ] T4: Determine Render-specific failure with separately authorized remote read access and validate deployment when authorized.

## Acceptance and checks
Observed RED/GREEN regression tests where possible; startup, primary flow, desktop/mobile visual checks; report all unavailable checks. Do not infer production health from local tests.

## Progress
Diagnosis: missing local @sparticuz/chromium, service worker references absent icon-512.png, PDF endpoint may delete evidence, responsive issues suspected. None proven as cause of Render failure.
## Next step
Repair service worker; verify responsive layout and local startup.

