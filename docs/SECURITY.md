# Security review for synthetic exercises

Keep PILOT_MODE off outside an isolated test environment. The single enabling value is synthetic. No live mode exists. This switch gates Next handlers only. Supabase RPCs still need database permissions, account restrictions, network controls and a dedicated project. Do not expose a training project to untrusted registration. Use separate origins and secrets from anonymous rehearsal. Never reuse a custom domain to bypass project URL checks.

Confirmed email, server getUser, branch membership and registration validity guard writes. HttpOnly Strict cookies use a training prefix and /api/workspace path. Require HTTPS beyond loopback. Origin and JSON checks protect browser mutations. Resource headers restrict embedding and referrers. Do not log bodies, headers, fragments, personal data, call digits or raw provider responses. Rotate project and provider secrets after exposure. Restrict provider spend and disable keys when idle.

## Residual risks

- Add distributed rate limits for auth, uploads, redemption and provider use. Per-process voice throttling resets. Validate body length at ingress, strip untrusted forwarding headers and deploy a tested nonce CSP.
- Require staff MFA, invitation verification, device binding, session invalidation and hosted role tests. Revocation is checked on requests. In-memory screens can remain until refresh. Staff screens need automatic invalidation.
- Legacy anonymous owner writes, browser speech fallback, offline persistence and client-reported outcomes remain rehearsal only. Do not collect personal information. Pair tokens are bearer secrets until consumed. Protect QR displays from cameras and screenshots.
- Private database MP3 storage has size and header checks only. Add decoding, scanning, encrypted object lifecycle, playback audit and clinical language approval. Implement encrypted contacts, access logs for reads, retention, backup recovery and deletion before real use.
- Require external review of SQL grants, API bypass paths, dependency findings and payment reconciliation. No certification or penetration test is implied.
