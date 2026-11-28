import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from 'lucide-react';
import type {
  AppRoute,
  CustomerProfile,
  OrderRecord,
  Product,
} from '../types';
import { BD_DISTRICTS, formatBdt } from '../data/catalog';
import { UnityLogo } from '../components/UnityLogo';
import { ProductCard } from '../components/ProductCard';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

interface AuthPageProps {
  initialMode?: 'login' | 'register' | 'forgot' | 'otp';
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister: (name: string, phone: string, email: string, password: string) => Promise<void>;
  onGoogleSignIn?: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  onLogin,
  onRegister,
  onGoogleSignIn,
  onNavigate,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'otp'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setMessage('');
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await onLogin(identifier.trim(), password);
      } else if (mode === 'register') {
        await onRegister(name.trim(), phone.trim(), email.trim(), password);
      } else if (mode === 'forgot') {
        setMessage('Password reset instructions can be requested via our Barishal desk at 01721700847.');
      } else {
        setMessage('Call or message 01721700847 for instant phone verification.');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify your details.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 lg:py-16">
      <div className="bg-white border border-[#E9DFD1] p-7 sm:p-9 space-y-6 shadow-sm">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <UnityLogo variant="crest" className="h-20 sm:h-24" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#24150F]">
            {mode === 'login'
              ? 'Customer Sign In'
              : mode === 'register'
              ? 'Create Customer Account'
              : 'Account Recovery'}
          </h1>
          <p className="text-xs text-[#382318]/80">
            Access saved delivery addresses, order history, and wishlist across devices.
          </p>
        </div>

        {onGoogleSignIn && (
          <div className="space-y-3">
            <div className="flex justify-center">
              <GoogleSignInButton
                onClick={async () => {
                  setError('');
                  setBusy(true);
                  try {
                    await onGoogleSignIn();
                  } catch (err: any) {
                    setError(err?.message || 'Google Sign-In did not complete.');
                  } finally {
                    setBusy(false);
                  }
                }}
                disabled={busy}
                className="w-full"
              />
            </div>
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#382318]/50">
              <span className="flex-1 h-px bg-[#E9DFD1]" />
              <span>or</span>
              <span className="flex-1 h-px bg-[#E9DFD1]" />
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
        )}
        {message && (
          <div className="p-3 bg-[#F7F3EC] border border-[#B58A4A] text-xs text-[#24150F]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          {mode === 'login' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                Email or Mobile Number *
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="email@example.com or 01XXXXXXXXX"
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {mode === 'forgot' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1">
                Registered Email or Phone
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] disabled:opacity-60"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Request Assistance'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E9DFD1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#382318]">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => setMode('register')}
                className="font-semibold text-[#24150F] underline"
              >
                Create new account
              </button>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="hover:underline"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="font-semibold text-[#24150F] underline"
            >
              Back to Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ name: 'shop', category: 'all' })}
            className="hover:underline"
          >
            Continue as guest
          </button>
        </div>
      </div>
    </div>
  );
};

interface AccountPageProps {
  initialTab?: 'profile' | 'orders' | 'addresses' | 'wishlist' | 'settings';
  isAuthenticated: boolean;
  profile: CustomerProfile;
  orders: OrderRecord[];
  products: Product[];
  wishlistIds: string[];
  onUpdateProfile: (profile: CustomerProfile) => Promise<void>;
  onSubmitReview: (payload: {
    orderId: string;
    productName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onQuickView: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  initialTab = 'profile',
  isAuthenticated,
  profile,
  orders,
  products,
  wishlistIds,
  onUpdateProfile,
  onSubmitReview,
  onLogout,
  onNavigate,
  onQuickView,
  onToggleWishlist,
  onQuickAdd,
}) => {
  const [tab, setTab] = useState(initialTab);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [district, setDistrict] = useState(profile.district || 'Barishal');
  const [savedMsg, setSavedMsg] = useState('');

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrDistrict, setAddrDistrict] = useState(profile.district || 'Barishal');
  const [addrArea, setAddrArea] = useState('');
  const [addrText, setAddrText] = useState('');

