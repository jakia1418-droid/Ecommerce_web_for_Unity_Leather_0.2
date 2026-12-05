import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { INITIAL_PRODUCTS } from '../data/catalog';
import type { Product } from '../types';

const PRODUCTS = 'products';

function normalizeProduct(data: Record<string, unknown>, id: string): Product {
  return {
    ...(data as unknown as Product),
    id,
    isPublished: data.isPublished !== false,
    images: Array.isArray(data.images) ? data.images.filter((item): item is string => typeof item === 'string') : [],
    colors: Array.isArray(data.colors) ? data.colors as Product['colors'] : [],
    sizes: Array.isArray(data.sizes) ? data.sizes as number[] : [],
    sizeStock: data.sizeStock && typeof data.sizeStock === 'object' ? data.sizeStock as Record<number, number> : {},
    specifications: Array.isArray(data.specifications) ? data.specifications as Product['specifications'] : [],
  };
}

/** Public catalogue query. Firestore rules only expose published product documents. */
export async function loadPublishedProducts(): Promise<Product[]> {
  const q = query(
    collection(db, PRODUCTS),
    where('isPublished', '==', true),
    where('isSampleListing', '==', false)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => normalizeProduct(item.data(), item.id));
}

/** Called only after the Admin Console has verified the active admin document. */
export async function loadAdminProducts(): Promise<Product[]> {
  const snapshot = await getDocs(collection(db, PRODUCTS));
  if (!snapshot.empty) {
    return snapshot.docs.map((item) => normalizeProduct(item.data(), item.id));
  }

  // Safe first-run bootstrap: seed only when the collection is completely empty.
  // Existing Firestore catalogue data is never overwritten.
  const batch = writeBatch(db);
  for (const product of INITIAL_PRODUCTS) {
    const ref = doc(db, PRODUCTS, product.id);
    batch.set(ref, { ...product, isPublished: product.isPublished !== false });
  }
  await batch.commit();
  return INITIAL_PRODUCTS.map((product) => ({ ...product, isPublished: product.isPublished !== false }));
}

export async function saveAdminProduct(product: Product): Promise<void> {
  const ref = doc(db, PRODUCTS, product.id);
  const { id, ...data } = product;
  await setDoc(ref, { ...data, isPublished: product.isPublished !== false }, { merge: true });
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, PRODUCTS, productId));
}

export async function setAdminProductVisibility(productId: string, isPublished: boolean): Promise<void> {
  await setDoc(doc(db, PRODUCTS, productId), { isPublished }, { merge: true });
}

export async function setAllAdminProductsVisibility(
  products: Product[],
  isPublished: boolean,
  samplesOnly = false
): Promise<Product[]> {
  const batch = writeBatch(db);
  const changed = products.filter((product) =>
    samplesOnly ? product.isSampleListing : (!isPublished || !product.isSampleListing)
  );
  for (const product of changed) {
    batch.set(doc(db, PRODUCTS, product.id), { isPublished }, { merge: true });
  }
  await batch.commit();
  return products.map((product) =>
    changed.some((item) => item.id === product.id) ? { ...product, isPublished } : product
  );
}
