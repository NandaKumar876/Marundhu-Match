# Local verification

Windows, Node 24.11.1, Next 16.5.1. The baseline had five Node tests. The final local checks used synthetic identities, test fixtures and a loopback Next server.

| Command | Result |
|---|---|
| npm.cmd install --offline --no-audit --no-fund | Cached dependency installation succeeded. No registry advisory audit performed. |
| npm.cmd run lint | Oxlint passed |
| npm.cmd run typecheck | Strict TypeScript passed |
| npm.cmd run test | Six Node tests including a multi-step PostgreSQL test, three Vitest tests passed |
| npm.cmd run e2e | Five Chromium tests passed |
| npm.cmd run build | Production compilation and 19 static pages passed. Next ignored an unrelated parent lockfile. |

Database coverage includes unauthorised access, suspension, metadata RLS, registration, transactional duplicates, withdrawal, approval, revision, single-use tickets, expiry, revocation, delegated permissions, MP3 permissions, attempts, departments, billing and retry handling. PGlite supplies an auth shim. Synthetic MP3 bytes test access rules only. Vitest checks CSV, raw signature changes, salted PIN checks and signed DTMF parsing.

Playwright checks horizontal overflow on five routes at widths 390, 768 and 1440. Homepage screenshots were inspected at each width. The rehearsal test approves a sample and uses the keypad. The counter test intercepts the workspace transport and calls embedded PostgreSQL as fixture accounts. It imports CSV, verifies a product and prescription, issues a ticket, passes it directly to the guide, answers all four question categories, observes report completion through polling and tests offline hiding and reconnection.

No hosted Supabase, provider, payment, hardware camera, physical printing, real call, real recording, concurrent stress, independent accessibility or clinical test was completed. These tests do not establish deployment readiness.
