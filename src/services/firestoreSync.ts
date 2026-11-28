import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type { CustomerProfile, OrderRecord, VerifiedReview } from '../types';

function clampStr(value: string | undefined, max: number, fallback = ''): string {
  const clean = (value ?? fallback).trim();
  return clean.slice(0, max);
}

function sanitizeId(value: string, fallback = 'item'): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallback;
}

export async function loadCustomerProfileFromFirestore(
  uid: string
): Promise<CustomerProfile | null> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: safeUid,
      name: String(data.name || 'Unity Customer'),
      email: String(data.email || ''),
      phone: String(data.phone || ''),
      district: String(data.district || 'Barishal'),
      savedAddresses: Array.isArray(data.savedAddresses) ? data.savedAddresses : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCustomerProfileToFirestore(
  uid: string,
  profile: CustomerProfile
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);
  const payloadBase = {
    name: clampStr(profile.name, 120, 'Unity Customer'),
    phone: clampStr(profile.phone, 30, ''),
    district: clampStr(profile.district, 80, 'Barishal'),
    savedAddresses: (profile.savedAddresses || []).slice(0, 10),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payloadBase);
    } else {
      await setDoc(ref, {
        uid: safeUid,
        email: clampStr(profile.email, 180, 'customer@unityleather.bd'),
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadWishlistFromFirestore(uid: string): Promise<string[]> {
  const safeUid = sanitizeId(uid);
  const path = `wishlists/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'wishlists', safeUid));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.productIds)
      ? data.productIds.filter((id): id is string => typeof id === 'string')
      : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveWishlistToFirestore(
  uid: string,
  productIds: string[]
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `wishlists/${safeUid}`;
  const ref = doc(db, 'wishlists', safeUid);
  const boundedIds = Array.from(new Set(productIds))
    .slice(0, 100)
    .map((id) => id.slice(0, 64));

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        productIds: boundedIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: safeUid,
        productIds: boundedIds,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveOrderToFirestore(
  uid: string,
  order: OrderRecord
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(order.id, `UL-${Date.now()}`);
  const path = `orders/${safeOrderId}`;
  const payload: Record<string, unknown> = {
    id: safeOrderId,
    userId: safeUid,
    customerName: clampStr(order.customerName, 120, 'Customer'),
    phone: clampStr(order.phone, 30, '01700000000'),
    district: clampStr(order.district, 80, 'Barishal'),
    area: clampStr(order.area, 120, 'Town Hall'),
    address: clampStr(order.address, 300, 'Barishal'),
    deliveryOption: order.deliveryOption,
    deliveryFeeBdt: Math.max(0, Math.min(5000, Number(order.deliveryFeeBdt || 0))),
    paymentMethod: order.paymentMethod,
    discountBdt: Math.max(0, Number(order.discountBdt || 0)),
    subtotalBdt: Math.max(1, Number(order.subtotalBdt || 1)),
    totalBdt: Math.max(0, Number(order.totalBdt || 0)),
    status: 'Pending Verification',
    items: (order.items || []).slice(0, 50),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (order.email && order.email.trim()) {
    payload.email = clampStr(order.email, 180);
  }
  if (order.notes && order.notes.trim()) {
    payload.notes = clampStr(order.notes, 500);
  }
  if (order.couponCode && order.couponCode.trim()) {
    payload.couponCode = clampStr(order.couponCode, 40);
  }

  try {
    await setDoc(doc(db, 'orders', safeOrderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCustomerOrdersFromFirestore(
  uid: string
): Promise<OrderRecord[]> {
  const safeUid = sanitizeId(uid);
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', safeUid));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as OrderRecord),
        id: d.id,
        createdAt:
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : String(data.createdAt || new Date().toISOString()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeCustomerOrdersFromFirestore(
  uid: string,
  onOrders: (orders: OrderRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const path = 'orders';
  const q = query(collection(db, 'orders'), where('userId', '==', safeUid));
  return onSnapshot(
    q,
    (snaps) => {
      const list = snaps.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as OrderRecord),
          id: d.id,
          createdAt:
            typeof data.createdAt?.toDate === 'function'
              ? data.createdAt.toDate().toISOString()
              : String(data.createdAt || new Date().toISOString()),
        };
      });
      onOrders(list);
    },
    (err) => {
      if (onError) {
        onError(err);
      } else {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    }
  );
}

export async function saveVerifiedReviewToFirestore(
  uid: string,
  review: Omit<VerifiedReview, 'id' | 'date' | 'verified' | 'published'>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const safeOrderId = sanitizeId(review.orderId);
  const reviewId = sanitizeId(`rev-${safeOrderId}-${Date.now()}`);
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      userId: safeUid,
      orderId: safeOrderId,
      customerName: clampStr(review.customerName, 120, 'Customer'),
      district: clampStr(review.district, 80, 'Barishal'),
      productName: clampStr(review.productName, 160, 'Unity Leather Footwear'),
      rating: Math.max(1, Math.min(5, Number(review.rating || 5))),
      comment: clampStr(review.comment, 1000, 'Verified purchase review.'),
      verified: true,
      published: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
