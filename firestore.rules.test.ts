/**
 * Security Rules Verification Spec — Dirty Dozen Payload Assertions
 * Designed for verification against firestore.rules for AI Virtual Office.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    path: '/users/director_1/tasks/task_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isSignedIn() && isOwner(userId)',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Create',
    operation: 'create',
    path: '/users/director_1',
    auth: { uid: 'director_1', email: 'spoof@example.com', email_verified: false },
    payload: {
      uid: 'director_1',
      ownerId: 'director_1',
      displayName: 'Director',
      email: 'spoof@example.com',
      companyName: 'Virtual Corp',
      role: 'director',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerified() checks request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-Tenant PII Get',
    operation: 'get',
    path: '/users/director_1',
    auth: { uid: 'attacker_2', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) enforces request.auth.uid == userId',
  },
  {
    id: 4,
    name: 'Cross-Tenant Task List Scraping',
    operation: 'list',
    path: '/users/director_1/tasks',
    auth: { uid: 'attacker_2', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'allow list checks isOwner(userId) && existing().ownerId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Task Create',
    operation: 'create',
    path: '/users/director_1/tasks/task_spoof',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      id: 'task_spoof',
      ownerId: 'director_2',
      title: 'Spoofed Task',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidTask checks data.ownerId == request.auth.uid',
  },
  {
    id: 6,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: '/users/director_1/tasks/task_shadow',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      id: 'task_shadow',
      ownerId: 'director_1',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...]) inside isValidTask',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    operation: 'create',
    path: '/users/director_1/tasks/' + 'a'.repeat(200),
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: { id: 'a'.repeat(200) },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(taskId) limits length <= 128 and regex ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 8,
    name: 'Backdated Client Timestamp Forgery',
    operation: 'create',
    path: '/users/director_1/tasks/task_time',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      id: 'task_time',
      ownerId: 'director_1',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time',
  },
  {
    id: 9,
    name: 'Immutable Owner/CreatedAt Tampering on Update',
    operation: 'update',
    path: '/users/director_1/tasks/task_1',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      ownerId: 'director_2',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'affectedKeys().hasOnly(...) and incoming().ownerId == existing().ownerId',
  },
  {
    id: 10,
    name: 'Terminal State Re-opening on Completed Task',
    operation: 'update',
    path: '/users/director_1/tasks/task_done',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      status: 'In Progress',
      output: 'Tampered output',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: '!(existing().status in ["Completed", "Cancelled"])',
  },
  {
    id: 11,
    name: 'Value Poisoning on Allowed Update Field',
    operation: 'update',
    path: '/users/director_1/tasks/task_1',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      progress: '100%',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidTask(incoming()) enforces data.progress is number && data.progress >= 0 && data.progress <= 100',
  },
  {
    id: 12,
    name: 'Orphaned Meeting Turn on Non-Existent Meeting',
    operation: 'create',
    path: '/users/director_1/meetings/missing_meeting/turns/turn_1',
    auth: { uid: 'director_1', email: 'd@example.com', email_verified: true },
    payload: {
      id: 'turn_1',
      ownerId: 'director_1',
      meetingId: 'missing_meeting',
    },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'meetingDocExists(userId, meetingId)',
  },
];
