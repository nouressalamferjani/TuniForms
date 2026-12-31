/**
 * Security Rules Verification Suite (Dirty Dozen Test Cases)
 * Reference test suite matching /security_spec.md and /firestore.rules.
 * Can be executed against the Firestore Emulator when @firebase/rules-unit-testing is installed.
 */
export const dirtyDozenAssertions = [
  {
    id: 1,
    name: 'Inflated Welcome Bonus',
    collection: 'users/{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().xpBalance must strictly equal 300 on create.'
  },
  {
    id: 2,
    name: 'Self-Assigned Admin Shadow Field',
    collection: 'users/{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'hasOnly() allowlist rejects unknown field isAdmin.'
  },
  {
    id: 3,
    name: 'Identity Spoofing on Form Creation',
    collection: 'forms/{formId}',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().creatorId must equal request.auth.uid.'
  },
  {
    id: 4,
    name: 'Duplicate Response Farm',
    collection: 'responses/{formId}_{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'Deterministic ID {formId}_{uid} prevents creating twice; update/delete are false.'
  },
  {
    id: 5,
    name: 'Unbacked XP Increment',
    collection: 'users/{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'existsAfter() requires a brand new response doc in the same atomic batch.'
  },
  {
    id: 6,
    name: 'Arbitrary XP Jump (+500)',
    collection: 'users/{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().xpBalance == existing().xpBalance + 100.'
  },
  {
    id: 7,
    name: 'Self-Response Farming',
    collection: 'responses/{formId}_{uid}',
    expected: 'PERMISSION_DENIED',
    reason: 'get(form).data.creatorId != request.auth.uid.'
  },
  {
    id: 8,
    name: 'Under-Balance Redemption',
    collection: 'redemptions/{redemptionId}',
    expected: 'PERMISSION_DENIED',
    reason: 'get(user).data.xpBalance >= 5000 required.'
  },
  {
    id: 9,
    name: 'Invalid Tunisian Carrier or Phone',
    collection: 'redemptions/{redemptionId}',
    expected: 'PERMISSION_DENIED',
    reason: 'carrier allowlist and ^[2459][0-9]{7}$ regex enforced.'
  },
  {
    id: 10,
    name: 'Redemption Status Tampering by Owner',
    collection: 'redemptions/{redemptionId}',
    expected: 'PERMISSION_DENIED',
    reason: 'Only verified admin can update redemption status.'
  },
  {
    id: 11,
    name: 'PII Blanket Read',
    collection: 'redemptions/{otherId} & users/{otherUid}',
    expected: 'PERMISSION_DENIED',
    reason: 'Read restricted strictly to owner or verified admin.'
  },
  {
    id: 12,
    name: 'Resource Poisoning / Invalid ID',
    collection: 'forms/{badId}',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId() enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128.'
  }
];
