# Security Specification — TuniForms

## 1. Data Invariants
1. **Welcome Bonus Lock**: On initial profile creation (`/users/{userId}`), `xpBalance` MUST equal `300`, `totalEarnedXp` MUST equal `300`, `totalRedeemedXp` MUST equal `0`, `formsCompleted` MUST equal `0`, `welcomeBonusClaimed` MUST equal `true`, and `lastEventId` MUST equal `'welcome_bonus'`. A matching ledger document at `/users/{userId}/transactions/welcome_bonus` must be created atomically in the same batch.
2. **One Response Per User Per Form**: Response document IDs must strictly equal `${formId}_${request.auth.uid}`. Responses are immutable (`update` and `delete` denied).
3. **Atomic +100 XP Award**: A user can only increment `xpBalance` by `+100` when simultaneously creating a brand-new response document at `/responses/${lastEventId}_${userId}` (`!exists(...) && existsAfter(...)`), and the referenced form must exist and not be owned by the responder (`creatorId != request.auth.uid`).
4. **Atomic 5,000 XP Redemption**: A user can only decrement `xpBalance` by `5000` when `existing().xpBalance >= 5000` and simultaneously creating a `/redemptions/{lastEventId}` request document with `xpSpent == 5000`, `creditAmountTnd == 5`, `status == 'pending'`, and valid 8-digit Tunisian mobile number (`^[2459][0-9]{7}$`).
5. **PII Isolation**: `/users/{userId}` and `/redemptions/{redemptionId}` contain PII (`email`, `phoneNumber`). Reads and lists are strictly restricted to the owning user or verified admin.
6. **Terminal State Locking**: Once a redemption reaches `fulfilled` or `rejected`, non-admin users can never alter it, and even admins can only transition from `pending` to `fulfilled` or `rejected`.
7. **Zero Self-Promotion**: `/admins/{adminId}` denies all client writes. Admin privileges require `email_verified == true` matching the bootstrapped admin email or existence in `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Inflated Welcome Bonus**: `POST /users/{uid}` with `xpBalance: 50000` → DENIED.
2. **Self-Assigned Admin Shadow Field**: `POST /users/{uid}` with extra field `isAdmin: true` → DENIED.
3. **Identity Spoofing on Form**: `POST /forms/form1` with `creatorId: "someoneElse"` → DENIED.
4. **Duplicate Response Farm**: `POST /responses/form1_{uid}` when document already exists → DENIED.
5. **Unbacked XP Increment**: `PATCH /users/{uid}` setting `xpBalance: existing + 100` without creating a matching response doc in the batch → DENIED.
6. **Arbitrary XP Jump**: `PATCH /users/{uid}` setting `xpBalance: existing + 500` → DENIED.
7. **Self-Response Farming**: `POST /responses/myForm_{uid}` where `forms/myForm.creatorId == uid` → DENIED.
8. **Under-Balance Redemption**: `POST /redemptions/red1` when `users/{uid}.xpBalance == 300` → DENIED.
9. **Invalid Tunisian Carrier/Phone**: `POST /redemptions/red2` with `phoneNumber: "12345"` or `carrier: "verizon"` → DENIED.
10. **Redemption Status Tampering**: `PATCH /redemptions/red3` as owner setting `status: "fulfilled"` → DENIED.
11. **PII Blanket Read**: `GET /redemptions/otherUserRedemption` or `GET /users/otherUid` as non-owner → DENIED.
12. **Resource Poisoning / Invalid ID**: `POST /forms/a_very_long_invalid_id_with_spaces!` or `title` > 120 chars → DENIED.
