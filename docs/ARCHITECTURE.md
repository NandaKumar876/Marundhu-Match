# Trust boundaries

```mermaid
flowchart LR
  Demo --> Dexie
  Demo --> AnonymousSupabase
  Staff --> Next[Next route handler]
  Next --> Auth[Separate Supabase Auth]
  Next --> RPC[Permission checked database functions]
  RPC --> Private[Private pilot schema]
```

Use a dedicated synthetic project. Never install rehearsal migrations there. Keep its publishable key server-side to reduce accidental reuse. Database permissions must hold even if callers know the key. Only confirmed accounts can transact. An administrator can assign a staff position but a separate operator must verify pharmacist registration. Access is scoped to a branch on each operation. A failed identity or membership check blocks access.

```mermaid
flowchart TD
  Source --> Preview --> Import --> Verification
  Verification --> Draft --> Review
  Review -->|all items checked| Publish
  Review -->|unclear| Clarify
  Publish --> Pair --> Practice
  Practice -->|needs help| Pharmacist
```

Target workflow above. See TASKS for implementation state. No clinical data permitted. Rehearsal cache, QR tokens and cookies must never grant workspace rights.
