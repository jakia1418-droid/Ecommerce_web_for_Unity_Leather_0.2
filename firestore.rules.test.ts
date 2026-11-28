/**
 * Firestore Security Rules Test Specification (Phase 0 TDD)
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 * Intended for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated user reads private user profile',
    collectionPath: 'users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant PII get by another signed-in user',
    collectionPath: 'users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email user attempts to create profile',
    collectionPath: 'users/userUnverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'userUnverified',
      name: 'Unverified User',
      email: 'fake@example.com',
      phone: '01700000000',
      district: 'Barishal',
      savedAddresses: [],
    },
  },
  {
    id: 4,
    name: 'UID spoofing on profile creation',
    collectionPath: 'users/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'userA',
      name: 'Spoofer',
      email: 'b@example.com',
      phone: '01700000000',
      district: 'Dhaka',
      savedAddresses: [],
    },
  },
  {
    id: 5,
    name: 'Ghost field injection (isAdmin: true) on profile create',
    collectionPath: 'users/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      uid: 'userB',
      name: 'Attacker',
      email: 'b@example.com',
      phone: '01700000000',
      district: 'Dhaka',
      savedAddresses: [],
      isAdmin: true,
    },
  },
  {
    id: 6,
    name: 'Client timestamp forgery on order create',
    collectionPath: 'orders/UL-FORGED-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      id: 'UL-FORGED-1',
      userId: 'userA',
      status: 'Pending Verification',
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 7,
    name: 'Order status shortcutting on creation (Delivered)',
    collectionPath: 'orders/UL-SHORTCUT-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      id: 'UL-SHORTCUT-1',
      userId: 'userA',
      status: 'Delivered',
    },
  },
  {
    id: 8,
    name: 'Non-admin customer updates order status',
    collectionPath: 'orders/UL-ORD-1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: {
      status: 'Confirmed',
    },
  },
  {
    id: 9,
    name: 'Orphaned review referencing non-existent orderId',
    collectionPath: 'reviews/REV-ORPHAN-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      id: 'REV-ORPHAN-1',
      userId: 'userA',
      orderId: 'NON_EXISTENT_ORDER',
      customerName: 'User A',
      district: 'Barishal',
      productName: 'Unity Classic Cap-Toe Oxford',
      rating: 5,
      comment: 'Great leather craft!',
      verified: true,
      published: false,
    },
  },
  {
    id: 10,
    name: 'User attempts to self-publish review',
    collectionPath: 'reviews/REV-SELF-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      id: 'REV-SELF-1',
      userId: 'userA',
      orderId: 'UL-ORD-1',
      published: true,
    },
  },
  {
    id: 11,
    name: 'ID poisoning with oversized document ID (>128 chars)',
    collectionPath: `orders/${'x'.repeat(200)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Wishlist array overflow (>100 productIds)',
    collectionPath: 'wishlists/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      userId: 'userA',
      productIds: Array.from({ length: 101 }, (_, i) => `prod-${i}`),
    },
  },
];
