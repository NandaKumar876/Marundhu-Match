# Request contract

POST /api/workspace with same-origin application/json, a known positive Content-Length up to 256000 bytes and the HttpOnly training cookie. Example body for an authenticated user

```json
{"area":"identity","op":"list","payload":{}}
```

| Area | Operations | Boundary |
|---|---|---|
|auth|signup, login, recover, reset, logout|email and password, recovery code for reset|
|identity|create, list, add, suspend, restore|confirmed account, branch administrator for membership|
|catalogue|import, search, history, verify, rollback|branch staff, registration for verification|
|care|draft, approve, revoke, list|branch and current immutable version|
|access|issue, disconnect, redeem, read, report, explain, answer, self_report, scan, play, view, help|version id, single-use ticket, pairing or pharmacist|
|audio|approve, listen|item, id, language, base64 MP3 for approval|
|family|grant, withdraw, shared|paired recipient or designated viewer|
|billing|department, followup, hospital, status, checkout|branch roles, test mode only|

Functions in supabase/pilot define payload fields. Events require a stable event UUID. Only retry the same event with the same UUID. Successful responses are JSON. 400 invalid input, 401 login required, 403 rejected operation or origin, 413 invalid length, 503 disabled or unavailable. Never interpret an ambiguous timeout as confirmation. Refresh state before retrying a write.

POST /api/razorpay accepts signed subscription events only. Verify with the [provider webhook guidance](https://razorpay.com/blog/payment-gateway-webhooks-india). The body digest deduplicates exact retries. Payment IDs are unique. Reconcile provider state before retrying checkout because provider creation and binding are separate transactions. Existing /api/room, /api/plan, /api/pair, /api/voice and /api/extract belong to rehearsal only.
