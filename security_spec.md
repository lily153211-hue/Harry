# FixFlow Security Specification (Firestore Rules TDD)

## 1. Core Data Invariants
1. A user can only read/update their own `/users/{userId}` document and CANNOT assign or modify `role` or `status`.
2. A repair ticket in `/repairs/{repairId}` MUST belong to `request.auth.uid` on creation and start with `status == 'pending'`.
3. Non-admin users can only `list` `/repairs` scoped to `reporterId == request.auth.uid`.
4. Non-admin users can only cancel their own ticket while `status` is `'pending'` or `'accepted'`; terminal statuses (`completed`, `cancelled`) are locked against non-admin mutations.
5. `/repairs/{repairId}/history/{entryId}` inherits access strictly from the parent `/repairs/{repairId}` document via `get()`.
6. `/public_repair_status/{ticketCode}` contains zero PII (no phone, email, address, reporter name, or description).
7. `/technicians/{techId}` and `/activity_logs/{logId}` are readable exclusively by verified admins.
8. `/activity_logs/{logId}` is append-only (no client updates or deletes allowed).
9. Every timestamp written on `create` or `update` MUST equal `request.time`.
10. Every email-based admin check requires `request.auth.token.email_verified == true`.
11. All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` characters.
12. All writes reject unknown/shadow fields via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Create**: `{ uid: "u1", role: "admin", status: "active", ... }` to `/users/u1`
2. **Self-Role Update**: `{ role: "admin" }` update to `/users/u1` by non-admin owner
3. **Cross-User PII Read**: GET `/users/u2` by user `u1`
4. **Unscoped Repair List Scraping**: LIST `/repairs` without `where('reporterId', '==', uid)` by non-admin
5. **Identity Spoofing on Repair Create**: `{ reporterId: "victim-uid", status: "pending", ... }` by `u1`
6. **Status Skipping on Repair Create**: `{ reporterId: "u1", status: "completed", ... }` by `u1`
7. **Shadow Field Injection**: `{ ..., isVerified: true }` on `/repairs/rep-1`
8. **Terminal State Overwrite**: Non-admin updating a `completed` ticket back to `pending`
9. **Spoofed Email Admin Claim**: `auth.token = { email: "lily451223@gmail.com", email_verified: false }` accessing `/technicians`
10. **ID Poisoning**: Creating `/repairs/${'a'.repeat(300)}`
11. **Timestamp Tampering**: `{ ..., createdAt: "2020-01-01T00:00:00Z" }` instead of `request.time`
12. **Activity Log Tampering**: UPDATE or DELETE on `/activity_logs/log-1`
