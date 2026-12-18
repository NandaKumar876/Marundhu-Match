# Baseline at 8adb7e2

Clean main matched origin. Node 24.11.1 on Windows. Five node:test cases passed, covering fictional approval, expiry, duplicates and Tamil duration keys. Strict tsc and Next production build passed (parent lockfile warning). No lint, test script or browser suite. Installed Next 16.5.1, React 19.3.1, TypeScript 7, Tailwind 4, Zod 4, Supabase SSR, Dexie, ZXing, QRCode and Google GenAI. ElevenLabs uses fetch despite SDK dependency. No Docker or psql on PATH.

## Data flow and gaps

- App Router pages delegate to one large Demo component. Local Dexie, anonymous Supabase and development LAN rooms have different trust models. Proxy refreshes cookies only. Anonymous ownership is insufficient for staff authentication.
- schema.sql includes the upgrade in 20261215_complete_demo.sql. Do not apply both on a fresh demo. RLS scopes snapshots by owner and paired session. Owners have broad write access. Event correctness and timestamps are supplied by clients. Rehearsal reset deletes history. No tenant, credential verification, clinical audit or subscription boundary.
- Sample A/B and Gemini schema restrict names to Demo Alpha/Beta and whole tablets. A known image hash permits fixture fallback. A caller assertion cannot establish de-identification before upload. Extraction and fixed Tamil voice routes lack provider abuse controls. Keep provider keys out of public rehearsal deployments.
- Pairing uses random tickets, hashed redemption and ten-minute expiry. Packet codes encode pack IDs. No independent rotation. Shape uniqueness missing. Browser audio keys are shared across plans and device speech can bypass clip review. Offline shell caching cannot observe revocation while disconnected.
- Responsive CSS, focus outlines, Tamil labels and large pictorial controls exist. English document language, reliance on available voices, dynamic feedback, zoom, keyboard and assistive technology require testing. No verified AA result.
- Preserve demo as fictional only. Start a separate database and server cookie namespace. Require verified staff and branch permissions, immutable reviewed instructions and server-scored events. Catalogue, hospital, IVR, caregiver, payments and regulatory readiness are absent at baseline.
