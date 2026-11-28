import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { AppRoute, CartItem } from '../types';
import { formatBdt } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) => {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.priceBdt * item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      <div
        className="fixed inset-0 bg-[#24150F]/60 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-[#F7F3EC] h-full flex flex-col border-l border-[#E9DFD1] shadow-2xl">
        <div className="px-5 py-4 bg-[#24150F] text-[#F7F3EC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#E5B82E]" />
            <h2 className="font-display text-xl font-semibold">Shopping Cart</h2>
            <span className="text-xs text-[#E9DFD1]/80 tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 flex items-center justify-center text-[#F7F3EC] hover:bg-[#382318]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-14 h-14 bg-[#E9DFD1]/70 flex items-center justify-center text-[#24150F]">
                <ShoppingBag className="w-6 h-6 text-[#B58A4A]" />
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-[#24150F]">
                  Your cart is empty
                </p>
                <p className="mt-1 text-xs text-[#382318]/75 max-w-xs">
                  Explore Unity Leather formal shoes, loafers, Chelsea boots, and sandals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'shop', category: 'all' });
                }}
                className="px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318]"
              >
                Browse Footwear
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="bg-white border border-[#E9DFD1] p-3 flex gap-3.5 items-start"
              >
                <div className="w-20 h-16 bg-[#F7F3EC] shrink-0 overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                    {item.categoryLabel}
                  </div>
                  <h3 className="text-sm font-semibold text-[#24150F] truncate">
                    {item.name}
                  </h3>
                  <div className="mt-0.5 text-xs text-[#382318]/75">
                    Size EU {item.size} · {item.color.name}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-[#E9DFD1] bg-[#F7F3EC]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, -1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#24150F] hover:bg-[#E9DFD1]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums text-[#24150F]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#24150F] hover:bg-[#E9DFD1]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#24150F] tabular-nums">
                      {formatBdt(item.priceBdt * item.quantity)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.key)}
                  aria-label={`Remove ${item.name}`}
                  className="p-1.5 text-[#382318]/50 hover:text-red-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E9DFD1] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#382318]">Subtotal</span>
              <span className="font-bold text-base text-[#24150F] tabular-nums">
                {formatBdt(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#382318]/75">
              Cash on Delivery across Bangladesh · Free pickup at Nahar Market, Barishal.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'cart' });
                }}
                className="py-2.5 px-3 border border-[#24150F] text-[#24150F] text-xs font-semibold uppercase tracking-wider hover:bg-[#F7F3EC]"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'checkout' });
                }}
                className="py-2.5 px-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] inline-flex items-center justify-center gap-1.5"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#E5B82E]" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
