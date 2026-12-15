# Marundhu Match
Educational fictional-medicine simulation. Never enter real patient data.

Run `npm install`, then `npm run dev`. Production: `npm run build && npm start`.
Copy `.env.example` to `.env.local` for optional Gemini and ElevenLabs keys.

Local demonstration: Start Live Demo ? open patient view in another tab ? select a packet ? press play ? answer packet, quantity and time questions. Use the virtual pharmacy monitoring toggle to see actual events. Reset rehearsal clears only the active local history.

Limitations: Supabase cross-device pairing and synchronization are not implemented. Gemini extraction endpoint is implemented but upload UI is not connected. ElevenLabs welcome preview supports manual approval. Offline caching is basic and requires prior online visits; not verified on devices. Camera requires HTTPS or localhost. Browser Tamil speech requires an installed Tamil voice. This is a rehearsal, never a consumption tracker.
