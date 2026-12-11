import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { initializeTestEnvironment, assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';

const PROJECT_ID = 'demo-unity-leather';
let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  const rules = await readFile('DRAFT_firestore.rules', 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  });
});

afterAll(async () => { await testEnv.cleanup(); });
beforeEach(async () => { await testEnv.clearFirestore(); });

const verified = (uid: string, email = `${uid}@example.com`) =>
  testEnv.authenticatedContext(uid, { email, email_verified: true }).firestore();
const unverified = (uid: string) =>
  testEnv.authenticatedContext(uid, { email: `${uid}@example.com`, email_verified: false }).firestore();

describe('Unity Leather draft Firestore rules', () => {
  it('denies unauthenticated access to private profiles', async () => {
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'users/userA')));
  });

  it('denies cross-user profile reads', async () => {
    await assertFails(getDoc(doc(verified('userB'), 'users/userA')));
  });

  it('allows a verified user to create only their own correctly bound profile', async () => {
    const db = verified('userA');
    await assertSucceeds(setDoc(doc(db, 'users/userA'), {
      uid: 'userA', name: 'User A', email: 'userA@example.com', district: 'Barishal',
      savedAddresses: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));
  });

  it('denies an unverified user profile creation', async () => {
    const db = unverified('userA');
    await assertFails(setDoc(doc(db, 'users/userA'), {
      uid: 'userA', name: 'User A', email: 'userA@example.com', district: 'Barishal',
      savedAddresses: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));
  });

  it('denies UID spoofing during profile creation', async () => {
    const db = verified('userA');
    await assertFails(setDoc(doc(db, 'users/userB'), {
      uid: 'userB', name: 'Spoof', email: 'userA@example.com', district: 'Dhaka',
      savedAddresses: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    }));
  });

  const seedProfile = async () => {
    await testEnv.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), 'users/userA'), {
        uid: 'userA', name: 'User A', email: 'userA@example.com', phone: '',
        district: 'Barishal', savedAddresses: [], createdAt: 'original-created',
        updatedAt: 'original-updated',
      });
    });
    return doc(verified('userA'), 'users/userA');
  };

  it('allows a verified owner to update valid profile fields', async () => {
    const ref = await seedProfile();
    await assertSucceeds(updateDoc(ref, {
      name: 'Updated User', phone: '01712345678', district: 'Dhaka',
      savedAddresses: ['Home'], updatedAt: serverTimestamp(),
    }));
  });

  it('denies profile updates with a non-string or oversized name', async () => {
    const ref = await seedProfile();
    await assertFails(updateDoc(ref, { name: 42, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { name: 'N'.repeat(121), updatedAt: serverTimestamp() }));
  });

  it('denies profile updates with invalid phone or district values', async () => {
    const ref = await seedProfile();
    await assertFails(updateDoc(ref, { phone: '1'.repeat(31), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { district: 42, updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { district: 'X', updatedAt: serverTimestamp() }));
  });

  it('denies profile updates with more than ten saved addresses', async () => {
    const ref = await seedProfile();
    await assertFails(updateDoc(ref, {
      savedAddresses: Array.from({ length: 11 }, (_, index) => `Address ${index}`),
      updatedAt: serverTimestamp(),
    }));
  });

  it('denies profile updates that change immutable identity fields', async () => {
    const ref = await seedProfile();
    await assertFails(updateDoc(ref, { uid: 'another-user', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { email: 'other@example.com', updatedAt: serverTimestamp() }));
  });

  it('allows a verified user to create their own bounded wishlist', async () => {
    await assertSucceeds(setDoc(doc(verified('userA'), 'wishlists/userA'), {
      userId: 'userA', productIds: ['shoe-1'], updatedAt: serverTimestamp(),
    }));
  });

  it('denies cross-user wishlist access', async () => {
    await assertFails(getDoc(doc(verified('userB'), 'wishlists/userA')));
  });

  it('denies all client-side order creation', async () => {
    await assertFails(setDoc(doc(verified('userA'), 'orders/order-1'), {
      id: 'order-1', userId: 'userA', status: 'Pending Verification',
    }));
  });

  it('denies client-submitted reviews even when verified is claimed', async () => {
    await assertFails(setDoc(doc(verified('userA'), 'reviews/review-1'), {
      id: 'review-1', userId: 'userA', orderId: 'order-1',
      verified: true, published: false,
    }));
  });

  it('denies reads of unpublished and sample products', async () => {
    await testEnv.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), 'products/draft'), {
        isPublished: false, isSampleListing: false,
      });
      await setDoc(doc(context.firestore(), 'products/sample'), {
        isPublished: true, isSampleListing: true,
      });
    });
    const db = verified('customer');
    await assertFails(getDoc(doc(db, 'products/draft')));
    await assertFails(getDoc(doc(db, 'products/sample')));
  });

  it('allows public reads of published non-sample products', async () => {
    await testEnv.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), 'products/live'), {
        isPublished: true, isSampleListing: false,
      });
    });
    await assertSucceeds(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'products/live')));
  });

  it('allows an active verified admin to create, update and delete a valid product', async () => {
    await testEnv.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), 'admins/adminUser'), { active: true });
    });
    const adminDb = verified('adminUser');
    const productRef = doc(adminDb, 'products/ul-test-001');
    const product = {
      id: 'ul-test-001',
      sku: 'UL-TEST-001',
      name: 'Unity Test Loafer',
      categoryId: 'loafers',
      categoryLabel: 'Loafers',
      sourcingModel: 'Unity Leather Own-Brand',
      priceBdt: 1750,
      isNewArrival: false,
      isBestSeller: false,
      isFeatured: false,
      isPublished: false,
      isSampleListing: false,
      stockStatus: 'In Stock — Ready to Ship',
      images: ['https://images.example.com/test-shoe.jpg'],
      colors: [{ name: 'Black', hex: '#000000' }],
      sizes: [40, 41, 42],
      sizeStock: { 40: 2, 41: 2, 42: 1 },
      shortDescription: 'Test product for Firestore rules.',
      specifications: [],
    };
    await assertSucceeds(setDoc(productRef, product));
    await assertSucceeds(updateDoc(productRef, { priceBdt: 1800 }));
    await assertSucceeds(updateDoc(productRef, { isPublished: true }));
    await assertSucceeds((await import('firebase/firestore')).deleteDoc(productRef));
  });

  it('denies product writes from ordinary verified customers', async () => {
    const productRef = doc(verified('customer'), 'products/ul-test-002');
    await assertFails(setDoc(productRef, {
      id: 'ul-test-002', isPublished: true, isSampleListing: false,
    }));
  });

  it('denies all client writes to admin membership documents', async () => {
    await assertFails(setDoc(doc(verified('userA'), 'admins/userA'), {
      active: true, email: 'userA@example.com',
    }));
  });

  it('denies access to unreviewed collections by default', async () => {
    await assertFails(getDoc(doc(verified('userA'), 'storeSettings/public')));
  });
});
