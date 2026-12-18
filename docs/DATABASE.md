# Data boundaries

Never run a combined migration glob across both projects. Leave the existing demo schema in place. The new SQL files in supabase/pilot are ordered, transactional, once-only migrations for a separate blank Supabase project. Test there before promotion. Take a backup before changes and discard the disposable project for rollback. No remote operations were run.

```mermaid
erDiagram
 organisations ||--o{ branches : contains
 branches ||--o{ memberships : scopes
 profiles ||--o{ memberships : holds
 branches ||--o{ patients : scopes
 patients ||--|| prescriptions : owns
 prescriptions ||--|{ prescription_versions : tracks
 prescription_versions ||--|{ prescription_items : lists
 medicines ||--o{ prescription_items : identifies
 prescription_items ||--|| medication_schedules : specifies
 prescription_versions ||--o| medication_plans : approves
 medication_plans ||--o{ pairing_sessions : pairs
 pairing_sessions ||--o{ caregiver_permissions : delegates
 pairing_sessions ||--o{ verification_attempts : records
```

001 manages confirmed accounts, memberships and audit. 002 imports products. 003 serialises review and revision. 004 consumes tickets under a plan lock. 005 handles family consent. 006 tracks follow-up and training subscriptions. 007 grants provider writes only to service_role. Private tables have RLS with no client policies. Only narrowly granted public functions run as owner. The owner bypasses RLS, so branch checks inside functions and constrained joins are essential. Keep pilot out of exposed schemas.

npm.cmd run test boots PGlite with a minimal auth shim. It does not exercise PostgREST, JWT verification, email delivery, hosted default grants, concurrency under load or storage. Contacts, retention jobs, deployed voice, telephony and notification persistence still need design and tests.

008 stores one bounded, reviewed MP3 per immutable version item and language in private PostgreSQL. 009 publishes only branch and rotating revision UUIDs on public.pilot_changes when the Supabase Realtime publication exists. Its SELECT policy checks active membership and current pharmacist verification. Staff subscribe through an authenticated server stream and re-query authorised functions. No patient records are published. Counter reports also poll every five seconds while expanded. Verify publication, hosted grants, JWT expiry, proxy buffering and connection quotas in staging.
