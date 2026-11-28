import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import type {
  AppRoute,
  CartItem,
  CategoryInfo,
  Coupon,
  CustomerProfile,
  DeliveryOption,
  HomepageSectionConfig,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductColor,
  PromotionalOffer,
  StoreSettings,
  VerifiedReview,
} from './types';
import {
  EXISTING_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_OFFERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_VERIFIED_REVIEWS,
} from './data/catalog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { MapsProvider } from './components/MapsProvider';
import { StoreLocatorMap } from './components/StoreLocatorMap';
import { CheckoutAddressAutocomplete } from './components/CheckoutAddressAutocomplete';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { AuthPage, AccountPage } from './pages/AuthAndAccountPages';
import { InfoPages } from './pages/InfoPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { auth, signInWithGooglePopup, signOutFirebase } from './lib/firebase';
import {
  loadCustomerProfileFromFirestore,
  loadWishlistFromFirestore,
  saveCustomerProfileToFirestore,
  saveOrderToFirestore,
  saveVerifiedReviewToFirestore,
  saveWishlistToFirestore,
  subscribeCustomerOrdersFromFirestore,
} from './services/firestoreSync';

const STORAGE_CART_KEY = 'ul_cart_v2';
const STORAGE_WISHLIST_KEY = 'ul_wishlist_v2';
const STORAGE_RECENT_KEY = 'ul_recent_v2';
const STORAGE_CUSTOMER_TOKEN_KEY = 'ul_customer_token';

