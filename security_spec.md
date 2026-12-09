# Security Specification — ImmoFlow CRM (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Authentication Gate**: No collection (other than `/test/connection` health probe) may be read, listed, created, updated, or deleted without a valid Firebase Authentication token (`request.auth != null && request.auth.token.email_verified == true`) belonging to an active user (`active == true`) or the verified bootstrap Master Admin (`joelsantanaimoveis@gmail.com`).
2. **Email Spoofing Prevention**: Every email check referencing `joelsantanaimoveis@gmail.com` strictly enforces `request.auth.token.email_verified == true`.
3. **No Plaintext Credentials**: User documents in `/users/{userId}` must never contain password fields (`customPassword` is forbidden by strict `hasOnly()`).
4. **Role & Privilege Integrity**: Users cannot self-assign `role: "admin"`, modify `role`, `active`, `uid`, `email`, or `createdAt` on `/users/{userId}`, or read/list other users' PII.
5. **Broker Data Isolation**: Verified active brokers may only read, list, create, or update `/leads/{leadId}` and `/tasks/{taskId}` where `brokerName` / `assignedTo` matches their own `brokerName`, and may never reassign leads to another broker, overwrite distribution metadata, or alter a lead after `status == "venda_realizada"`.
6. **Admin-Only Catalog & Distribution**: Writes to `/brokers`, `/developments`, `/origins`, `/teams`, all reads/writes to `/partner_agencies` (to isolate partner contact PII), and all reads/writes to `/distribution_rules`, `/distribution_settings`, and `/distribution_logs` are strictly restricted to verified active administrators.
7. **Schema & Resource Bounds**: Every document path variable validates against `isValidId()`, every write validates required + allowed keys (`hasAll` + `hasOnly`), every string enforces `.size()` limits, and every array enforces `.size() <= MAX`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Lead Scraping**: `GET /leads` or `LIST /leads` with `auth: null` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: `GET /leads` with `{ email: "joelsantanaimoveis@gmail.com", email_verified: false }` -> `PERMISSION_DENIED`.
3. **Privilege Escalation via Self-Signup**: `CREATE /users/{uid}` by non-admin with `{ uid, email, displayName: "Attacker", role: "admin", active: true, createdAt: "..." }` -> `PERMISSION_DENIED`.
4. **Privilege Escalation via Profile Update**: `UPDATE /users/{uid}` by broker trying to flip `{ role: "admin" }` or `{ active: true }` -> `PERMISSION_DENIED`.
5. **PII Leak Across Users**: `GET /users/{otherUid}` or `LIST /users` by a regular broker -> `PERMISSION_DENIED`.
6. **Shadow Field / Plaintext Secret Injection**: `CREATE /users/{uid}` with `{ ..., customPassword: "leak" }` or `UPDATE /leads/{id}` with `{ ghostField: true }` -> `PERMISSION_DENIED`.
7. **Unscoped Lead List Query by Broker**: `LIST /leads` by Broker A querying `where('brokerName', '==', 'Broker B')` or unconstrained `collection('leads')` -> `PERMISSION_DENIED`.
8. **Cross-Broker Lead Hijack**: `CREATE /leads/{id}` or `UPDATE /leads/{id}` by Broker A setting `brokerName: "Broker B"` -> `PERMISSION_DENIED`.
9. **Terminal State Bypass on Closed Sale**: `UPDATE /leads/{id}` by Broker A on a lead with `existing().status == "venda_realizada"` -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: `CREATE /leads/{'A'.repeat(300)}` or `/leads/invalid$id` -> `PERMISSION_DENIED`.
11. **Distribution Config Tampering by Broker**: `READ /distribution_rules` or `UPDATE /distribution_settings/global_settings` by a non-admin broker -> `PERMISSION_DENIED`.
12. **Value Poisoning on Allowed Key**: `UPDATE /leads/{id}` by Broker A with `{ notes: "x".repeat(5000) }` exceeding max string size (`<= 2000`) -> `PERMISSION_DENIED`.
