# Decision · training only

No patient pilot approval. PILOT_MODE defaults off. No deployment, remote migration, real medicine import, telephone call or payment is part of this release.

| Gate | Evidence still needed |
|---|---|
| Identity and isolation | Hosted Auth and RLS tests including concurrent membership changes, project separation, invitation, recovery, MFA, device binding and session expiry |
| Safety | Independent review of supported schedules, reissue and recall, multilingual scripts, audio, print, stale state, human escalation and incident response |
| Privacy | Dated Indian legal assessment, lawful basis, contracts, data flow review, withdrawal, export, erasure, retention, breach response and regulatory determination |
| Operations | Load tests, failover, backups, restores, secret rotation, security assessment, Realtime transport and alert acknowledgement |
| Inclusion | Screen readers, magnification, keyboard, low literacy, rural networks, Tamil speaking participants and physical devices |
| Commercial | Catalogue licence, provider sandboxes, checkout reconciliation, entitlements, metering, cancellation, invoicing and safety access after lapse |

See TASKS.md for partial modules. First run a disposable, synthetic-only hosted exercise using PHARMACY_ONBOARDING. Reconcile every database result against the browser, including failure and revocation paths. Keep live functionality unavailable pending documented approval.
