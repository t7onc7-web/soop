import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import type { CartItem, GpsSession, Order, Product, StoreSettings } from '../types/store';
import {
  calculateCartTotals,
  filterProducts,
  formatCoords,
  formatPrice,
} from '../utils/storeLogic';
import { PartFallbackVisual } from './PartFallbackVisual';

interface StorefrontProps {
  settings: StoreSettings;
  products: Product[];
  gpsSession: GpsSession;
  cart: CartItem[];
  cartOpen: boolean;
  onCloseCart: () => void;
  onOpenCart: () => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onUpdateCartQuantity: (productId: string, quantity: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onOpenAdmin: () => void;
}

const CATEGORIES = [
  'الكل',
  'نظام المكابح',
  'المحرك والفلاتر',
  'نظام التعليق',
  'الإضاءة والكهرباء',
  'الإطارات والجنوط',
];

const CAR_BRANDS = ['الكل', 'تويوتا', 'هيونداي', 'كيا', 'نيسان', 'مرسيدس', 'فورد', 'شيفروليه'];

export const Storefront: React.FC<StorefrontProps> = ({
  settings,
  products,
  gpsSession,
  cart,
  cartOpen,
  onCloseCart,
  onOpenCart,
  onAddToCart,
  onUpdateCartQuantity,
  onRemoveFromCart,
  onClearCart,
  onOpenAdmin,
}) => {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('الكل');
  const [selectedBrand, setSelectedBrand] = useState('الكل');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  // Checkout state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(gpsSession.visitor.locationName || '');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const filteredProducts = useMemo(
    () =>
      filterProducts(products, {
        search: searchQuery,
        category: selectedCategory,
        carBrand: selectedBrand,
      }),
    [products, searchQuery, selectedCategory, selectedBrand]
  );

