# Unity Leather 2.0 — Payload-First Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity Integrity**: Every user profile (`/users/{userId}`), wishlist (`/wishlists/{userId}`), order (`/orders/{orderId}`), and review (`/reviews/{reviewId}`) must bind `uid` / `userId` strictly to `request.auth.uid` on creation, and ownership fields remain immutable on update.
2. **Email Verification Gate**: All authenticated write operations require `request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` and `/orders/{orderId}` contain customer PII (`email`, `phone`, `address`). Reads (`get` and `list`) are restricted solely to the document owner (`userId == request.auth.uid`) or a verified admin (`isAdmin()`).
4. **Relational Integrity for Verified Reviews**: A review in `/reviews/{reviewId}` cannot exist without a valid `orderId` referencing an existing `/orders/{orderId}` document owned by `request.auth.uid`. New reviews always enter with `published == false`.
5. **Terminal State & Admin-Only Order Status**: Customer orders always initialize with `status == 'Pending Verification'`. Only verified admins may advance order status or publish reviews, and delivered orders are locked against non-admin updates.
6. **Strict Schema & Bounds**: Every string field enforces `.size()` limits matching `firebase-blueprint.json`, IDs match `^[a-zA-Z0-9_\-]+$`, arrays (`savedAddresses`, `productIds`, `items`) enforce strict upper bounds, and timestamps (`createdAt`, `updatedAt`) must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)

1. **Unauthenticated Profile Read**: Anonymous client attempts `get(/users/userA)`.
2. **Cross-Tenant PII Read**: Authenticated `userB` attempts `get(/users/userA)` or `list(/orders)` without `where('userId', '==', userB)`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/userB`.
4. **UID Spoofing on Profile Create**: `userB` attempts `setDoc(/users/userB, { uid: 'userA', ... })`.
5. **Shadow / Ghost Field Injection (Admin Escalation)**: `userB` creates `/users/userB` including extra field `isAdmin: true` or `role: 'admin'`.
6. **Timestamp Forgery**: `userA` creates `/orders/ord_1` with backdated client `createdAt` (`new Date('2020-01-01') != request.time`).
7. **Status Shortcutting on Order Create**: `userA` creates `/orders/ord_1` with `status: 'Delivered'` instead of `'Pending Verification'`.
8. **Customer Order Status Escalation on Update**: `userA` attempts `updateDoc(/orders/ord_1, { status: 'Confirmed' })`.
9. **Orphaned / Fake Verified Review**: `userA` creates `/reviews/rev_1` referencing nonexistent `orderId: 'FAKE-999'` or another user's `orderId`.
10. **Self-Publishing Review**: `userA` creates `/reviews/rev_1` with `published: true` or updates `published: true`.
11. **ID Poisoning & Denial-of-Wallet**: Attacker creates `/orders/${'a'.repeat(500)}` or injects a 50KB `comment` string in `/reviews/rev_1`.
12. **Wishlist Array Overflow / Type Poisoning**: `userA` writes `/wishlists/userA` with 101 `productIds` or non-string first element `[123]`.