  const [reviewOrderId, setReviewOrderId] = useState('');
  const [reviewProduct, setReviewProduct] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setName(profile.name);
    setPhone(profile.phone);
    setDistrict(profile.district || 'Barishal');
  }, [profile]);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="pb-6 border-b border-[#E9DFD1] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
            Unity Leather Customer Portal
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#24150F]">
            {isAuthenticated ? `Welcome, ${profile.name}` : 'Guest Account & Wishlist'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'auth', mode: 'login' })}
              className="px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
            >
              Sign In / Register
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#24150F] text-xs font-semibold uppercase tracking-wider text-[#24150F] hover:bg-[#E9DFD1]/50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav className="lg:col-span-3 bg-white border border-[#E9DFD1] p-2 space-y-1">
          {[
            { id: 'profile' as const, label: 'Profile', icon: User },
            { id: 'orders' as const, label: `Orders (${orders.length})`, icon: Package },
            { id: 'addresses' as const, label: 'Saved Addresses', icon: MapPin },
            { id: 'wishlist' as const, label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-[#24150F] text-[#F7F3EC]'
                    : 'text-[#24150F] hover:bg-[#F7F3EC]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#B58A4A]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-9">
          {tab === 'profile' && (
            <div className="bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Profile Details
              </h2>
              {savedMsg && (
                <div className="p-3 bg-[#F7F3EC] border border-[#B58A4A] text-xs text-[#24150F] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#B58A4A]" />
                  <span>{savedMsg}</span>
                </div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onUpdateProfile({ ...profile, name, phone, district });
                  setSavedMsg('Profile saved.');
                }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#24150F] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#24150F] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#24150F] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="w-full bg-[#E9DFD1]/40 border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#382318]/75"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#24150F] mb-1">
                    Default District
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                  Order History
                </h2>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#382318]/80">
                    No orders recorded under this account yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 border border-[#E9DFD1] bg-[#F7F3EC]/50 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-mono text-sm font-bold text-[#24150F]">
                            {ord.id}
                          </div>
                          <div className="text-xs text-[#382318]/75">
                            {ord.createdAt} · {ord.items.length} item(s) · {ord.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-[#24150F] tabular-nums">
                            {formatBdt(ord.totalBdt)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ name: 'track-order', orderId: ord.id })
                            }
                            className="px-3 py-1.5 border border-[#24150F] text-xs font-semibold"
                          >
                            Track
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {deliveredOrders.length > 0 && (
                <div className="bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#B58A4A]" />
                    <h3 className="font-display text-xl font-semibold text-[#24150F]">
                      Submit a Verified Review
                    </h3>
                  </div>
                  {reviewMsg && (
                    <div className="p-3 bg-[#F7F3EC] border border-[#B58A4A] text-xs">
                      {reviewMsg}
                    </div>
                  )}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!reviewOrderId || !reviewComment.trim()) return;
                      await onSubmitReview({
                        orderId: reviewOrderId,
                        productName: reviewProduct || 'Unity Leather Footwear',
                        rating: reviewRating,
                        comment: reviewComment.trim(),
                      });
                      setReviewComment('');
                      setReviewMsg('Review submitted for admin verification.');
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        required
                        value={reviewOrderId}
                        onChange={(e) => setReviewOrderId(e.target.value)}
                        className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                      >
                        <option value="">Select Delivered Order</option>
                        {deliveredOrders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.id}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={reviewProduct}
                        onChange={(e) => setReviewProduct(e.target.value)}
                        placeholder="Product name"
                        className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                      />
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} Stars
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share how the leather fit and finish feel..."
                      className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                    >
                      Submit Verified Review
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Saved Delivery Addresses
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.savedAddresses.map((addr) => (
                  <div key={addr.id} className="p-4 border border-[#E9DFD1] bg-[#F7F3EC]/50 space-y-1">
                    <div className="text-xs font-bold uppercase text-[#B58A4A]">{addr.label}</div>
                    <div className="text-sm font-semibold text-[#24150F]">
                      {addr.area}, {addr.district}
                    </div>
                    <div className="text-xs text-[#382318]/80">{addr.address}</div>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const next = [
                    ...profile.savedAddresses,
                    {
                      id: `addr-${Date.now()}`,
                      label: addrLabel,
                      district: addrDistrict,
                      area: addrArea,
                      address: addrText,
                      isDefault: profile.savedAddresses.length === 0,
                    },
                  ];
                  await onUpdateProfile({ ...profile, savedAddresses: next });
                  setAddrArea('');
                  setAddrText('');
                }}
                className="pt-4 border-t border-[#E9DFD1] grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                />
                <select
                  value={addrDistrict}
                  onChange={(e) => setAddrDistrict(e.target.value)}
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                >
                  {BD_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={addrArea}
                  onChange={(e) => setAddrArea(e.target.value)}
                  placeholder="Area / Thana"
                  className="bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={addrText}
                  onChange={(e) => setAddrText(e.target.value)}
                  placeholder="Full Street Address"
                  className="sm:col-span-2 bg-[#F7F3EC] border border-[#E9DFD1] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24150F]">
                Saved Wishlist ({wishlistProducts.length})
              </h2>
              {wishlistProducts.length === 0 ? (
                <div className="bg-white border border-[#E9DFD1] p-10 text-center space-y-3">
                  <p className="text-sm text-[#382318]/80">
                    No pairs saved to your wishlist yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'shop', category: 'all' })}
                    className="px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {wishlistProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      isWishlisted
                      onOpenProduct={(id) => onNavigate({ name: 'product', productId: id })}
                      onQuickView={onQuickView}
                      onToggleWishlist={onToggleWishlist}
                      onQuickAdd={onQuickAdd}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
