import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  AppRoute,
  CartItem,
  Coupon,
  DeliveryOption,
  OrderRecord,
  PaymentMethod,
  StoreSettings,
} from '../types';
import { BD_DISTRICTS, formatBdt } from '../data/catalog';
import { SafeImage } from '../components/SafeImage';

interface CartPageProps {
  items: CartItem[];
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  settings: StoreSettings;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  items,
  coupons,
  appliedCoupon,
  settings,
  onApplyCoupon,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) => {
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponMessage, setCouponMessage] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.priceBdt * item.quantity, 0);
  const discount =
    appliedCoupon && subtotal >= appliedCoupon.minOrderBdt
      ? Math.round((subtotal * appliedCoupon.discountPercent) / 100)
      : 0;
  const totalAfterDiscount = Math.max(0, subtotal - discount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      onApplyCoupon(null);
      setCouponMessage('');
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setCouponMessage('Coupon code not recognized or inactive.');
      return;
    }
    if (subtotal < found.minOrderBdt) {
      setCouponMessage(
        `Minimum order of ${formatBdt(found.minOrderBdt)} required for ${found.code}.`
      );
      return;
    }
    onApplyCoupon(found);
    setCouponMessage(`${found.code} applied (${found.discountPercent}% off).`);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24150F]">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-sm text-[#382318]/80">
          Browse Unity Leather formal oxfords, loafers, casual derbies, Chelsea boots, and sandals.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'shop', category: 'all' })}
          className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318]"
        >
          Shop All Footwear
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="pb-5 border-b border-[#E9DFD1] flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24150F]">
          Shopping Cart
        </h1>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'shop', category: 'all' })}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#24150F] hover:text-[#B58A4A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Continue Shopping</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.key}
              className="bg-white border border-[#E9DFD1] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <div className="w-24 h-20 bg-[#F7F3EC] shrink-0 overflow-hidden">
                <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                  {item.categoryLabel}
                </div>
                <h2 className="font-display text-xl font-semibold text-[#24150F] truncate">
                  {item.name}
                </h2>
                <div className="mt-1 text-xs text-[#382318]/80">
                  EU Size {item.size} · {item.color.name}
                </div>
              </div>
              <div className="flex items-center gap-4 w-full sm:w-auto justify-between">
                <div className="inline-flex items-center border border-[#E9DFD1] bg-[#F7F3EC]">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, -1)}
                    aria-label="Decrease quantity"
                    className="w-8 h-8 flex items-center justify-center text-[#24150F]"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="px-3 text-xs font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, 1)}
                    aria-label="Increase quantity"
                    className="w-8 h-8 flex items-center justify-center text-[#24150F]"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-sm font-bold text-[#24150F] tabular-nums min-w-[84px] text-right">
                  {formatBdt(item.priceBdt * item.quantity)}
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.key)}
                  aria-label="Remove item"
                  className="p-2 text-[#382318]/50 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-white border border-[#E9DFD1] p-6 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#24150F] pb-3 border-b border-[#E9DFD1]">
            Order Summary
          </h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F]">
              Promo / Coupon Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#B58A4A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try UNITY10"
                  className="w-full pl-8 pr-3 py-2 bg-[#F7F3EC] border border-[#E9DFD1] text-xs font-mono uppercase text-[#24150F]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
              >
                Apply
              </button>
            </div>
            {couponMessage && <p className="text-[11px] text-[#382318]">{couponMessage}</p>}
          </form>

          <div className="space-y-2.5 text-sm border-t border-[#E9DFD1] pt-4 tabular-nums">
            <div className="flex justify-between text-[#382318]">
              <span>Subtotal</span>
              <span>{formatBdt(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#B58A4A] font-medium">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-{formatBdt(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#382318]/75">
              <span>Free Delivery Threshold</span>
              <span>{formatBdt(settings.freeDeliveryThreshold)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#24150F] pt-3 border-t border-[#E9DFD1]">
              <span>Estimated Total</span>
              <span>{formatBdt(totalAfterDiscount)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'checkout' })}
            className="w-full py-3.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] inline-flex items-center justify-center gap-2"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4 text-[#E5B82E]" />
          </button>
        </aside>
      </div>
    </div>
  );
};

