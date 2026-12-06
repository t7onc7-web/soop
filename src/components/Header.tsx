import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface HeaderProps {
  storeName: string;
  cartCount: number;
  activeView: 'store' | 'admin';
  onNavigateView: (view: 'store' | 'admin', sectionId?: string) => void;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  storeName,
  cartCount,
  activeView,
  onNavigateView,
  onOpenCart,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: 'store' | 'admin', sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigateView(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNav('store', 'top');
          }}
          className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E11D48] rounded"
        >
          {storeName}
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'top');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'store'
                ? 'border-transparent hover:border-[#0F172A] hover:text-[#0F172A]'
                : 'border-transparent hover:text-[#0F172A]'
            }`}
          >
            الرئيسية
          </a>
          <a
            href="#catalog"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'catalog');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#0F172A] hover:text-[#0F172A] transition-colors"
          >
            الكتالوج
          </a>
          <a
            href="#guarantees"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'guarantees');
            }}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#0F172A] hover:text-[#0F172A] transition-colors"
          >
            الضمان والتوصيل
          </a>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              handleNav('admin');
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === 'admin'
                ? 'border-[#E11D48] text-[#0F172A] font-semibold'
                : 'border-transparent hover:border-[#0F172A] hover:text-[#0F172A]'
            }`}
          >
            لوحة الإدارة
          </a>
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`سلة المشتريات (${cartCount} قطع)`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0F172A] hover:bg-[#1E293B] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>السلة</span>
            <span className="tabular-nums font-mono text-xs bg-[#E11D48] text-white px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <nav
          aria-label="قائمة الجوال"
          className="md:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 flex flex-col gap-1"
        >
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'top');
            }}
            className="py-2.5 px-3 rounded-md text-sm font-medium text-[#0F172A] hover:bg-[#F4F6F8]"
          >
            الرئيسية
          </a>
          <a
            href="#catalog"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'catalog');
            }}
            className="py-2.5 px-3 rounded-md text-sm font-medium text-[#0F172A] hover:bg-[#F4F6F8]"
          >
            الكتالوج
          </a>
          <a
            href="#guarantees"
            onClick={(e) => {
              e.preventDefault();
              handleNav('store', 'guarantees');
            }}
            className="py-2.5 px-3 rounded-md text-sm font-medium text-[#0F172A] hover:bg-[#F4F6F8]"
          >
            الضمان والتوصيل
          </a>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              handleNav('admin');
            }}
            className="py-2.5 px-3 rounded-md text-sm font-semibold text-[#E11D48] hover:bg-[#FFF1F2]"
          >
            لوحة الإدارة
          </a>
        </nav>
      )}
    </header>
  );
};
