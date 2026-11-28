import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { AppRoute, CategoryInfo, ExistingCategoryId, Product } from '../types';
import { formatBdt } from '../data/catalog';
import { ProductCard } from '../components/ProductCard';

interface ShopPageProps {
  products: Product[];
  categories: CategoryInfo[];
  initialCategory?: ExistingCategoryId | 'new-arrivals' | 'all';
  initialQuery?: string;
  wishlistIds: string[];
  onNavigate: (route: AppRoute) => void;
  onQuickView: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

interface FilterState {
  category: ExistingCategoryId | 'new-arrivals' | 'all';
  minPrice: number;
  maxPrice: number;
  size: number | null;
  color: string | null;
  onlyDiscounted: boolean;
  onlyConfirmable: boolean;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  products,
  categories,
  initialCategory = 'all',
  initialQuery = '',
  wishlistIds,
  onNavigate,
  onQuickView,
  onToggleWishlist,
  onQuickAdd,
}) => {
  const [draftFilters, setDraftFilters] = useState<FilterState>({
    category: initialCategory,
    minPrice: 500,
    maxPrice: 7000,
    size: null,
    color: null,
    onlyDiscounted: false,
    onlyConfirmable: false,
  });

  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    category: initialCategory,
    minPrice: 500,
    maxPrice: 7000,
    size: null,
    color: null,
    onlyDiscounted: false,
    onlyConfirmable: false,
  });

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    setDraftFilters((prev) => ({ ...prev, category: initialCategory }));
    setAppliedFilters((prev) => ({ ...prev, category: initialCategory }));
    setPage(1);
  }, [initialCategory]);

  useEffect(() => {
    setSearchQuery(initialQuery);
    setPage(1);
  }, [initialQuery]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      p.colors.forEach((c) => {
        if (!map.has(c.name)) map.set(c.name, c.hex);
      });
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (appliedFilters.category === 'new-arrivals') {
        if (!p.isNewArrival) return false;
      } else if (appliedFilters.category !== 'all') {
        if (p.categoryId !== appliedFilters.category) return false;
      }

      if (p.priceBdt < appliedFilters.minPrice || p.priceBdt > appliedFilters.maxPrice) {
        return false;
      }
      if (appliedFilters.size && !p.sizes.includes(appliedFilters.size)) {
        return false;
      }
      if (appliedFilters.color && !p.colors.some((c) => c.name === appliedFilters.color)) {
        return false;
      }
      if (
        appliedFilters.onlyDiscounted &&
        !(p.originalPriceBdt && p.originalPriceBdt > p.priceBdt)
      ) {
        return false;
      }
      if (appliedFilters.onlyConfirmable && p.stockStatus !== 'Sample — Confirm at Store') {
        return false;
      }

      if (q) {
        const hay = `${p.name} ${p.sku} ${p.categoryLabel} ${p.sourcingModel} ${p.shortDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.priceBdt - b.priceBdt);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.priceBdt - a.priceBdt);
    }
    if (sortBy === 'discount') {
      return [...list].sort((a, b) => {
        const da = a.originalPriceBdt ? a.originalPriceBdt - a.priceBdt : 0;
        const db = b.originalPriceBdt ? b.originalPriceBdt - b.priceBdt : 0;
        return db - da;
      });
    }
    return list;
  }, [products, appliedFilters, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const paginatedProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);

  const activeCategoryName =
    appliedFilters.category === 'all'
      ? 'All Footwear'
      : appliedFilters.category === 'new-arrivals'
      ? 'Latest Collections'
      : categories.find((c) => c.id === appliedFilters.category)?.name || 'Footwear Catalog';

  const applyDraft = () => {
    setAppliedFilters(draftFilters);
    setPage(1);
    setMobileFiltersOpen(false);
  };

  const clearAll = () => {
    const reset: FilterState = {
      category: 'all',
      minPrice: 500,
      maxPrice: 7000,
      size: null,
      color: null,
      onlyDiscounted: false,
      onlyConfirmable: false,
    };
    setDraftFilters(reset);
    setAppliedFilters(reset);
    setSearchQuery('');
    setPage(1);
  };

  const renderFilterControls = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#24150F] mb-3">
          Categories
        </h3>
        <div className="space-y-1.5">
          {[
            { id: 'all' as const, label: 'All Footwear' },
            { id: 'new-arrivals' as const, label: 'Latest Collections' },
            ...categories.filter((c) => c.active).map((c) => ({ id: c.id, label: c.name })),
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setDraftFilters((p) => ({ ...p, category: cat.id }));
                setAppliedFilters((p) => ({ ...p, category: cat.id }));
                setPage(1);
              }}
              className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
                draftFilters.category === cat.id
                  ? 'bg-[#24150F] text-[#F7F3EC]'
                  : 'text-[#382318] hover:bg-[#E9DFD1]/60'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#24150F] mb-3">
          Price Range (BDT)
        </h3>
        <div className="space-y-2 text-xs tabular-nums text-[#382318]">
          <div className="flex items-center justify-between">
            <span>Min: {formatBdt(draftFilters.minPrice)}</span>
            <span>Max: {formatBdt(draftFilters.maxPrice)}</span>
          </div>
          <input
            type="range"
            min={500}
            max={7000}
            step={250}
            value={draftFilters.maxPrice}
            onChange={(e) =>
              setDraftFilters((p) => ({ ...p, maxPrice: Number(e.target.value) }))
            }
            className="w-full accent-[#24150F]"
          />
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#24150F] mb-3">
          EU Size
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[39, 40, 41, 42, 43, 44, 45].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() =>
                setDraftFilters((p) => ({ ...p, size: p.size === sz ? null : sz }))
              }
              className={`w-10 h-9 text-xs font-semibold border tabular-nums ${
                draftFilters.size === sz
                  ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                  : 'bg-white text-[#24150F] border-[#E9DFD1]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#24150F] mb-3">
          Leather Finish
        </h3>
        <div className="space-y-1.5">
          {allColors.map((col) => (
            <button
              key={col.name}
              type="button"
              onClick={() =>
                setDraftFilters((p) => ({
                  ...p,
                  color: p.color === col.name ? null : col.name,
                }))
              }
              className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 text-xs border transition-colors ${
                draftFilters.color === col.name
                  ? 'border-[#24150F] bg-white font-semibold'
                  : 'border-transparent hover:bg-white/60'
              }`}
            >
              <span
                className="w-4 h-4 rounded-full border border-[#24150F]/20 shrink-0"
                style={{ backgroundColor: col.hex }}
              />
              <span className="truncate">{col.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 text-xs text-[#382318]">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.onlyDiscounted}
            onChange={(e) =>
              setDraftFilters((p) => ({ ...p, onlyDiscounted: e.target.checked }))
            }
            className="accent-[#24150F]"
          />
          <span>Seasonal Offer Items Only</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={draftFilters.onlyConfirmable}
            onChange={(e) =>
              setDraftFilters((p) => ({ ...p, onlyConfirmable: e.target.checked }))
            }
            className="accent-[#24150F]"
          />
          <span>Showroom Confirmable Stock</span>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#E9DFD1]">
        <button
          type="button"
          onClick={applyDraft}
          className="py-2.5 px-3 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider hover:bg-[#382318]"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={clearAll}
          className="py-2.5 px-3 border border-[#24150F] text-[#24150F] text-xs font-semibold uppercase tracking-wider hover:bg-white"
        >
          Reset
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Header Banner */}
      <div className="pb-6 border-b border-[#E9DFD1] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="text-xs text-[#382318]/70 hover:text-[#24150F]"
          >
            Home / Catalog
          </button>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#24150F]">
            {activeCategoryName}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#382318]/80 tabular-nums">
            Showing {filteredProducts.length} leather footwear styles from Barishal showroom & partner lines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-[#382318]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by name or SKU..."
              aria-label="Search catalog"
              className="pl-9 pr-4 py-2 bg-white border border-[#E9DFD1] text-xs sm:text-sm text-[#24150F] w-full sm:w-56 focus:outline-none focus:border-[#24150F]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="px-3 py-2 bg-white border border-[#E9DFD1] text-xs sm:text-sm text-[#24150F] focus:outline-none focus:border-[#24150F]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Savings</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3 bg-[#F7F3EC] border border-[#E9DFD1] p-5 h-fit">
          {renderFilterControls()}
        </aside>

        <div className="lg:col-span-9">
          {paginatedProducts.length === 0 ? (
            <div className="bg-white border border-[#E9DFD1] p-12 text-center space-y-3">
              <p className="font-display text-2xl font-semibold text-[#24150F]">
                No matching footwear found
              </p>
              <p className="text-xs text-[#382318]/80">
                Try clearing your size, price, or search filters to view the full Unity Leather collection.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="px-5 py-2.5 bg-[#24150F] text-[#F7F3EC] text-xs font-semibold uppercase tracking-wider"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlistIds.includes(product.id)}
                  onOpenProduct={(id) => onNavigate({ name: 'product', productId: id })}
                  onQuickView={onQuickView}
                  onToggleWishlist={onToggleWishlist}
                  onQuickAdd={onQuickAdd}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-9 h-9 text-xs font-semibold border tabular-nums ${
                      page === pNum
                        ? 'bg-[#24150F] text-[#F7F3EC] border-[#24150F]'
                        : 'bg-white text-[#24150F] border-[#E9DFD1] hover:border-[#24150F]'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#24150F]/60"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#F7F3EC] h-full overflow-y-auto p-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9DFD1] mb-4">
              <h2 className="font-display text-xl font-semibold text-[#24150F]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-9 h-9 flex items-center justify-center text-[#24150F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterControls()}
          </div>
        </div>
      )}
    </div>
  );
};
