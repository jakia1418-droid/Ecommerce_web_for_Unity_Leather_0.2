import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Heart,
  Info,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type { AppRoute, Product, ProductColor } from '../types';
import { formatBdt } from '../data/catalog';
import { SafeImage } from '../components/SafeImage';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  recentlyViewedIds: string[];
  wishlistIds: string[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, size: number, color: ProductColor, quantity: number) => void;
  onBuyNow: (product: Product, size: number, color: ProductColor, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenSizeGuide: () => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts,
  recentlyViewedIds,
  wishlistIds,
  onNavigate,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onOpenSizeGuide,
  onQuickView,
  onQuickAdd,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(product.sizes[0] || 41);
  const [selectedColor, setSelectedColor] = useState<ProductColor>(product.colors[0]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedSize(product.sizes[Math.min(2, product.sizes.length - 1)] || product.sizes[0]);
    setSelectedColor(product.colors[0]);
    setQuantity(1);
  }, [product]);

  const isWishlisted = wishlistIds.includes(product.id);
  const hasDiscount =
    typeof product.originalPriceBdt === 'number' &&
    product.originalPriceBdt > product.priceBdt;

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .concat(allProducts.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId))
    .slice(0, 4);

  const recentlyViewed = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4);

  const stockForSize = product.sizeStock?.[selectedSize] ?? 0;

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#382318]/75 mb-6 flex-wrap">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="hover:text-[#24150F]"
        >
          Home
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <button
          type="button"
          onClick={() => onNavigate({ name: 'shop', category: product.categoryId })}
          className="hover:text-[#24150F]"
        >
          {product.categoryLabel}
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#24150F] font-medium">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] bg-white border border-[#E9DFD1] overflow-hidden">
            <SafeImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] border overflow-hidden bg-white ${
                    activeImageIdx === idx
                      ? 'border-[#24150F] ring-1 ring-[#24150F]'
                      : 'border-[#E9DFD1] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 bg-white border border-[#E9DFD1] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#B58A4A] uppercase tracking-wider font-semibold">
              <span>{product.categoryLabel}</span>
              <span className="font-mono text-[#382318]/70">{product.sku}</span>
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-semibold text-[#24150F] leading-tight">
              {product.name}
            </h1>
            <div className="mt-1 text-xs text-[#382318]/75">
              {product.sourcingModel} · {product.stockStatus}
            </div>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-bold text-[#24150F]">
                {formatBdt(product.priceBdt)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#382318]/55 line-through">
                  {formatBdt(product.originalPriceBdt!)}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-[#382318] leading-relaxed">{product.shortDescription}</p>

          {/* Colors */}
          <div>
            <div className="text-xs font-semibold text-[#24150F]">
              Leather Finish:{' '}
              <span className="font-normal text-[#382318]">{selectedColor.name}</span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              {product.colors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  aria-label={`Select ${color.name}`}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    selectedColor.name === color.name
                      ? 'border-[#B58A4A] scale-110'
                      : 'border-[#E9DFD1]'
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#24150F]">
                EU Size{' '}
                <span className="font-normal text-[#382318]/70 tabular-nums">
                  ({stockForSize > 0 ? `${stockForSize} pairs at showroom` : 'Confirm at store'})
                </span>
              </span>
              <button
                type="button"
                onClick={onOpenSizeGuide}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B58A4A] hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] h-10 px-3 text-xs font-semibold border tabular-nums transition-colors ${
                    selectedSize === size
                      ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                      : 'bg-[#F7F3EC]/50 text-[#24150F] border-[#E9DFD1] hover:border-[#24150F]'
                  }`}
                >
                  EU {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2 border-t border-[#E9DFD1]">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#E9DFD1] bg-[#F7F3EC]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-11 flex items-center justify-center text-[#24150F] hover:bg-[#E9DFD1]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-10 h-11 flex items-center justify-center text-[#24150F] hover:bg-[#E9DFD1]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onAddToCart(product, selectedSize, selectedColor, quantity)}
                className="flex-1 h-11 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318] transition-colors inline-flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#B58A4A]" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`w-11 h-11 border flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'bg-[#24150F] border-[#24150F] text-[#B58A4A]'
                    : 'border-[#E9DFD1] text-[#24150F] hover:border-[#24150F]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#B58A4A]' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onBuyNow(product, selectedSize, selectedColor, quantity)}
              className="w-full h-11 bg-[#B58A4A] text-[#24150F] text-xs font-bold uppercase tracking-wider hover:bg-[#c89d5d] transition-colors"
            >
              Buy Now — Cash on Delivery Available
            </button>
          </div>

          {/* Trust Notes */}
          <div className="pt-4 border-t border-[#E9DFD1] space-y-2.5 text-xs text-[#382318]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#B58A4A] shrink-0 mt-0.5" />
              <span>
                Barishal Home Delivery (৳ 70) · Nationwide Bangladesh Courier (৳ 130) · Free pickup at Nahar Market.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <RefreshCw className="w-4 h-4 text-[#B58A4A] shrink-0 mt-0.5" />
              <span>7-day unworn size exchange guarantee across all Unity Leather footwear.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#B58A4A] shrink-0 mt-0.5" />
              <span>Call 01721700847 for showroom sizing confirmation before dispatch.</span>
            </div>
          </div>

          {/* Specifications */}
          <div className="pt-4 border-t border-[#E9DFD1]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#24150F] mb-3">
              Footwear Specifications
            </h2>
            <dl className="divide-y divide-[#E9DFD1] text-xs">
              {product.specifications.map((spec) => (
                <div key={spec.label} className="py-2 flex justify-between gap-4">
                  <dt className="text-[#382318]/75">{spec.label}</dt>
                  <dd className="font-medium text-[#24150F] text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Footwear */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[#E9DFD1]">
          <h2 className="font-display text-2xl font-semibold text-[#24150F] mb-6">
            Complementary Styles
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isWishlisted={wishlistIds.includes(p.id)}
                onOpenProduct={(id) => onNavigate({ name: 'product', productId: id })}
                onQuickView={onQuickView}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-12 pt-10 border-t border-[#E9DFD1]">
          <h2 className="font-display text-2xl font-semibold text-[#24150F] mb-6">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {recentlyViewed.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isWishlisted={wishlistIds.includes(p.id)}
                onOpenProduct={(id) => onNavigate({ name: 'product', productId: id })}
                onQuickView={onQuickView}
                onToggleWishlist={onToggleWishlist}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