interface CheckoutPageProps {
  items: CartItem[];
  appliedCoupon: Coupon | null;
  settings: StoreSettings;
  defaultProfile?: {
    name?: string;
    phone?: string;
    email?: string;
    district?: string;
  };
  renderAddressAutocomplete?: (props: {
    value: string;
    onChange: (val: string) => void;
    onSelectAddress: (info: { district?: string; area?: string; address: string }) => void;
  }) => React.ReactNode;
  onPlaceOrder: (payload: {
    customerName: string;
    phone: string;
    email?: string;
    district: string;
    area: string;
    address: string;
    notes?: string;
    deliveryOption: DeliveryOption;
    paymentMethod: PaymentMethod;
  }) => Promise<OrderRecord>;
  onNavigate: (route: AppRoute) => void;
}

const CHECKOUT_ENABLED = false;

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  appliedCoupon,
  settings,
  defaultProfile,
  renderAddressAutocomplete,
  onPlaceOrder,
  onNavigate,
}) => {
  const [customerName, setCustomerName] = useState(defaultProfile?.name || '');
  const [phone, setPhone] = useState(defaultProfile?.phone || '');
  const [email, setEmail] = useState(defaultProfile?.email || '');
  const [district, setDistrict] = useState(defaultProfile?.district || 'Barishal');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>(
    'Barishal City Home Delivery'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.enabledPayments[0] || 'Cash on Delivery'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.priceBdt * item.quantity, 0);
  const discount =
    appliedCoupon && subtotal >= appliedCoupon.minOrderBdt
      ? Math.round((subtotal * appliedCoupon.discountPercent) / 100)
      : 0;

  let deliveryFee = 0;
  if (deliveryOption === 'Barishal Showroom Pickup (Free)') {
    deliveryFee = 0;
  } else if (subtotal >= settings.freeDeliveryThreshold) {
    deliveryFee = 0;
  } else if (deliveryOption === 'Barishal City Home Delivery') {
    deliveryFee = settings.barishalDeliveryFee;
  } else {
    deliveryFee = settings.nationwideDeliveryFee;
  }

  const total = Math.max(0, subtotal - discount) + deliveryFee;

  if (!CHECKOUT_ENABLED) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-full bg-[#F7F3EC] border border-[#E9DFD1] flex items-center justify-center">
          <ShieldCheck className="w-7 h-7 text-[#B58A4A]" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58A4A]">
          Unity Leather
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24150F]">
          Online Checkout Is Temporarily Unavailable
        </h1>
        <p className="text-sm leading-relaxed text-[#382318]/80 max-w-lg mx-auto">
          We are preparing a secure ordering system. You can continue browsing the catalogue.
          Please contact our showroom to confirm product availability before making a purchase.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'shop', category: 'all' })}
            className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
          >
            Browse Catalogue
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'cart' })}
            className="px-6 py-3 border border-[#24150F] text-[#24150F] text-xs font-semibold uppercase tracking-wider"
          >
            Return to Cart
          </button>
        </div>
        <p className="text-xs text-[#382318]/70">
          Showroom: {settings.storePhone}
        </p>
      </div>
    );
  }

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 lg:py-16">
        <div className="bg-white border border-[#E9DFD1] p-7 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#24150F]">
            <CheckCircle2 className="w-8 h-8 text-[#B58A4A] shrink-0" />
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B58A4A] font-semibold">
                Order Received
              </div>
              <h1 className="font-display text-3xl font-semibold">
                Thank you, {confirmedOrder.customerName}
              </h1>
            </div>
          </div>

          <div className="p-4 bg-[#F7F3EC] border border-[#E9DFD1] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#382318]/75">Order Reference ID</div>
              <div className="font-mono text-lg font-bold text-[#24150F]">
                {confirmedOrder.id}
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs text-[#382318]/75">Payable Total</div>
              <div className="text-lg font-bold text-[#24150F]">
                {formatBdt(confirmedOrder.totalBdt)}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#382318] leading-relaxed">
            Our Nahar Market showroom team will confirm size availability and dispatch details via{' '}
            <span className="font-semibold tabular-nums">{confirmedOrder.phone}</span>. For urgent
            updates call <span className="font-semibold">{settings.storePhone}</span>.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'track-order', orderId: confirmedOrder.id })}
              className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'shop', category: 'all' })}
              className="px-6 py-3 border border-[#24150F] text-[#24150F] text-xs font-semibold uppercase tracking-wider"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#24150F]">
          No Items Ready for Checkout
        </h1>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'shop', category: 'all' })}
          className="px-6 py-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        district,
        area: area.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        deliveryOption,
        paymentMethod,
      });
      setConfirmedOrder(order);
    } catch (err: any) {
      setError(err?.message || 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24150F] pb-5 border-b border-[#E9DFD1]">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#24150F]">
            Customer & Delivery Details
          </h2>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Tariqul Islam"
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] tabular-nums focus:outline-none focus:border-[#24150F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
              Email Address (Optional for Updates)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
                District (64 Districts) *
              </label>
              <select
                value={district}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  setDistrict(nextDist);
                  if (nextDist !== 'Barishal' && deliveryOption === 'Barishal City Home Delivery') {
                    setDeliveryOption('Nationwide Bangladesh Courier');
                  }
                }}
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
              >
                {BD_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
                Area / Thana *
              </label>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Town Hall / Dhanmondi"
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
              />
            </div>
          </div>

          {renderAddressAutocomplete ? (
            renderAddressAutocomplete({
              value: address,
              onChange: setAddress,
              onSelectAddress: (info) => {
                if (info.district && BD_DISTRICTS.includes(info.district)) {
                  setDistrict(info.district);
                }
                if (info.area) setArea(info.area);
                setAddress(info.address);
              },
            })
          ) : (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
                Full Delivery Address *
              </label>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Floor, Landmark..."
                className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
              />
            </div>
          )}

          {/* Delivery Method */}
          <div className="space-y-2.5 pt-2 border-t border-[#E9DFD1]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#24150F]">
              Delivery Option
            </div>
            {(
              [
                {
                  id: 'Barishal Showroom Pickup (Free)' as DeliveryOption,
                  fee: 'Free',
                  desc: 'Collect directly from 5th Floor, Nahar Market, Town Hall, Barishal',
                },
                {
                  id: 'Barishal City Home Delivery' as DeliveryOption,
                  fee: formatBdt(settings.barishalDeliveryFee),
                  desc: 'Same-day / next-day rider delivery inside Barishal city',
                },
                {
                  id: 'Nationwide Bangladesh Courier' as DeliveryOption,
                  fee: formatBdt(settings.nationwideDeliveryFee),
                  desc: 'Doorstep or courier hub delivery across all 64 districts',
                },
              ]
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start justify-between gap-3 p-3.5 border cursor-pointer ${
                  deliveryOption === opt.id
                    ? 'border-[#24150F] bg-[#F7F3EC]'
                    : 'border-[#E9DFD1] hover:border-[#B58A4A]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="deliveryOption"
                    checked={deliveryOption === opt.id}
                    onChange={() => setDeliveryOption(opt.id)}
                    className="mt-1 accent-[#24150F]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#24150F]">{opt.id}</div>
                    <div className="text-xs text-[#382318]/75">{opt.desc}</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#24150F] tabular-nums shrink-0">
                  {opt.fee}
                </span>
              </label>
            ))}
          </div>

          {/* Payment Method */}
          <div className="space-y-2.5 pt-2 border-t border-[#E9DFD1]">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#24150F]">
              Payment Method
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {settings.enabledPayments.map((pm) => (
                <label
                  key={pm}
                  className={`flex items-center gap-2.5 p-3 border cursor-pointer text-xs font-semibold ${
                    paymentMethod === pm
                      ? 'border-[#24150F] bg-[#F7F3EC] text-[#24150F]'
                      : 'border-[#E9DFD1] text-[#382318]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === pm}
                    onChange={() => setPaymentMethod(pm)}
                    className="accent-[#24150F]"
                  />
                  <span>{pm}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#24150F] mb-1.5">
              Order Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred call time or fit instructions"
              className="w-full bg-[#F7F3EC] border border-[#E9DFD1] px-3.5 py-2.5 text-sm text-[#24150F]"
            />
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#24150F] pb-3 border-b border-[#E9DFD1]">
            Your Order ({items.reduce((s, i) => s + i.quantity, 0)} pairs)
          </h2>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.key} className="flex justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#24150F] truncate">{item.name}</div>
                  <div className="text-[#382318]/75">
                    EU {item.size} · {item.color.name} × {item.quantity}
                  </div>
                </div>
                <span className="font-semibold text-[#24150F] tabular-nums shrink-0">
                  {formatBdt(item.priceBdt * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E9DFD1] space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-[#382318]">
              <span>Subtotal</span>
              <span>{formatBdt(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#B58A4A] font-medium">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-{formatBdt(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#382318]">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? 'Free' : formatBdt(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#24150F] pt-3 border-t border-[#E9DFD1]">
              <span>Total</span>
              <span>{formatBdt(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Confirming Order...' : 'Place Order'}
          </button>

          <div className="flex items-center gap-2 text-[11px] text-[#382318]/75">
            <ShieldCheck className="w-4 h-4 text-[#B58A4A] shrink-0" />
            <span>
              Pay cash on delivery or confirm payment instructions with our Barishal desk.
            </span>
          </div>
        </aside>
      </form>
    </div>
  );
};
