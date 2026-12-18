# Marundhu Match

**Every Medicine Understood.** A fictional medication communication exercise by Nanda Kumar R. No patient use, clinical decisions or live payments.

| Entry | Purpose |
|---|---|
| / | Public product overview and proposed pricing |
| /demo, /pharmacist, /patient | Original fictional rehearsal |
| /phone | Browser keypad exercise after fictional approval |
| /workspace | Confirmed staff login and synthetic branch workflow |
| /guide, /family | Paired training account and delegated schedule |

See [Windows setup](docs/SETUP.md), [counter exercise](docs/PHARMACY_ONBOARDING.md), [architecture](docs/ARCHITECTURE.md), [test report](docs/TEST_REPORT.md), [readiness](docs/PRODUCTION_READINESS.md) and [open work](TASKS.md). Keep the demo and workspace in separate Supabase projects. Never use real patient data.

## Original demonstration

Fictional educational rehearsal only. Never enter real patient information.

Run `npm install`, `npm run dev`. Build: `npm run typecheck` and `npm run build`.

Database: new projects run `supabase/schema.sql` once in Supabase SQL Editor. Existing original installations run only `supabase/migrations/20261215_complete_demo.sql` once. Enable anonymous sign-ins in Authentication settings. The migration includes scoped RLS, atomic single-use pairing, Realtime and private audio storage. No service-role key is required: server routes use the anonymous user's authenticated cookies and narrowly scoped PostgreSQL functions.

Copy `.env.example` to `.env.local`, fill Supabase URL/publishable key, Gemini key/model, ElevenLabs key/voice. Never commit secrets.

Review fictional sample or upload an operator-allowlisted fictional PNG/JPEG; correct every field and check each review box. Approve to persist and show a ten-minute, single-use pairing QR. Generate audio, listen to each clip and approve the full set. Open the pairing link on a phone. Tap speaker/start to prepare local audio and app caching. Use the staff timeline to see results and offline-readiness reports. Reset affects only the current session and discards obsolete queued revisions.

For a laptop demo without Supabase, run `npm.cmd run dev`, open /pharmacist, select sample A, verify both rows and choose **Approve for laptop demo**. Optionally generate, preview and approve the Tamil prompts. Click **Pair phone on Wi-Fi** and scan the QR with the phone camera on the same trusted private network. Allow the laptop through the private network firewall if needed. The room lives in the development server's memory until restart or plan expiry. HTTP participants can use illustrated choices and approved clips. Use **Show virtual packets** and toggle monitoring to see the session. Reset keeps the phone paired. This mode is disabled in production.

In-app phone scanning and offline service workers require HTTPS (localhost works on the laptop only). Use a deployed HTTPS origin for a real phone demo. Local fallback supports tabs in the same browser. Offline revocation cannot be detected until reconnect. Offline readiness is reported only after resource/audio caching completes; actual device offline reload needs testing. New paired devices download audio after staff approval. Cloud setup and real API/device behavior have not been verified in this environment.