  const cartTotals = useMemo(
    () =>
      calculateCartTotals(
        cart,
        settings.freeShippingThreshold,
        settings.shippingFee
      ),
    [cart, settings.freeShippingThreshold, settings.shippingFee]
  );

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1);
    setAddedFeedbackId(product.id);
    window.setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError('');

    if (customerName.trim().length < 2) {
      setOrderError('يرجى إدخال الاسم الكامل.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setOrderError('يرجى إدخال رقم جوال صحيح.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gps-token': gpsSession.token,
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          deliveryAddress: deliveryAddress.trim(),
          notes: orderNotes.trim(),
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.order) {
        throw new Error(data.error || 'تعذر إرسال الطلب.');
      }

      setConfirmedOrder(data.order);
      onClearCart();
      setCustomerName('');
      setCustomerPhone('');
      setOrderNotes('');
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'تعذر إتمام الطلب.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F4F6F8] text-[#0F172A] overflow-x-hidden">
      {/* Slim Dismissible Top Banner (<= 40px) */}
      {settings.topBannerText && !bannerDismissed && (
        <div className="bg-[#0F172A] text-white px-4 h-10 flex items-center justify-between text-xs sm:text-sm">
          <div className="w-6 shrink-0" />
          <p className="truncate text-center font-medium">{settings.topBannerText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="إغلاق الشريط الإعلاني"
            className="text-[#94A3B8] hover:text-white p-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Section (Split Flat Layout) */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#475569]">
                <span className="inline-flex items-center gap-1.5 text-[#15803D] font-semibold">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>موقعك موثق: {gpsSession.visitor.city}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums" dir="ltr">
                  {formatCoords(gpsSession.visitor.lat, gpsSession.visitor.lng)}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#0F172A] leading-[1.2] [text-wrap:balance]">
                {settings.heroTitle}
              </h1>

              <p className="text-base text-[#475569] leading-relaxed max-w-xl">
                {settings.heroSubtitle}
              </p>

              {/* Direct Search Bar inside Hero */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="hero-part-search" className="sr-only">
                    ابحث باسم القطعة أو رقم OEM أو نوع السيارة
                  </label>
                  <input
                    id="hero-part-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم القطعة، رقم OEM، أو الماركة..."
                    className="w-full h-12 pr-10 pl-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#0F172A] focus:bg-white"
                  />
                </div>
                <a
                  href="#catalog"
                  className="h-12 px-6 bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-bold rounded-md inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors"
                >
                  تصفح القطع
                </a>
              </div>
            </div>

            {/* Hero 16:9 Studio Image */}
            <div className="lg:col-span-6">
              <div className="w-full aspect-16/9 lg:aspect-auto lg:h-full min-h-[260px] bg-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
                {settings.heroImageUrl && !brokenImages['hero'] ? (
                  <img
                    src={settings.heroImageUrl}
                    alt={settings.storeName}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <PartFallbackVisual variant="brake" title={settings.storeName} />
                )}
              </div>
            </div>
          </div>

          {/* 4-column Flat Strip below Hero split */}
          <div
            id="guarantees"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-[#E2E8F0]"
          >
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md space-y-1">
              <div className="flex items-center gap-2 text-[#0F172A] font-display font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-[#E11D48] shrink-0" aria-hidden="true" />
                <span>قطع أصلية OEM</span>
              </div>
              <p className="text-xs text-[#64748B]">مطابقة 100% لمواصفات المصنع</p>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md space-y-1">
              <div className="flex items-center gap-2 text-[#0F172A] font-display font-bold text-sm">
                <Truck className="w-4 h-4 text-[#E11D48] shrink-0" aria-hidden="true" />
                <span>توصيل حسب GPS</span>
              </div>
              <p className="text-xs text-[#64748B] tabular-nums">
                شحن مجاني فوق {formatPrice(settings.freeShippingThreshold, settings.currency)}
              </p>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md space-y-1">
              <div className="flex items-center gap-2 text-[#0F172A] font-display font-bold text-sm">
                <Wrench className="w-4 h-4 text-[#E11D48] shrink-0" aria-hidden="true" />
                <span>ضمان حتى 36 شهراً</span>
              </div>
              <p className="text-xs text-[#64748B]">استبدال فوري عند أي عيب مصنعي</p>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md space-y-1">
              <div className="flex items-center gap-2 text-[#0F172A] font-display font-bold text-sm">
                <MapPin className="w-4 h-4 text-[#E11D48] shrink-0" aria-hidden="true" />
                <span>نقطة التوصيل المسجلة</span>
              </div>
              <p className="text-xs text-[#64748B] truncate" title={gpsSession.visitor.locationName}>
                {gpsSession.visitor.locationName}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Section */}
      <main id="catalog" className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex-1 space-y-8">
        {/* Filter Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
              كتالوج قطع الغيار
            </h2>
            <p className="text-sm text-[#64748B] tabular-nums">
              عرض {filteredProducts.length} من أصل {products.length} قطعة متوفرة
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Segmented Category Tabs */}
            <div
              role="tablist"
              aria-label="تصنيفات قطع الغيار"
              className="flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-md overflow-x-auto"
            >
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#0F172A]'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Car Brand Select */}
            <div className="shrink-0">
              <label htmlFor="brand-filter" className="sr-only">
                تصفية حسب ماركة السيارة
              </label>
              <select
                id="brand-filter"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full sm:w-44 h-10 px-3 bg-white border border-[#CBD5E1] rounded-md text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
              >
                {CAR_BRANDS.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand === 'الكل' ? 'جميع الماركات' : brand}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-12 text-center space-y-4">
            <p className="font-display text-lg font-bold text-[#0F172A]">
              لا توجد قطع غيار مطابقة لخيارات البحث الحالية
            </p>
            <p className="text-sm text-[#64748B]">
              جرّب مسح كلمة البحث أو اختيار تصنيف "الكل" لعرض جميع القطع.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('الكل');
                setSelectedBrand('الكل');
              }}
              className="px-5 py-2.5 bg-[#0F172A] text-white text-sm font-semibold rounded-md hover:bg-[#1E293B] cursor-pointer"
            >
              إعادة ضبط الفلاتر
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const isAdded = addedFeedbackId === product.id;
              const showFallback = !product.imageUrl || brokenImages[product.id];

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  {/* 4:3 Flat Image Surface */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(product);
                      setDetailQty(1);
                    }}
                    aria-label={`عرض تفاصيل ${product.name}`}
                    className="w-full aspect-4/3 bg-[#EEF2F6] border-b border-[#E2E8F0] overflow-hidden block cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E11D48]"
                  >
                    {!showFallback ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <PartFallbackVisual variant={product.fallbackVisual} title={product.name} />
                    )}
                  </button>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      {/* Unboxed Metadata (Zero-Pill Rule) */}
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
                        <span className="font-mono">{product.oemNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.carBrand}</span>
                        <span aria-hidden="true">·</span>
                        <span className={outOfStock ? 'text-[#B91C1C] font-semibold' : 'text-[#15803D] font-semibold'}>
                          {outOfStock ? 'نفد المخزون' : `متوفر (${product.stock})`}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-[#0F172A] leading-snug">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProduct(product);
                            setDetailQty(1);
                          }}
                          className="text-right hover:text-[#E11D48] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      <p className="text-xs text-[#64748B] line-clamp-2">
                        {product.compatibility}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                      <div className="flex flex-col min-h-[2.75rem] justify-center">
                        <span className="font-display text-lg font-extrabold text-[#0F172A] tabular-nums">
                          {formatPrice(product.price, settings.currency)}
                        </span>
                        {product.oldPrice && product.oldPrice > product.price && (
                          <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                            {formatPrice(product.oldPrice, settings.currency)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleQuickAdd(product)}
                        aria-label={`أضف ${product.name} إلى السلة`}
                        className={`px-4 py-2.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          outOfStock
                            ? 'bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
                            : isAdded
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#0F172A] hover:bg-[#E11D48] text-white'
                        }`}
                      >
                        {outOfStock ? 'غير متوفر' : isAdded ? 'تمت الإضافة' : 'أضف للسلة'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Clean Flat Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#475569]">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#0F172A]">{settings.storeName}</p>
            <p className="text-xs text-[#64748B]">
              التوصيل متاح حصراً داخل جمهورية العراق · موقعك المسجل: {gpsSession.visitor.city}
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs font-semibold">
            <button
              type="button"
              onClick={onOpenCart}
              className="hover:text-[#0F172A] cursor-pointer"
            >
              سلة المشتريات ({cartTotals.itemCount})
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#E11D48] hover:text-[#BE123C] cursor-pointer"
            >
              لوحة الإدارة
            </button>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#CBD5E1] rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
              <span className="font-mono text-xs font-semibold text-[#64748B]">
                {selectedProduct.oemNumber} · {selectedProduct.category}
              </span>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="إغلاق تفاصيل القطعة"
                className="p-2 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div className="aspect-4/3 bg-[#EEF2F6] border border-[#E2E8F0] rounded-md overflow-hidden">
                {selectedProduct.imageUrl && !brokenImages[selectedProduct.id] ? (
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <PartFallbackVisual
                    variant={selectedProduct.fallbackVisual}
                    title={selectedProduct.name}
                  />
                )}
              </div>

              <div className="flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <h2 id="pdp-title" className="font-display text-xl font-extrabold text-[#0F172A]">
                    {selectedProduct.name}
                  </h2>

                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums">
                      {formatPrice(selectedProduct.price, settings.currency)}
                    </span>
                    {selectedProduct.oldPrice && selectedProduct.oldPrice > selectedProduct.price && (
                      <span className="text-sm text-[#94A3B8] line-through tabular-nums">
                        {formatPrice(selectedProduct.oldPrice, settings.currency)}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#334155] leading-relaxed">
                    {selectedProduct.description || 'قطعة غيار أصلية مطابقة للمواصفات القياسية.'}
                  </p>

                  <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0] text-xs">
                    <div>
                      <dt className="text-[#64748B]">الماركة</dt>
                      <dd className="font-semibold text-[#0F172A] mt-0.5">{selectedProduct.carBrand}</dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">التوافق</dt>
                      <dd className="font-semibold text-[#0F172A] mt-0.5">{selectedProduct.compatibility}</dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">الضمان</dt>
                      <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                        {selectedProduct.warrantyMonths} شهراً
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">المخزون</dt>
                      <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                        {selectedProduct.stock > 0 ? `${selectedProduct.stock} قطعة` : 'نفد المخزون'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-[#E2E8F0]">
                  <div className="flex items-center border border-[#CBD5E1] rounded-md">
                    <button
                      type="button"
                      aria-label="تقليل الكمية"
                      onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 flex items-center justify-center text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-bold tabular-nums">
                      {detailQty}
                    </span>
                    <button
                      type="button"
                      aria-label="زيادة الكمية"
                      onClick={() =>
                        setDetailQty((q) => Math.min(Math.max(1, selectedProduct.stock), q + 1))
                      }
                      className="w-10 h-10 flex items-center justify-center text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={selectedProduct.stock <= 0}
                    onClick={() => {
                      onAddToCart(selectedProduct, detailQty);
                      setSelectedProduct(null);
                      onOpenCart();
                    }}
                    className="flex-1 h-10 bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#94A3B8] text-white text-sm font-bold rounded-md transition-colors cursor-pointer"
                  >
                    إضافة إلى السلة
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Cart & Checkout Drawer */}
      {cartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex justify-end"
        >
          <div className="bg-white w-full max-w-md h-full flex flex-col border-r border-[#CBD5E1]">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#E11D48]" aria-hidden="true" />
                <h2 id="cart-drawer-title" className="font-display text-lg font-extrabold text-[#0F172A]">
                  سلة المشتريات ({cartTotals.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onCloseCart();
                }}
                aria-label="إغلاق سلة المشتريات"
                className="p-2 text-[#475569] hover:text-[#0F172A] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {confirmedOrder ? (
                <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg p-6 space-y-4">
                  <div className="flex items-center gap-2 text-[#15803D]">
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold">
                      تم تأكيد طلبك بنجاح
                    </h3>
                  </div>
                  <p className="text-sm text-[#166534]">
                    رقم الطلب:{' '}
                    <span className="font-mono font-bold">{confirmedOrder.orderNumber}</span>
                  </p>
                  <div className="text-xs text-[#166534] space-y-1 pt-2 border-t border-[#BBF7D0]">
                    <p>العميل: {confirmedOrder.customerName}</p>
                    <p>الموقع المرفق (GPS): {confirmedOrder.locationName}</p>
                    <p className="font-bold tabular-nums">
                      الإجمالي: {formatPrice(confirmedOrder.total, settings.currency)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      onCloseCart();
                    }}
                    className="w-full py-2.5 bg-[#0F172A] text-white text-sm font-semibold rounded-md hover:bg-[#1E293B] cursor-pointer"
                  >
                    العودة للمتجر
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <p className="font-display text-base font-bold text-[#0F172A]">
                    سلة المشتريات فارغة حالياً
                  </p>
                  <p className="text-sm text-[#64748B]">
                    اختر قطع الغيار المناسبة لسيارتك من الكتالوج لإضافتها هنا.
                  </p>
                </div>
              ) : (
                <>
                  {/* Free shipping notice */}
                  <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md text-xs text-[#334155]">
                    {cartTotals.remainingForFreeShipping === 0 ? (
                      <span className="font-semibold text-[#15803D]">
                        طلبك مؤهل للشحن المجاني المباشر إلى موقعك.
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        أضف قطعاً بقيمة{' '}
                        <strong>
                          {formatPrice(cartTotals.remainingForFreeShipping, settings.currency)}
                        </strong>{' '}
                        للحصول على شحن مجاني.
                      </span>
                    )}
                  </div>

                  {/* Cart items */}
                  <ul className="divide-y divide-[#E2E8F0]">
                    {cart.map((item) => (
                      <li key={item.product.id} className="py-4 flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-bold text-[#0F172A] truncate">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-[#64748B] font-mono tabular-nums">
                            {item.product.oemNumber} ·{' '}
                            {formatPrice(item.product.price, settings.currency)}
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              aria-label={`إنقاص كمية ${item.product.name}`}
                              onClick={() =>
                                onUpdateCartQuantity(item.product.id, item.quantity - 1)
                              }
                              className="w-7 h-7 border border-[#CBD5E1] rounded flex items-center justify-center hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono text-xs font-bold w-6 text-center tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`زيادة كمية ${item.product.name}`}
                              onClick={() =>
                                onUpdateCartQuantity(item.product.id, item.quantity + 1)
                              }
                              className="w-7 h-7 border border-[#CBD5E1] rounded flex items-center justify-center hover:bg-[#F8FAFC] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                            {formatPrice(
                              item.product.price * item.quantity,
                              settings.currency
                            )}
                          </span>
                          <button
                            type="button"
                            aria-label={`حذف ${item.product.name}`}
                            onClick={() => onRemoveFromCart(item.product.id)}
                            className="text-[#94A3B8] hover:text-[#E11D48] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Order Summary */}
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-4 space-y-2 text-sm">
                    <div className="flex justify-between text-[#475569]">
                      <span>المجموع الفرعي</span>
                      <span className="font-mono tabular-nums">
                        {formatPrice(cartTotals.subtotal, settings.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#475569]">
                      <span>رسوم التوصيل</span>
                      <span className="font-mono tabular-nums">
                        {cartTotals.shippingFee === 0
                          ? 'مجاني'
                          : formatPrice(cartTotals.shippingFee, settings.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between font-display font-extrabold text-base text-[#0F172A] pt-2 border-t border-[#E2E8F0]">
                      <span>الإجمالي النهائي</span>
                      <span className="tabular-nums">
                        {formatPrice(cartTotals.total, settings.currency)}
                      </span>
                    </div>
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handleCheckoutSubmit} className="space-y-4 pt-2 border-t border-[#E2E8F0]">
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      إتمام الطلب والتوصيل لموقعك
                    </h3>

                    <div>
                      <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#334155] mb-1">
                        الاسم الكامل *
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="مثال: خالد العتيبي"
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-md text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>

                    <div>
                      <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#334155] mb-1">
                        رقم الجوال *
                      </label>
                      <input
                        id="checkout-phone"
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="05XXXXXXXX"
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-md text-sm font-mono focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>

                    <div>
                      <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#334155] mb-1">
                        عنوان التوصيل (مرفق تلقائياً بإحداثيات GPS)
                      </label>
                      <input
                        id="checkout-address"
                        type="text"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-md text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>

                    <div>
                      <label htmlFor="checkout-notes" className="block text-xs font-semibold text-[#334155] mb-1">
                        ملاحظات إضافية (اختياري)
                      </label>
                      <input
                        id="checkout-notes"
                        type="text"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="موديل السيارة أو رقم اللوحة"
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-md text-sm focus:outline-none focus:border-[#0F172A]"
                      />
                    </div>

                    {orderError && (
                      <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                        {orderError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="w-full h-11 bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#94A3B8] text-white font-display font-bold text-sm rounded-md transition-colors cursor-pointer"
                    >
                      {submittingOrder ? 'جاري إرسال الطلب...' : 'تأكيد الطلب (الدفع عند الاستلام)'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
