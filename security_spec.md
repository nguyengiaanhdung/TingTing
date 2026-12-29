# Security Specification — Ting Ting (EmMay JSC)

## 1. Data Invariants
1. **PII Isolation**: User email addresses reside exclusively inside `/users/{userId}` and can only be read or written by `request.auth.uid == userId`. Family member records under `/families/{familyId}/members/{memberId}` contain only non-PII fields (`displayName`, `role`, `avatarColor`, `inviteCodeUsed`, `joinedAt`, `updatedAt`).
2. **Master Gate Membership**: Access to `/families/{familyId}`, `/transactions`, and `/budgets` requires an active membership document at `/families/{familyId}/members/{request.auth.uid}`.
3. **Invite-Code Verified Join**: Joining a family requires matching the parent family's `inviteCode` field and strictly assigning `role == 'member'`. Users cannot self-assign `role == 'owner'`.
4. **Strict Immutability & Timestamps**: `ownerId`, `memberId`, `familyId`, `createdAt`, `joinedAt`, and `uid` cannot be mutated after creation. All `createdAt`/`updatedAt`/`joinedAt` fields must equal `request.time`.
5. **No Blanket List / No Invite Enumeration**: `/users` and `/inviteCodes` disallow `list` queries completely. `/families/{familyId}/transactions`, `/members`, and `/budgets` allow `list` only when `isMember(familyId)`.
6. **Verified Identity**: All writes and sensitive reads require `request.auth.token.email_verified == true`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. Reading another user's `/users/{otherUid}` document (PII leak attempt).
2. Listing `/users` or `/inviteCodes` (enumeration attack).
3. Creating a `/families/{familyId}` doc with `ownerId != request.auth.uid` (identity spoofing).
4. Joining a family with `role: "owner"` (privilege escalation).
5. Joining a family with a wrong `inviteCodeUsed` string (unauthorized join).
6. Creating a transaction with a shadow field `isAdmin: true` (shadow field attack).
7. Creating a transaction with `amount: -50000` or `amount: 0` (integrity corruption).
8. Creating a transaction with `date: "not-a-date"` (regex violation).
9. Injecting a 2KB string into `txId` or `familyId` (ID poisoning).
10. Updating `createdAt` or `memberId` on an existing transaction (immortal field tampering).
11. Reading transactions of a family where the user is not in `/members/` (cross-tenant access).
12. Deleting another family's transaction or budget (unauthorized mutation).
