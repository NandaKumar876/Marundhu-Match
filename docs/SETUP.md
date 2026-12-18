# Windows training setup

Use Node 24, npm and a disposable browser profile. Use fictional records only.

```powershell
Set-Location C:\Users\nanda\Marundhu-Match
npm.cmd install
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

The existing dev script listens on all interfaces. For localhost only use `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 -p 3911` and set PILOT_ORIGIN to http://127.0.0.1:3911. Restart after configuration changes. No keys are needed for /demo, manual local approval and /phone.

## Synthetic staff project

1. Create a disposable project in [Supabase](https://supabase.com/dashboard). From Connect and API Keys copy its URL and publishable key to PILOT_SUPABASE_URL and PILOT_PUBLISHABLE_KEY on the server. Never reuse a rehearsal project or alias. Disable anonymous login. Enable email verification and set the site URL to PILOT_ORIGIN. Use the recovery email template with {{ .Token }} for code entry. Configure test SMTP.
2. Run only supabase/pilot/001 through 008 in order in SQL Editor. Set PILOT_MODE=synthetic. Register at /workspace. Follow PHARMACY_ONBOARDING. Do not enable real records.
3. For optional fictional rehearsal cloud features use another project, its public URL and publishable key in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Follow the demo section of README.

## Optional sandbox billing

From [Razorpay dashboard](https://dashboard.razorpay.com/) in Test Mode generate RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_SECRET. Create three monthly INR test plans and set RAZORPAY_PLAN_STARTER, RAZORPAY_PLAN_PROFESSIONAL and RAZORPAY_PLAN_PREMIUM to their plan IDs. Configure subscription callbacks to the approved HTTPS test origin plus /api/razorpay using a unique RAZORPAY_TEST_WEBHOOK_SECRET. Only for this feature, store the synthetic project secret API key in PILOT_SERVER_SECRET server-side. Never expose it in public variables. Do not configure live events or real payment instruments. Verify provider host, amount and plan before any sandbox exercise. Remote checkout and delivery untested.

## Local checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npx.cmd playwright install chromium
npm.cmd run e2e
npm.cmd run build
```

Stop any competing local Next dev server first. Playwright uses 127.0.0.1 port 3911 and a fresh browser context. Keep TEST_ORIGIN unset for automatic startup. Do not point it at a shared or live system.
