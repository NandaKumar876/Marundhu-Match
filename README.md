# Marundhu Match
Fictional educational rehearsal only. Never enter real patient information.

Run `npm install`, `npm run dev`. Build: `npm run typecheck` and `npm run build`.

Database: new projects run `supabase/schema.sql` once in Supabase SQL Editor. Existing original installations run only `supabase/migrations/20261215_complete_demo.sql` once. Enable anonymous sign-ins in Authentication settings. The migration includes scoped RLS, atomic single-use pairing, Realtime and private audio storage. No service-role key is required: server routes use the anonymous user's authenticated cookies and narrowly scoped PostgreSQL functions.

Copy `.env.example` to `.env.local`, fill Supabase URL/publishable key, Gemini key/model, ElevenLabs key/voice. Never commit secrets.

Review fictional sample or upload confirmed fictional PNG/JPEG; correct every field and check each review box. Approve to persist and show a ten-minute, single-use pairing QR. Generate audio, listen to each clip and approve the full set. Open the pairing link on a phone. Tap speaker/start to prepare local audio and app caching. Use the staff timeline to see results and offline-readiness reports. Reset affects only the current session and discards obsolete queued revisions.

Phone scanning and offline service workers require HTTPS (localhost works on the laptop only). Use a deployed HTTPS origin for a real phone demo. Local fallback supports tabs in the same browser. Offline revocation cannot be detected until reconnect. Offline readiness is reported only after resource/audio caching completes; actual device offline reload needs testing. New paired devices download audio after staff approval. Cloud setup and real API/device behavior have not been verified in this environment.
