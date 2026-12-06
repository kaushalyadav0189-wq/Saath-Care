/**
 * Security Rules Verification Specification for SaathCare.
 * Documents the 12 adversarial payloads ("Dirty Dozen") that must evaluate to PERMISSION_DENIED
 * against firestore.rules when run under Firebase Rules Unit Testing.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Reject self-assigned admin role during user registration',
    collectionPath: 'users/user_abc',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { uid: 'user_abc', displayName: 'Attacker', role: 'admin', accountStatus: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Reject role escalation on user profile update',
    collectionPath: 'users/user_abc',
    operation: 'update',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Reject undeclared shadow field in parent profile',
    collectionPath: 'parents/par_001',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', fullName: 'Ramesh Rao', vipBypass: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Reject invalid document ID (ID poisoning)',
    collectionPath: 'parents/invalid$id!with/spaces',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', fullName: 'Ramesh Rao' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Reject cross-tenant ownerId spoofing',
    collectionPath: 'parents/par_002',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'victim_uid', fullName: 'Sita Devi' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Reject orphaned careRequest referencing non-existent parent',
    collectionPath: 'careRequests/req_001',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', parentId: 'nonexistent_parent', type: 'doctor_escort' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Reject careRequest targeting another user parent profile',
    collectionPath: 'careRequests/req_002',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', parentId: 'victim_parent_id', type: 'medicine_delivery' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Reject PII read on another user private info doc',
    collectionPath: 'users/victim_uid/private/info',
    operation: 'get',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Reject backdated client timestamp on parent creation',
    collectionPath: 'parents/par_003',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Reject mutation of completed careRequest by non-admin',
    collectionPath: 'careRequests/req_completed',
    operation: 'update',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { status: 'requested' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Reject unbounded primaryConditions list (>10 items)',
    collectionPath: 'parents/par_004',
    operation: 'create',
    auth: { uid: 'user_abc', email: 'nri@example.com', email_verified: true },
    payload: { ownerId: 'user_abc', primaryConditions: Array.from({ length: 15 }, (_, i) => `c${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Reject unverified admin email spoofing on activityLogs',
    collectionPath: 'activityLogs',
    operation: 'list',
    auth: { uid: 'spoof_uid', email: 'kaushal.0251mba753@dgu.ac.in', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
];
