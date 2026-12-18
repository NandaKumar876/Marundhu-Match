# Facilitated exercise

Use separate browser profiles for staff, recipient and family. Use a training-only Supabase project with migrations 001–009. Staff and recipients register and confirm disposable emails at /workspace. Never use a real registration document or patient identifier.

1. An administrator creates an organisation, selects its Main branch and adds the confirmed pharmacist email under Manage confirmed staff.
2. A database operator checks the intended synthetic user ID in Authentication. For this training project only, replace the placeholder with its UUID and run the following statement once. Administrator assignment alone never grants approval.

```sql
insert into pilot.pharmacists(account, checked_until, registration_reference)
values ('<confirmed synthetic user UUID>', now()+interval '1 day', 'TRAINING-ONLY-001');
```

3. Pharmacist signs in and selects the branch. Download training.csv, select it under import, inspect all rows, use source Fictional and version 1, import and verify products. Enter TEST-0001 with an unambiguous fictional schedule. Confirm each field against the facilitator's source sheet before approval.
4. Prepare printed labels. Use the browser print preview and test the chosen paper width. For each packet select a fictional MP3 under 150 KB, listen through and approve only after checking pronunciation, language and every field. Issue a pairing code privately.
5. Sign in as the recipient in a separate browser, then scan in that same browser and tap Pair. Review the guide, scan a packet, practise, request help and observe the expanded counter report. Try an incorrect choice. Share to a confirmed family email and open /family in the family profile. Withdraw and verify access disappears.
6. Disconnect the account and revoke the plan. Clear browser storage and dispose of training data under operator control. Report any discrepancy and stop the exercise.
