import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import type { AppRoute, StoreSettings } from '../types';
import { BUSINESS_INFO } from '../data/catalog';
import { UnityLogo } from './UnityLogo';

interface HeaderProps {
  currentRoute: AppRoute;
  settings: StoreSettings;
  cartCount: number;
  wishlistCount: number;
  isAuthenticated: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  settings,
  cartCount,
  wishlistCount,
  isAuthenticated,
  onNavigate,
  onOpenCart,
}) => {
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const categoryNavItems: {
    label: string;
    route: AppRoute;
    isActive: boolean;
  }[] = [
    {
      label: 'SANDAL',
      route: { name: 'shop', category: 'leather-sandals' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'leather-sandals',
    },
    {
      label: 'TASSEL LOAFER',
      route: { name: 'shop', category: 'tassel-loafers' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'tassel-loafers',
    },
    {
      label: 'LOAFER',
      route: { name: 'shop', category: 'loafers' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'loafers',
    },
    {
      label: 'FORMAL SHOES',
      route: { name: 'shop', category: 'formal-shoes' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'formal-shoes',
    },
    {
      label: 'CASUAL SHOES',
      route: { name: 'shop', category: 'casual-shoes' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'casual-shoes',
    },
    {
      label: 'BOOT',
      route: { name: 'shop', category: 'chelsea-boots' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'chelsea-boots',
    },
    {
      label: 'SLIPPERS',
      route: { name: 'shop', category: 'leather-slippers' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'leather-slippers',
    },
    {
      label: 'OTHER FOOTWEAR',
      route: { name: 'shop', category: 'other-footwear' },
      isActive: currentRoute.name === 'shop' && currentRoute.category === 'other-footwear',
    },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ name: 'shop', category: 'all', query: searchTerm.trim() });
    setMobileSearchOpen(false);
  };

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
    setAccountMenuOpen(false);
  };

  return (
    <>
      {/* 1. Gold Promotional Announcement Bar */}
      {settings.announcementEnabled && !announcementDismissed && (
        <div className="bg-[#E5B82E] text-[#24150F] h-8 px-4 flex items-center justify-center relative text-[11px] sm:text-xs font-medium border-b border-[#B58A4A]/40">
          <p className="truncate text-center px-8">{settings.announcementText}</p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-[#24150F]/75 hover:text-[#24150F]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Main Dark Espresso Header + White Category Sub-Nav */}
      <header className="sticky top-0 z-40 shadow-[0_2px_12px_rgba(36,21,15,0.12)]">
        <div className="bg-[#24150F] text-[#F7F3EC]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[68px] flex items-center justify-between gap-4">
            {/* Left Cluster: Find Store | Customer Care + Phone + ALL PRODUCTS */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center text-[#F7F3EC] hover:bg-[#382318]"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="hidden lg:flex items-center gap-3.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'contact' })}
                  className="inline-flex items-center gap-1.5 text-[#F7F3EC]/90 hover:text-[#E5B82E] transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#E5B82E]" />
                  <span>Find Store</span>
                </button>
                <span className="h-4 w-px bg-[#F7F3EC]/25" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'contact' })}
                  className="inline-flex items-center gap-1.5 text-left text-[#F7F3EC]/90 hover:text-[#E5B82E] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#E5B82E] shrink-0" />
                  <span className="leading-tight">
                    <span className="block text-[10px] text-[#E9DFD1]/75">Customer Care</span>
                    <span className="block font-medium tabular-nums">{settings.storePhone}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'shop', category: 'all' })}
                  className="ml-1 text-xs font-bold uppercase tracking-wider text-[#E5B82E] hover:text-white transition-colors whitespace-nowrap"
                >
                  ALL PRODUCTS
                </button>
              </div>
            </div>

            {/* Center: Unity Leather Shield + Gold Wordmark */}
            <button
              type="button"
              onClick={() => handleNavClick({ name: 'home' })}
              className="text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B82E] shrink-0"
              aria-label="Unity Leather Home"
            >
              <UnityLogo variant="headerDark" />
            </button>

            {/* Right Cluster: Pill Search Bar + Cart + Wishlist + Account */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <form
                onSubmit={handleSearchSubmit}
                className="hidden md:flex items-center bg-white text-[#24150F] rounded-full px-3.5 h-9 w-52 xl:w-64 shadow-inner focus-within:ring-2 focus-within:ring-[#E5B82E]"
              >
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="text-[#382318]/60 hover:text-[#24150F] mr-2 shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-xs sm:text-sm text-[#24150F] placeholder:text-[#382318]/50 focus:outline-none"
                />
              </form>

              <button
                type="button"
                onClick={() => setMobileSearchOpen((p) => !p)}
                aria-label="Search"
                className="md:hidden w-9 h-9 flex items-center justify-center text-[#F7F3EC] hover:bg-[#382318] rounded-full"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Shopping Cart (${cartCount} items)`}
                className="relative w-9 h-9 flex items-center justify-center text-[#F7F3EC] hover:text-[#E5B82E] transition-colors"
              >
                <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E5B82E] text-[#24150F] text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNavClick({ name: 'account', tab: 'wishlist' })}
                aria-label={`Wishlist (${wishlistCount})`}
                className="hidden sm:flex relative w-9 h-9 items-center justify-center text-[#F7F3EC] hover:text-[#E5B82E] transition-colors"
              >
                <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B58A4A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-1 h-9 px-2 text-xs font-medium text-[#F7F3EC] hover:text-[#E5B82E] transition-colors whitespace-nowrap"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isAuthenticated ? 'My Account' : 'Account'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white text-[#24150F] border border-[#E9DFD1] shadow-xl py-1.5 z-50">
                    {isAuthenticated ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleNavClick({ name: 'account', tab: 'profile' })}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                        >
                          Profile & Saved Addresses
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavClick({ name: 'account', tab: 'orders' })}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                        >
                          Order History
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleNavClick({ name: 'auth', mode: 'login' })}
                          className="w-full text-left px-4 py-2 text-xs font-semibold hover:bg-[#F7F3EC]"
                        >
                          Customer Sign In
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavClick({ name: 'auth', mode: 'register' })}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                        >
                          Create Account
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNavClick({ name: 'track-order' })}
                      className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                    >
                      Track Order
                    </button>
                    <div className="my-1 border-t border-[#E9DFD1]" />
                    <button
                      type="button"
                      onClick={() => handleNavClick({ name: 'admin', tab: 'overview' })}
                      className="w-full text-left px-4 py-2 text-xs font-semibold text-[#382318] hover:bg-[#F7F3EC]"
                    >
                      Admin Console
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-[#E9DFD1] bg-[#F7F3EC] px-4 py-2.5">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search Unity Leather shoes..."
                autoFocus
                className="flex-1 bg-white border border-[#E9DFD1] rounded-full px-4 py-2 text-sm text-[#24150F]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#24150F] text-[#F7F3EC] rounded-full text-xs font-semibold uppercase"
              >
                Go
              </button>
            </form>
          </div>
        )}

        {/* 3. Centered White Category Navigation Strip */}
        <div className="hidden lg:block bg-white border-b border-[#E9DFD1]">
          <nav
            className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-center gap-6"
            aria-label="Category Navigation"
          >
            {categoryNavItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.route)}
                className={`text-[11px] font-semibold tracking-wider whitespace-nowrap shrink-0 h-10 border-b-2 transition-colors ${
                  item.isActive
                    ? 'text-[#B58A4A] border-[#B58A4A]'
                    : 'text-[#24150F] border-transparent hover:text-[#B58A4A]'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((m) => !m)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-[#24150F] hover:text-[#B58A4A] whitespace-nowrap h-10"
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreMenuOpen && (
                <div className="absolute right-0 mt-0 w-52 bg-white border border-[#E9DFD1] shadow-xl py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'shop', category: 'all' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC] font-medium"
                  >
                    Shop All Products
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'shop', category: 'new-arrivals' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    New Arrivals
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'track-order' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    Track Order
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'about' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    About Unity Leather
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'contact' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    Barishal Showroom & Contact
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'faq' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    FAQ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick({ name: 'delivery-policy' })}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-[#F7F3EC]"
                  >
                    Delivery & Exchange Policies
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div
            className="fixed inset-0 bg-[#24150F]/65"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#F7F3EC] h-full overflow-y-auto p-5 flex flex-col justify-between border-r border-[#E9DFD1]">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E9DFD1]">
                <UnityLogo variant="header" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-9 h-9 flex items-center justify-center text-[#24150F]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-5 space-y-1">
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'shop', category: 'all' })}
                  className="w-full flex items-center justify-between py-2.5 px-3 text-sm font-semibold text-[#24150F] bg-[#E9DFD1]/60"
                >
                  <span>All Products</span>
                  <ShoppingBag className="w-4 h-4 text-[#B58A4A]" />
                </button>
                {categoryNavItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className="w-full flex items-center justify-between py-2.5 px-3 text-xs font-semibold tracking-wider text-[#24150F] hover:bg-[#E9DFD1]/40"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#B58A4A]" />
                  </button>
                ))}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E9DFD1] space-y-2 text-sm text-[#382318]">
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'track-order' })}
                  className="block w-full text-left py-1.5"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'about' })}
                  className="block w-full text-left py-1.5"
                >
                  About Us
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'contact' })}
                  className="block w-full text-left py-1.5"
                >
                  Showroom & Contact
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'account', tab: 'wishlist' })}
                  className="block w-full text-left py-1.5"
                >
                  Wishlist ({wishlistCount})
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick({ name: 'admin', tab: 'overview' })}
                  className="block w-full text-left py-1.5 font-semibold text-[#24150F]"
                >
                  Admin Console
                </button>
              </div>
            </div>

            <div className="mt-8 p-4 bg-[#24150F] text-[#F7F3EC] space-y-2">
              <div className="text-[11px] uppercase tracking-wider text-[#E5B82E]">
                Barishal Showroom
              </div>
              <p className="text-xs text-[#E9DFD1] leading-relaxed">
                {BUSINESS_INFO.shortAddress} · {settings.storePhone}
              </p>
              <button
                type="button"
                onClick={() => handleNavClick({ name: 'auth', mode: 'login' })}
                className="mt-2 w-full py-2 bg-[#B58A4A] text-[#24150F] text-xs font-semibold uppercase tracking-wider"
              >
                {isAuthenticated ? 'My Account' : 'Sign In / Register'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
