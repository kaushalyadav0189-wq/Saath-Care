# SaathCare Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner & Role Integrity**: A user document in `/users/{userId}` can only be created with `role == 'user'` and `accountStatus == 'active'` (unless created by a verified Admin), and `uid == request.auth.uid`. Users can never self-assign `role: 'admin'`.
2. **PII Isolation**: Email addresses, phone numbers, WhatsApp numbers, and notification settings live in `/users/{userId}/private/info` and are strictly readable/writable only by `userId == request.auth.uid` or an Admin.
3. **Parent Ownership & Verification**: A `ParentProfile` in `/parents/{parentId}` must have `ownerId == request.auth.uid` and can only be created/updated by an email-verified user (or Admin).
4. **Relational Consistency**: A `CareRequest` or `VisitReport` must reference an existing `ParentProfile` owned by the same `ownerId` (verified via `exists()` and `get()`).
5. **Terminal State Locking**: Once a `CareRequest` reaches `status: 'completed'` or `'cancelled'`, non-admin users cannot modify it. Once a `VisitReport` is rated (`status: 'reviewed'`), non-admin users cannot alter `summaryNotes`, `vitalsSummary`, or `partnerName`.
6. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must equal `request.time`. `ownerId` and `createdAt` are immutable on update.
7. **Secure List Queries**: Every `allow list` rule enforces `resource.data.ownerId == request.auth.uid || isAdmin()` (or `userId == request.auth.uid` for user subcollections).

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Privilege Escalation on Create**: Creating `/users/{uid}` with `{ role: 'admin', accountStatus: 'active' }`.
2. **Privilege Escalation on Update**: Updating `/users/{uid}` with `{ role: 'admin' }`.
3. **Shadow Ghost Field**: Creating `/parents/{id}` with an undeclared field `{ vipBypass: true }`.
4. **ID Poisoning**: Creating `/parents/<200-char-invalid-id$!>` violating `isValidId()`.
5. **Cross-Tenant Parent Spoof**: Creating `/parents/{id}` with `ownerId: 'other_user_uid'`.
6. **Orphaned Care Request**: Creating `/careRequests/{id}` pointing to a non-existent `parentId: 'fake_parent_999'`.
7. **Other User's Parent Request**: Creating `/careRequests/{id}` where `parentId` belongs to another user.
8. **PII Blanket Read**: Calling `get(/users/victimUid/private/info)` or `list(/users)` as a non-admin user.
9. **Timestamp Forgery**: Creating `/parents/{id}` with a backdated `createdAt: Timestamp(2020-01-01)`.
10. **Terminal State Tampering**: Updating a `completed` `CareRequest` as a non-admin user back to `requested`.
11. **Unbounded Array Exhaustion**: Creating `/parents/{id}` with `primaryConditions` containing 25 items or non-string objects.
12. **Email Spoofing Admin**: Calling `list(/activityLogs)` when token email matches admin email but `email_verified: false`.