const GUEST_PROFILE: CustomerProfile = {
  id: 'guest',
  name: '',
  phone: '',
  email: '',
  district: 'Barishal',
  savedAddresses: [],
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function StorefrontApp() {
  const [route, setRoute] = useState<AppRoute>({ name: 'home' });

  // Storefront data hydrated from /api/storefront
  const [categories, setCategories] = useState<CategoryInfo[]>(EXISTING_CATEGORIES);
  const [homepageSections, setHomepageSections] =
    useState<HomepageSectionConfig[]>(INITIAL_HOMEPAGE_SECTIONS);
  const [offers, setOffers] = useState<PromotionalOffer[]>(INITIAL_OFFERS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [reviews, setReviews] = useState<VerifiedReview[]>(INITIAL_VERIFIED_REVIEWS);
  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [mapsApiKey, setMapsApiKey] = useState('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Shopping state
  const [cart, setCart] = useState<CartItem[]>(() => readStorageJson(STORAGE_CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorageJson(STORAGE_WISHLIST_KEY, [])
  );
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readStorageJson(STORAGE_RECENT_KEY, [])
  );
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // UI Overlays & Toast
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Auth & Account state (Express token + Firebase Google Auth)
  const [customerToken, setCustomerToken] = useState<string>(
    () => localStorage.getItem(STORAGE_CUSTOMER_TOKEN_KEY) || ''
  );
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile>(GUEST_PROFILE);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);

  const isAuthenticated = Boolean(customerToken || firebaseUser);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Listen for Google Maps Platform Case A quota exhaustion events
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Persist local shopping state
  useEffect(() => {
    localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
  }, [wishlistIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(recentlyViewedIds));
  }, [recentlyViewedIds]);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.homepageSections)) setHomepageSections(data.homepageSections);
      if (Array.isArray(data.offers)) setOffers(data.offers);
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.coupons)) setCoupons(data.coupons);
      if (Array.isArray(data.reviews)) setReviews(data.reviews);
      if (data.settings) setSettings(data.settings);
      if (typeof data.mapsApiKey === 'string' && data.mapsApiKey) {
        setMapsApiKey(data.mapsApiKey);
      }
    } catch {
      // Retain seed defaults if backend is offline
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Hydrate Express customer session if token present
  useEffect(() => {
    if (!customerToken) return;
    fetch('/api/account', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then(async (res) => {
        if (!res.ok) {
          localStorage.removeItem(STORAGE_CUSTOMER_TOKEN_KEY);
          setCustomerToken('');
          return;
        }
        const data = await res.json();
        if (data.customer) setProfile(data.customer);
        if (Array.isArray(data.orders)) setCustomerOrders(data.orders);
      })
      .catch(() => {
        // Ignore transient network error
      });
  }, [customerToken]);

  // Listen to Firebase Auth state and sync profile / wishlist / orders
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setFirebaseAuthReady(true);
      if (!user) return;

      try {
        const remoteProfile = await loadCustomerProfileFromFirestore(user.uid);
        if (remoteProfile) {
          setProfile(remoteProfile);
        } else {
          const initialProfile: CustomerProfile = {
            id: user.uid,
            name: user.displayName || 'Unity Leather Customer',
            email: user.email || '',
            phone: user.phoneNumber || '',
            district: 'Barishal',
            savedAddresses: [],
          };
          await saveCustomerProfileToFirestore(user.uid, initialProfile);
          setProfile(initialProfile);
        }

        const remoteWishlist = await loadWishlistFromFirestore(user.uid);
        if (remoteWishlist.length > 0) {
          setWishlistIds((prev) => Array.from(new Set([...prev, ...remoteWishlist])));
        }
      } catch (err) {
        console.error('Firebase profile sync failed:', err);
      }
    });

    return () => unsubAuth();
  }, []);

  // Subscribe to real-time orders only when Firebase Auth is ready and signed in
  useEffect(() => {
    if (!firebaseAuthReady || !firebaseUser) return;
    const unsubOrders = subscribeCustomerOrdersFromFirestore(
      firebaseUser.uid,
      (orders) => {
        setCustomerOrders((prev) => {
          const merged = new Map<string, OrderRecord>();
          for (const o of prev) merged.set(o.id, o);
          for (const o of orders) merged.set(o.id, o);
          return Array.from(merged.values());
        });
      },
      (err) => {
        console.error('Firestore orders subscription error:', err);
      }
    );
    return () => unsubOrders();
  }, [firebaseAuthReady, firebaseUser]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (nextRoute.name === 'product') {
      setRecentlyViewedIds((prev) =>
        [nextRoute.productId, ...prev.filter((id) => id !== nextRoute.productId)].slice(0, 8)
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addToCart = useCallback(
    (product: Product, size: number, color: ProductColor, quantity: number) => {
      const key = `${product.id}-${size}-${color.name}`;
      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key
              ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            categoryLabel: product.categoryLabel,
            image: product.images[0],
            priceBdt: product.priceBdt,
            originalPriceBdt: product.originalPriceBdt,
            size,
            color,
            quantity,
          },
        ];
      });
      showToast(`Added ${product.name} (EU ${size}) to cart.`);
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const defaultSize =
        product.sizes.find((s) => (product.sizeStock?.[s] ?? 1) > 0) ||
        product.sizes[0] ||
        41;
      const defaultColor = product.colors[0] || { name: 'Deep Espresso', hex: '#24150F' };
      addToCart(product, defaultSize, defaultColor, 1);
      setCartDrawerOpen(true);
    },
    [addToCart]
  );

  const handleBuyNow = useCallback(
    (product: Product, size: number, color: ProductColor, quantity: number) => {
      addToCart(product, size, color, quantity);
      setCartDrawerOpen(false);
      navigate({ name: 'checkout' });
    },
    [addToCart, navigate]
  );

  const handleUpdateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleToggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
        if (firebaseUser) {
          void saveWishlistToFirestore(firebaseUser.uid, next).catch((err) =>
            console.error('Wishlist Firestore sync failed:', err)
          );
        }
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
        return next;
      });
    },
    [firebaseUser, showToast]
  );

  const handlePlaceOrder = async (payload: {
    customerName: string;
    phone: string;
    email?: string;
    district: string;
    area: string;
    address: string;
    notes?: string;
    deliveryOption: DeliveryOption;
    paymentMethod: PaymentMethod;
  }): Promise<OrderRecord> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(customerToken ? { Authorization: `Bearer ${customerToken}` } : {}),
      },
      body: JSON.stringify({
        ...payload,
        couponCode: appliedCoupon?.code,
        items: cart,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not place order.');
    }

    const createdOrder = data.order as OrderRecord;
    setCustomerOrders((prev) => [createdOrder, ...prev.filter((o) => o.id !== createdOrder.id)]);

    if (firebaseUser) {
      try {
        await saveOrderToFirestore(firebaseUser.uid, createdOrder);
      } catch (err) {
        console.error('Firestore order sync failed:', err);
      }
    }

    setCart([]);
    setAppliedCoupon(null);
    await refreshStorefront();
    showToast(`Order ${createdOrder.id} confirmed!`);
    return createdOrder;
  };

  const handleCustomerLogin = async (identifier: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sign in failed.');
    localStorage.setItem(STORAGE_CUSTOMER_TOKEN_KEY, data.token);
    setCustomerToken(data.token);
    if (data.customer) setProfile(data.customer);
    if (Array.isArray(data.orders)) setCustomerOrders(data.orders);
    navigate({ name: 'account', tab: 'profile' });
    showToast(`Welcome back, ${data.customer?.name || 'Customer'}.`);
  };

  const handleCustomerRegister = async (
    name: string,
    phone: string,
    email: string,
    password: string
  ) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed.');
    localStorage.setItem(STORAGE_CUSTOMER_TOKEN_KEY, data.token);
    setCustomerToken(data.token);
    if (data.customer) setProfile(data.customer);
    if (Array.isArray(data.orders)) setCustomerOrders(data.orders);
    navigate({ name: 'account', tab: 'profile' });
    showToast('Customer account created.');
  };

  const handleGoogleSignIn = async () => {
    const user = await signInWithGooglePopup();
    setFirebaseUser(user);
    navigate({ name: 'account', tab: 'profile' });
    showToast(`Signed in as ${user.displayName || user.email}.`);
  };

  const handleLogout = async () => {
    if (customerToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${customerToken}` },
      }).catch(() => undefined);
      localStorage.removeItem(STORAGE_CUSTOMER_TOKEN_KEY);
      setCustomerToken('');
    }
    if (firebaseUser) {
      await signOutFirebase().catch(() => undefined);
      setFirebaseUser(null);
    }
    setProfile(GUEST_PROFILE);
    setCustomerOrders([]);
    navigate({ name: 'home' });
    showToast('Signed out.');
  };

  const handleUpdateProfile = async (nextProfile: CustomerProfile) => {
    setProfile(nextProfile);
    if (customerToken) {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify(nextProfile),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.customer) setProfile(data.customer);
      }
    }
    if (firebaseUser) {
      await saveCustomerProfileToFirestore(firebaseUser.uid, nextProfile);
    }
    showToast('Profile saved.');
  };

  const handleSubmitReview = async (payload: {
    orderId: string;
    productName: string;
    rating: number;
    comment: string;
  }) => {
    if (customerToken) {
      const res = await fetch('/api/account/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Unable to submit review.');
      }
    }
    if (firebaseUser) {
      await saveVerifiedReviewToFirestore(firebaseUser.uid, {
        orderId: payload.orderId,
        customerName: profile.name || firebaseUser.displayName || 'Customer',
        district: profile.district || 'Barishal',
        productName: payload.productName,
        rating: payload.rating,
        comment: payload.comment,
      });
    }
    showToast('Review submitted for showroom moderation.');
  };

  const handleSubscribeNewsletter = async (email: string) => {
    await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    showToast('Subscribed to Unity Leather updates.');
  };

  const activeProduct =
    route.name === 'product'
      ? products.find((p) => p.id === route.productId) || products[0]
      : null;

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <MapsProvider serverApiKey={mapsApiKey}>
      <div className="min-h-screen flex flex-col bg-[#F7F3EC] text-[#252321]">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Header
          currentRoute={route}
          settings={settings}
          cartCount={cartCount}
          wishlistCount={wishlistIds.length}
          isAuthenticated={isAuthenticated}
          onNavigate={navigate}
          onOpenCart={() => setCartDrawerOpen(true)}
        />

        <main className="flex-1">
          {route.name === 'home' && (
            <HomePage
              products={products}
              categories={categories}
              homepageSections={homepageSections}
              offers={offers}
              settings={settings}
              reviews={reviews}
              wishlistIds={wishlistIds}
              storeLocatorNode={<StoreLocatorMap settings={settings} compact />}
              onNavigate={navigate}
              onQuickView={setQuickViewProduct}
              onToggleWishlist={handleToggleWishlist}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {route.name === 'shop' && (
            <ShopPage
              products={products}
              categories={categories}
              initialCategory={route.category || 'all'}
              initialQuery={route.query || ''}
              wishlistIds={wishlistIds}
              onNavigate={navigate}
              onQuickView={setQuickViewProduct}
              onToggleWishlist={handleToggleWishlist}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {route.name === 'product' && activeProduct && (
            <ProductDetailPage
              product={activeProduct}
              allProducts={products}
              recentlyViewedIds={recentlyViewedIds}
              wishlistIds={wishlistIds}
              onNavigate={navigate}
              onAddToCart={addToCart}
              onBuyNow={handleBuyNow}
              onToggleWishlist={handleToggleWishlist}
              onOpenSizeGuide={() => setSizeGuideOpen(true)}
              onQuickView={setQuickViewProduct}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {route.name === 'cart' && (
            <CartPage
              items={cart}
              coupons={coupons}
              appliedCoupon={appliedCoupon}
              settings={settings}
              onApplyCoupon={setAppliedCoupon}
              onUpdateQty={handleUpdateCartQty}
              onRemoveItem={handleRemoveCartItem}
              onNavigate={navigate}
            />
          )}

          {route.name === 'checkout' && (
            <CheckoutPage
              items={cart}
              appliedCoupon={appliedCoupon}
              settings={settings}
              defaultProfile={
                isAuthenticated
                  ? {
                      name: profile.name,
                      phone: profile.phone,
                      email: profile.email,
                      district: profile.district,
                    }
                  : undefined
              }
              renderAddressAutocomplete={(autoProps) => (
                <CheckoutAddressAutocomplete {...autoProps} />
              )}
              onPlaceOrder={handlePlaceOrder}
              onNavigate={navigate}
            />
          )}

          {route.name === 'auth' && (
            <AuthPage
              initialMode={route.mode || 'login'}
              onLogin={handleCustomerLogin}
              onRegister={handleCustomerRegister}
              onGoogleSignIn={handleGoogleSignIn}
              onNavigate={navigate}
            />
          )}

          {route.name === 'account' && (
            <AccountPage
              initialTab={route.tab || 'profile'}
              isAuthenticated={isAuthenticated}
              profile={profile}
              orders={customerOrders}
              products={products}
              wishlistIds={wishlistIds}
              onUpdateProfile={handleUpdateProfile}
              onSubmitReview={handleSubmitReview}
              onLogout={handleLogout}
              onNavigate={navigate}
              onQuickView={setQuickViewProduct}
              onToggleWishlist={handleToggleWishlist}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {(route.name === 'about' ||
            route.name === 'contact' ||
            route.name === 'track-order' ||
            route.name === 'faq' ||
            route.name === 'delivery-policy' ||
            route.name === 'return-policy' ||
            route.name === 'privacy-policy' ||
            route.name === 'terms' ||
            route.name === 'design-system') && (
            <InfoPages
              route={route}
              settings={settings}
              storeLocatorNode={<StoreLocatorMap settings={settings} />}
              onNavigate={navigate}
            />
          )}

          {route.name === 'admin' && (
            <AdminDashboardPage
              initialTab={route.tab || 'overview'}
              products={products}
              categories={categories}
              homepageSections={homepageSections}
              offers={offers}
              orders={customerOrders}
              coupons={coupons}
              reviews={reviews}
              settings={settings}
              onRefreshStorefront={refreshStorefront}
              onNavigate={navigate}
            />
          )}
        </main>

        <Footer
          settings={settings}
          onNavigate={navigate}
          onSubscribeNewsletter={handleSubscribeNewsletter}
        />

        <CartDrawer
          open={cartDrawerOpen}
          items={cart}
          onClose={() => setCartDrawerOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onNavigate={navigate}
        />

        <QuickViewModal
          product={quickViewProduct}
          isWishlisted={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={addToCart}
          onToggleWishlist={handleToggleWishlist}
          onViewFullDetails={(productId) => navigate({ name: 'product', productId })}
        />

        <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />

        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 bg-[#24150F] text-[#F7F3EC] border border-[#B58A4A] px-4 py-3 text-xs font-medium shadow-xl pointer-events-none"
          >
            {toastMsg}
          </div>
        )}
      </div>
    </MapsProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
