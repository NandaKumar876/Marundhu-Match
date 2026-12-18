# Deployment gate

No deployment is authorised. Inspect repository integrations, preview URLs and production branch settings before connecting Vercel. Use a private, access-controlled test environment with Node 24, npm ci, npm run build and a fresh synthetic Supabase project. Disable public previews, analytics, body logging, arbitrary redirects and unauthorised registration. Configure secrets only in their intended environment. Use a stable HTTPS origin, email redirect allowlist and test SMTP. See SETUP and apply 008_audio after 007. Never run the existing demo upgrade on this project.

Keep billing provider settings empty except during supervised test checkout. Test webhook rejection, out-of-order delivery, idempotency, provider timeout and reconciliation without live credentials. Leave real phone, messaging and AI workflows disabled. No worker is deployed.

Rollback by disabling the training origin and PILOT_MODE, revoking project access and keys where indicated, then returning to the last tested app revision. Preserve audit evidence. Restore backups only into an isolated validation project under authorisation. Never reset a populated database as part of application rollback.
