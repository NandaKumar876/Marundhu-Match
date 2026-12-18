# Keypad exercise

Open /pharmacist, load sample A, verify both rows and approve for laptop demo. Open /phone in the same profile. Press 1 for Tamil or 2 for English, 2468 then 1357. Press 1 for fictional guidance, 2 for packet identification, 3 to repeat, 4 for simulated help, 5 to change language or 0 for menu. Three failed inputs end the simulated call. Voice output depends on installed voices and approved rehearsal clips.

These visible constants are simulation controls. Requests are held in React state for one call. No number is provisioned, no outbound calls occur and no callback is dispatched. Do not connect this page to a telephone line.

Review [Exotel Gather](https://developer.exotel.com/docs/exoml/verbs/gather) and [ExoML control flow](https://developer.exotel.com/docs/exoml/overview) with the provider before deployment. Confirm which callback protocol is provisioned. Keep real IVR disabled until inbound authentication, replay protection, hashed PIN, account lockout, call-state storage, consent, approved audio delivery, withdrawal, usage metering and operator escalation pass staging tests.

src/lib/exotel.ts implements Gather XML serialization, input parsing and salted scrypt PIN helpers. The local contract takes an HTTPS action and an approved prompt URL. A trusted gateway must authenticate the provider, deduplicate callbacks and sign the millisecond timestamp, a period and exact form bytes with HMAC-SHA256. The adapter checks the hex signature within a 60-second window. This is an internal gateway contract, not an Exotel signature. It is unit tested only. There is no deployed webhook endpoint or gateway.
