import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import type { Product, ProductColor } from '../types';
import { formatBdt } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, size: number, color: ProductColor, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onViewFullDetails: (productId: string) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onViewFullDetails,
}) => {
  const [selectedSize, setSelectedSize] = useState<number>(41);
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(null);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[Math.min(2, product.sizes.length - 1)] || product.sizes[0]);
      setSelectedColor(product.colors[0]);
    }
  }, [product]);

  if (!product) return null;

  const activeColor = selectedColor || product.colors[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24150F]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
    >
      <div className="bg-[#F7F3EC] border border-[#E9DFD1] w-full max-w-3xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
        <div className="bg-white aspect-[4/3] md:aspect-auto md:h-full relative">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="md:hidden absolute top-3 right-3 w-9 h-9 bg-white/95 border border-[#E9DFD1] flex items-center justify-center text-[#24150F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#B58A4A] font-semibold">
                  {product.categoryLabel} · {product.sourcingModel}
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#24150F] leading-snug">
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="hidden md:flex w-9 h-9 items-center justify-center text-[#24150F] hover:bg-[#E9DFD1] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-xl font-bold text-[#24150F]">
                {formatBdt(product.priceBdt)}
              </span>
              {product.originalPriceBdt && product.originalPriceBdt > product.priceBdt && (
                <span className="text-sm text-[#382318]/55 line-through">
                  {formatBdt(product.originalPriceBdt)}
                </span>
              )}
            </div>

            <p className="mt-3 text-xs text-[#382318]/85 leading-relaxed">
              {product.shortDescription}
            </p>

            {/* Color selector */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#24150F]">
                Color: <span className="font-normal text-[#382318]">{activeColor.name}</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    title={color.name}
                    aria-label={`Select color ${color.name}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      activeColor.name === color.name
                        ? 'border-[#B58A4A] scale-110'
                        : 'border-[#E9DFD1]'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-[#24150F]">
                Select EU Size
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[44px] h-9 px-2.5 text-xs font-semibold border tabular-nums transition-colors ${
                      selectedSize === size
                        ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                        : 'bg-white text-[#24150F] border-[#E9DFD1] hover:border-[#24150F]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E9DFD1]">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedSize, activeColor, 1);
                  onClose();
                }}
                className="flex-1 py-3 px-4 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] transition-colors inline-flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#B58A4A]" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`w-11 h-11 flex items-center justify-center border transition-colors ${
                  isWishlisted
                    ? 'bg-[#24150F] border-[#24150F] text-[#B58A4A]'
                    : 'bg-white border-[#E9DFD1] text-[#24150F] hover:border-[#24150F]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B58A4A]' : ''}`} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewFullDetails(product.id);
              }}
              className="w-full py-2 text-xs font-semibold text-[#24150F] hover:text-[#B58A4A] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>View Full Specifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
