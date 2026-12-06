import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Share2,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Order, OrderStatus, Product, StoreSettings, VisitorLog } from '../types/store';
import {
  buildLocationShareLinks,
  buildVisitorCsv,
  formatCoords,
  formatPrice,
  validateProductInput,
} from '../utils/storeLogic';
import { PartFallbackVisual } from './PartFallbackVisual';

interface AdminDashboardProps {
  gpsToken: string;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onGpsRequired: () => void;
  onExitAdmin: () => void;
  onStoreUpdated: (settings: StoreSettings, products: Product[]) => void;
}

type AdminTab = 'products' | 'visitors' | 'orders' | 'settings';

const CATEGORY_OPTIONS = [
  'نظام المكابح',
  'المحرك والفلاتر',
  'نظام التعليق',
  'الإضاءة والكهرباء',
  'الإطارات والجنوط',
];

const BRAND_OPTIONS = ['تويوتا', 'هيونداي', 'كيا', 'نيسان', 'مرسيدس', 'فورد', 'شيفروليه', 'عام / متعددة'];

const STUDIO_GALLERY = [
  { label: 'هوبات وفحمات', url: '/src/assets/images/part_brake_kit_1796569538190.jpg' },
  { label: 'فلاتر المحرك', url: '/src/assets/images/part_oil_filter_1796569539224.jpg' },
  { label: 'مساعد تعليق', url: '/src/assets/images/part_shock_absorber_1796569539078.jpg' },
  { label: 'شمعة LED', url: '/src/assets/images/part_led_headlight_1796569538840.jpg' },
  { label: 'جنط ألمنيوم', url: '/src/assets/images/part_alloy_wheel_1796569539844.jpg' },
  { label: 'باقة صيانة', url: '/src/assets/images/hero_auto_parts_1796569538506.jpg' },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  gpsToken,
  adminToken,
  onSetAdminToken,
  onGpsRequired,
  onExitAdmin,
  onStoreUpdated,
}) => {
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loadingData, setLoadingData] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [visitors, setVisitors] = useState<VisitorLog[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);

  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Inline quick price edit map
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Product editor modal state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Visitor map modal
  const [mapVisitor, setMapVisitor] = useState<VisitorLog | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const checkAdminStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const headers: Record<string, string> = {
        'x-gps-token': gpsToken,
      };
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      const res = await fetch('/api/admin/status', { headers });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      setIsConfigured(Boolean(data.configured));
      if (adminToken && !data.authenticated) {
        onSetAdminToken(null);
      }
    } catch {
      // Keep current state
    } finally {
      setAuthStatusLoading(false);
    }
  }, [adminToken, gpsToken, onGpsRequired, onSetAdminToken]);

  const fetchDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      if (res.status === 401) {
        onSetAdminToken(null);
        return;
      }
      const data = await res.json();
      setProducts(data.products || []);
      setVisitors(data.visitors || []);
      setOrders(data.orders || []);
      setSettingsForm(data.settings || null);
      const drafts: Record<string, string> = {};
      for (const p of (data.products || []) as Product[]) {
        drafts[p.id] = String(p.price);
      }
      setPriceDrafts(drafts);
      if (data.settings && data.products) {
        onStoreUpdated(data.settings, (data.products as Product[]).filter((p) => p.active));
      }
    } catch {
      showToast('err', 'تعذر تحميل بيانات لوحة الإدارة.');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, gpsToken, onGpsRequired, onSetAdminToken, onStoreUpdated]);

  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  useEffect(() => {
    if (adminToken) {
      fetchDashboard();
    }
  }, [adminToken, fetchDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!isConfigured) {
      if (passwordInput.length < 6) {
        setAuthError('يجب أن تكون كلمة المرور 6 أحرف على الأقل.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('كلمتا المرور غير متطابقتين.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isConfigured ? '/api/admin/login' : '/api/admin/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify({ password: passwordInput }),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'فشل التحقق من كلمة المرور.');
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setIsConfigured(true);
      onSetAdminToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleFileUpload = async (
    file: File,
    onSuccess: (uploadedUrl: string) => void
  ) => {
    if (!adminToken) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('err', 'يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('err', 'حجم الصورة يجب أن يكون أقل من 3 ميجابايت.');
      return;
    }

    setUploadingImage(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('فشل قراءة الملف'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'فشل رفع الصورة.');
      }
      onSuccess(data.imageUrl);
      showToast('ok', 'تم رفع الصورة بنجاح.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'تعذر رفع الصورة.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickPriceSave = async (product: Product) => {
    if (!adminToken) return;
    const nextPrice = Number(priceDrafts[product.id]);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      showToast('err', 'يرجى إدخال سعر صحيح أكبر من صفر.');
      return;
    }

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify({ price: nextPrice }),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تحديث السعر.');
      await fetchDashboard();
      showToast('ok', `تم تحديث سعر "${product.name}".`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'تعذر تحديث السعر.');
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify({ active: !product.active }),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      if (!res.ok) throw new Error('تعذر تغيير الحالة.');
      await fetchDashboard();
      showToast('ok', product.active ? 'تم إخفاء القطعة من المتجر.' : 'تم تفعيل القطعة في المتجر.');
    } catch {
      showToast('err', 'تعذر تحديث حالة القطعة.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      if (!res.ok) throw new Error('تعذر الحذف.');
      await fetchDashboard();
      showToast('ok', `تم حذف "${product.name}".`);
    } catch {
      showToast('err', 'تعذر حذف القطعة.');
    }
  };

  const handleSaveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editingProduct) return;

    const payload = {
      name: String(editingProduct.name || '').trim(),
      oemNumber: String(editingProduct.oemNumber || '').trim(),
      category: String(editingProduct.category || CATEGORY_OPTIONS[0]),
      carBrand: String(editingProduct.carBrand || BRAND_OPTIONS[0]),
      compatibility: String(editingProduct.compatibility || '').trim(),
      price: Number(editingProduct.price),
      oldPrice: editingProduct.oldPrice ? Number(editingProduct.oldPrice) : null,
      stock: Number(editingProduct.stock ?? 0),
      warrantyMonths: Number(editingProduct.warrantyMonths ?? 12),
      imageUrl: String(editingProduct.imageUrl || '').trim(),
      description: String(editingProduct.description || '').trim(),
      active: editingProduct.active !== false,
    };

    const validation = validateProductInput(payload);
    if (!validation.valid) {
      showToast('err', validation.error || 'تحقق من البيانات المدخلة.');
      return;
    }

    setSavingProduct(true);
    try {
      const url = isNewProduct ? '/api/products' : `/api/products/${editingProduct.id}`;
      const method = isNewProduct ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حفظ المنتج.');
      setEditingProduct(null);
      await fetchDashboard();
      showToast('ok', isNewProduct ? 'تمت إضافة القطعة الجديدة.' : 'تم حفظ تعديلات القطعة.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'تعذر حفظ القطعة.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !settingsForm) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify(settingsForm),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حفظ الإعدادات.');
      await fetchDashboard();
      showToast('ok', 'تم حفظ إعدادات المتجر بنجاح.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
          'x-gps-token': gpsToken,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 403) {
        onGpsRequired();
        return;
      }
      if (!res.ok) throw new Error('فشل التحديث.');
      await fetchDashboard();
      showToast('ok', 'تم تحديث حالة الطلب.');
    } catch {
      showToast('err', 'تعذر تحديث حالة الطلب.');
    }
  };

  const handleDeleteVisitor = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/visitors/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
    });
    if (res.status === 403) {
      onGpsRequired();
      return;
    }
    await fetchDashboard();
    showToast('ok', 'تم حذف سجل الزائر.');
  };

  const handleDownloadVisitorsCsv = () => {
    const csv = buildVisitorCsv(visitors);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gps-visitors-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLocation = async (lat: number, lng: number, label?: string) => {
    const links = buildLocationShareLinks(lat, lng, label);
    if (!links.valid) return;
    try {
      await navigator.clipboard.writeText(links.shareText);
      showToast('ok', 'تم نسخ إحداثيات وروابط الموقع بنجاح.');
    } catch {
      showToast('err', 'تعذر النسخ التلقائي؛ يمكنك فتح الروابط مباشرة.');
    }
  };

  const handleShareLocation = async (lat: number, lng: number, label?: string) => {
    const links = buildLocationShareLinks(lat, lng, label);
    if (!links.valid) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: label ? `موقع: ${label}` : 'الموقع الجغرافي',
          text: links.shareText,
          url: links.googleMapsUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopyLocation(lat, lng, label);
  };

  // Auth Gate for Admin Dashboard
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] flex flex-col justify-center p-4 sm:p-6">
        <div className="max-w-md w-full mx-auto bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#0F172A] text-white flex items-center justify-center">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-[#0F172A]">
                  {isConfigured ? 'تسجيل دخول الإدارة' : 'إعداد كلمة مرور الإدارة'}
                </h1>
                <p className="text-xs text-[#64748B]">
                  {isConfigured
                    ? 'أدخل كلمة مرور لوحة التحكم لإدارة المتجر'
                    : 'الزيارة الأولى: قم بتعيين كلمة مرور لحماية لوحة الإدارة'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>رجوع</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {authStatusLoading ? (
            <p className="text-sm text-[#64748B] py-6 text-center">جاري التحقق...</p>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#334155] mb-1">
                  {isConfigured ? 'كلمة المرور' : 'اختر كلمة مرور جديدة (6 أحرف فأكثر)'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full h-11 px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-sm focus:outline-none focus:border-[#0F172A] focus:bg-white"
                />
              </div>

              {!isConfigured && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-[#334155] mb-1"
                  >
                    تأكيد كلمة المرور
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full h-11 px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-sm focus:outline-none focus:border-[#0F172A] focus:bg-white"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-11 bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#94A3B8] text-white font-display font-bold text-sm rounded-md transition-colors cursor-pointer"
              >
                {authSubmitting
                  ? 'جاري التحقق...'
                  : isConfigured
                    ? 'دخول إلى لوحة الإدارة'
                    : 'حفظ كلمة المرور والدخول'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#0F172A] flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-extrabold text-[#0F172A] whitespace-nowrap">
              لوحة الإدارة
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              /
            </span>
            <span className="text-xs sm:text-sm text-[#64748B] truncate">
              {settingsForm?.storeName || 'متجر قطع الغيار'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchDashboard}
              aria-label="تحديث البيانات"
              className="h-9 px-3 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">تحديث</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="h-9 px-3 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>عرض المتجر</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSetAdminToken(null)}
              aria-label="تسجيل الخروج"
              className="h-9 px-3 bg-[#0F172A] hover:bg-[#1E293B] text-white rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-6">
        {/* Toast feedback */}
        {statusMessage && (
          <div
            role="status"
            className={`px-4 py-3 rounded-md border text-sm font-semibold ${
              statusMessage.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                : 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <span className="text-xs text-[#64748B] font-medium">إجمالي قطع الغيار</span>
            <p className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {products.length}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <span className="text-xs text-[#64748B] font-medium">زوار الـ GPS المسجلون</span>
            <p className="font-display text-2xl font-extrabold text-[#E11D48] tabular-nums">
              {visitors.length}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <span className="text-xs text-[#64748B] font-medium">الطلبات الواردة</span>
            <p className="font-display text-2xl font-extrabold text-[#0F172A] tabular-nums">
              {orders.length}
            </p>
          </div>
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <span className="text-xs text-[#64748B] font-medium">آخر موقع زائر</span>
            <p className="text-sm font-bold text-[#0F172A] truncate">
              {visitors[0] ? visitors[0].city : 'بانتظار أول زائر'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs + Workspace */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Sidebar / Tabs */}
          <aside className="w-full lg:w-64 bg-white border border-[#E2E8F0] rounded-lg p-2 flex lg:flex-col gap-1 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>المنتجات والأسعار</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('visitors')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'visitors'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>سجل زوار GPS ({visitors.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>الطلبات ({orders.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-md text-sm font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>إعدادات المتجر</span>
            </button>
          </aside>

          {/* Main Tab Content */}
          <main className="flex-1 w-full min-w-0">
            {/* TAB 1: PRODUCTS, PRICES & IMAGES */}
            {activeTab === 'products' && (
              <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#0F172A]">
                      إدارة قطع الغيار والأسعار والصور
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      يمكنك تعديل الأسعار مباشرة أو تعديل الصور والمواصفات وإضافة سلع جديدة.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewProduct(true);
                      setEditingProduct({
                        name: '',
                        oemNumber: '',
                        category: CATEGORY_OPTIONS[0],
                        carBrand: BRAND_OPTIONS[0],
                        compatibility: '',
                        price: 100,
                        oldPrice: null,
                        stock: 10,
                        warrantyMonths: 12,
                        imageUrl: STUDIO_GALLERY[0].url,
                        description: '',
                        active: true,
                      });
                    }}
                    className="h-10 px-4 bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>إضافة قطعة جديدة</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#475569]">
                        <th className="py-3 px-4">القطعة</th>
                        <th className="py-3 px-4">OEM / الماركة</th>
                        <th className="py-3 px-4">السعر المباشر</th>
                        <th className="py-3 px-4">المخزون</th>
                        <th className="py-3 px-4">الحالة</th>
                        <th className="py-3 px-4">الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-sm">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-[220px]">
                              <div className="w-12 h-10 bg-[#EEF2F6] border border-[#E2E8F0] rounded overflow-hidden shrink-0">
                                {product.imageUrl ? (
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <PartFallbackVisual
                                    variant={product.fallbackVisual}
                                    title={product.name}
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-[#0F172A] truncate max-w-[220px]">
                                  {product.name}
                                </p>
                                <p className="text-xs text-[#64748B]">{product.category}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-mono text-xs text-[#0F172A]">{product.oemNumber}</p>
                            <p className="text-xs text-[#64748B]">{product.carBrand}</p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <label htmlFor={`price-${product.id}`} className="sr-only">
                                سعر {product.name}
                              </label>
                              <input
                                id={`price-${product.id}`}
                                type="number"
                                min="1"
                                step="any"
                                value={priceDrafts[product.id] ?? String(product.price)}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [product.id]: e.target.value,
                                  }))
                                }
                                className="w-24 h-8 px-2 border border-[#CBD5E1] rounded bg-white font-mono text-xs tabular-nums focus:outline-none focus:border-[#0F172A]"
                              />
                              <button
                                type="button"
                                onClick={() => handleQuickPriceSave(product)}
                                className="h-8 px-2.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded cursor-pointer"
                              >
                                حفظ
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                            {product.stock}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleProductActive(product)}
                              className={`text-xs font-bold cursor-pointer ${
                                product.active ? 'text-[#15803D]' : 'text-[#94A3B8]'
                              }`}
                            >
                              {product.active ? 'ظاهر بالمتجر' : 'مخفي'}
                            </button>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`تعديل ${product.name}`}
                                onClick={() => {
                                  setIsNewProduct(false);
                                  setEditingProduct({ ...product });
                                }}
                                className="h-8 px-2.5 border border-[#CBD5E1] hover:bg-white rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>تعديل</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`حذف ${product.name}`}
                                onClick={() => handleDeleteProduct(product)}
                                className="h-8 px-2 border border-[#FECDD3] text-[#B91C1C] hover:bg-[#FFF1F2] rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* TAB 2: GPS VISITORS LOG */}
            {activeTab === 'visitors' && (
              <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#0F172A]">
                      سجل إحداثيات ومواقع الزوار (GPS)
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      يتم تسجيل إحداثيات كل زائر ومكانه الجغرافي فور تفعيل الـ GPS قبل الدخول للمتجر.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={visitors.length === 0}
                      onClick={handleDownloadVisitorsCsv}
                      className="h-9 px-3 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تصدير CSV</span>
                    </button>
                  </div>
                </div>

                {visitors.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <p className="font-display text-base font-bold text-[#0F172A]">
                      لا توجد زيارات مسجلة بعد
                    </p>
                    <p className="text-xs text-[#64748B]">
                      عندما يقوم أي زائر بتفعيل GPS والدخول إلى المتجر، ستظهر إحداثياته ومكانه هنا فوراً.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#475569]">
                          <th className="py-3 px-4">المكان المحدد</th>
                          <th className="py-3 px-4">الإحداثيات والدقة</th>
                          <th className="py-3 px-4">الوقت والجهاز</th>
                          <th className="py-3 px-4">الخريطة والمشاركة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] text-sm">
                        {visitors.map((visitor) => (
                          <tr key={visitor.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4">
                              <p className="font-bold text-[#0F172A]">{visitor.city}</p>
                              <p className="text-xs text-[#64748B] max-w-[200px] truncate">
                                {visitor.locationName}
                              </p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <p className="font-mono text-xs tabular-nums text-[#0F172A]" dir="ltr">
                                {formatCoords(visitor.lat, visitor.lng)}
                              </p>
                              <p className="font-mono text-xs tabular-nums text-[#64748B]">
                                دقة ±{visitor.accuracy}m
                              </p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <p className="font-mono text-xs tabular-nums text-[#0F172A]">
                                {new Date(visitor.timestamp).toLocaleString('ar-SA')}
                              </p>
                              <p className="text-xs text-[#64748B]">
                                {visitor.deviceSummary}
                              </p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {(() => {
                                const shareUrls = buildLocationShareLinks(
                                  visitor.lat,
                                  visitor.lng,
                                  visitor.locationName || visitor.city
                                );
                                return (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setMapVisitor(visitor)}
                                      className="h-8 px-2.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>عرض الموقع</span>
                                    </button>
                                    <a
                                      href={shareUrls.wazeUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`فتح موقع ${visitor.city} في ويز`}
                                      className="h-8 px-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                                    >
                                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>ويز</span>
                                    </a>
                                    <a
                                      href={shareUrls.whatsappUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`مشاركة موقع ${visitor.city} عبر واتساب`}
                                      className="h-8 px-2.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>واتساب</span>
                                    </a>
                                    <button
                                      type="button"
                                      aria-label={`مشاركة موقع ${visitor.city} عبر تطبيق آخر`}
                                      onClick={() =>
                                        handleShareLocation(
                                          visitor.lat,
                                          visitor.lng,
                                          visitor.locationName || visitor.city
                                        )
                                      }
                                      className="h-8 px-2.5 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>مشاركة</span>
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`حذف سجل ${visitor.id}`}
                                      onClick={() => handleDeleteVisitor(visitor.id)}
                                      className="h-8 px-2 border border-[#FECDD3] text-[#B91C1C] hover:bg-[#FFF1F2] rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                );
                              })()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: ORDERS */}
            {activeTab === 'orders' && (
              <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="p-5 border-b border-[#E2E8F0]">
                  <h2 className="font-display text-lg font-extrabold text-[#0F172A]">
                    طلبات العملاء وإحداثيات التوصيل
                  </h2>
                </div>

                {orders.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <p className="font-display text-base font-bold text-[#0F172A]">
                      لا توجد طلبات حتى الآن
                    </p>
                    <p className="text-xs text-[#64748B]">
                      ستظهر الطلبات الجديدة هنا مع تفاصيل القطع وإحداثيات العميل الجغرافية.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {orders.map((order) => (
                      <div key={order.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="font-mono font-bold text-[#E11D48]">
                                {order.orderNumber}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-[#0F172A]">
                                {order.customerName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-xs text-[#475569]" dir="ltr">
                                {order.customerPhone}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B]">
                              الموقع: {order.deliveryAddress} (
                              <span className="font-mono" dir="ltr">
                                {formatCoords(order.lat, order.lng)}
                              </span>
                              )
                            </p>
                            {(() => {
                              const orderShare = buildLocationShareLinks(
                                order.lat,
                                order.lng,
                                `${order.customerName} - ${order.deliveryAddress}`
                              );
                              return orderShare.valid ? (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  <a
                                    href={orderShare.wazeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-7 px-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                                  >
                                    <Navigation className="w-3 h-3" aria-hidden="true" />
                                    <span>توجيه ويز</span>
                                  </a>
                                  <a
                                    href={orderShare.whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-7 px-2.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold rounded inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                    <span>مشاركة واتساب</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleShareLocation(
                                        order.lat,
                                        order.lng,
                                        `${order.customerName} - ${order.deliveryAddress}`
                                      )
                                    }
                                    className="h-7 px-2.5 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Share2 className="w-3 h-3" aria-hidden="true" />
                                    <span>تطبيق آخر</span>
                                  </button>
                                </div>
                              ) : null;
                            })()}
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-display font-extrabold text-base tabular-nums">
                              {formatPrice(order.total, settingsForm?.currency || 'د.ع')}
                            </span>
                            <select
                              aria-label={`حالة الطلب ${order.orderNumber}`}
                              value={order.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className="h-9 px-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-xs font-semibold"
                            >
                              <option value="جديد">جديد</option>
                              <option value="قيد التجهيز">قيد التجهيز</option>
                              <option value="تم الشحن">تم الشحن</option>
                              <option value="مكتمل">مكتمل</option>
                              <option value="ملغي">ملغي</option>
                            </select>
                          </div>
                        </div>

                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 text-xs text-[#334155] space-y-1">
                          {order.items.map((item) => (
                            <div key={item.productId} className="flex justify-between">
                              <span>
                                {item.name} × {item.quantity} ({item.oemNumber})
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatPrice(
                                  item.unitPrice * item.quantity,
                                  settingsForm?.currency || 'د.ع'
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: STORE SETTINGS */}
            {activeTab === 'settings' && settingsForm && (
              <section className="bg-white border border-[#E2E8F0] rounded-lg p-6">
                <div className="pb-5 mb-6 border-b border-[#E2E8F0]">
                  <h2 className="font-display text-lg font-extrabold text-[#0F172A]">
                    إعدادات المتجر العامة والمظهر
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    عدّل اسم المتجر، النصوص، صورة الواجهة، العملة، ورسوم الشحن ورسالة بوابة الـ GPS.
                  </p>
                </div>

                <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="set-name" className="block text-xs font-semibold text-[#334155] mb-1">
                      اسم المتجر
                    </label>
                    <input
                      id="set-name"
                      type="text"
                      value={settingsForm.storeName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, storeName: e.target.value })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-currency" className="block text-xs font-semibold text-[#334155] mb-1">
                      رمز العملة
                    </label>
                    <input
                      id="set-currency"
                      type="text"
                      value={settingsForm.currency}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, currency: e.target.value })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="set-hero-title" className="block text-xs font-semibold text-[#334155] mb-1">
                      العنوان الرئيسي (Hero)
                    </label>
                    <input
                      id="set-hero-title"
                      type="text"
                      value={settingsForm.heroTitle}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, heroTitle: e.target.value })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="set-hero-sub" className="block text-xs font-semibold text-[#334155] mb-1">
                      الوصف التعريفي بالواجهة
                    </label>
                    <textarea
                      id="set-hero-sub"
                      rows={2}
                      value={settingsForm.heroSubtitle}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })
                      }
                      className="w-full p-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <label htmlFor="set-hero-img" className="block text-xs font-semibold text-[#334155]">
                      صورة الواجهة الرئيسية (رابط أو رفع صورة)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="set-hero-img"
                        type="text"
                        value={settingsForm.heroImageUrl}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, heroImageUrl: e.target.value })
                        }
                        className="flex-1 h-10 px-3 border border-[#CBD5E1] rounded-md text-xs font-mono"
                        dir="ltr"
                      />
                      <label className="h-10 px-4 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 cursor-pointer shrink-0">
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>{uploadingImage ? 'جاري الرفع...' : 'رفع صورة من جهازك'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleFileUpload(file, (url) =>
                                setSettingsForm({ ...settingsForm, heroImageUrl: url })
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="set-banner" className="block text-xs font-semibold text-[#334155] mb-1">
                      شريط الإعلانات العلوي
                    </label>
                    <input
                      id="set-banner"
                      type="text"
                      value={settingsForm.topBannerText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, topBannerText: e.target.value })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-free-ship" className="block text-xs font-semibold text-[#334155] mb-1">
                      حد الشحن المجاني
                    </label>
                    <input
                      id="set-free-ship"
                      type="number"
                      min="0"
                      value={settingsForm.freeShippingThreshold}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          freeShippingThreshold: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-ship-fee" className="block text-xs font-semibold text-[#334155] mb-1">
                      رسوم التوصيل القياسية
                    </label>
                    <input
                      id="set-ship-fee"
                      type="number"
                      min="0"
                      value={settingsForm.shippingFee}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          shippingFee: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label htmlFor="set-gps-msg" className="block text-xs font-semibold text-[#334155] mb-1">
                      رسالة بوابة التحقق من الـ GPS
                    </label>
                    <textarea
                      id="set-gps-msg"
                      rows={2}
                      value={settingsForm.gpsGateMessage}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, gpsGateMessage: e.target.value })
                      }
                      className="w-full p-3 border border-[#CBD5E1] rounded-md text-sm"
                    />
                  </div>

                  <div className="md:col-span-2 pt-2">
                    <button
                      type="submit"
                      className="h-11 px-6 bg-[#E11D48] hover:bg-[#BE123C] text-white font-display font-bold text-sm rounded-md transition-colors cursor-pointer"
                    >
                      حفظ كافة الإعدادات
                    </button>
                  </div>
                </form>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* Product Add/Edit Modal */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-part-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#CBD5E1] rounded-lg max-w-2xl w-full max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h2 id="edit-part-title" className="font-display text-lg font-extrabold text-[#0F172A]">
                {isNewProduct ? 'إضافة قطعة غيار جديدة' : 'تعديل بيانات القطعة والصورة'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="إغلاق نافذة التعديل"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductModal} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="prod-name" className="block text-xs font-semibold text-[#334155] mb-1">
                    اسم قطعة الغيار *
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    required
                    value={editingProduct.name || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="prod-oem" className="block text-xs font-semibold text-[#334155] mb-1">
                    رقم القطعة (OEM) *
                  </label>
                  <input
                    id="prod-oem"
                    type="text"
                    required
                    value={editingProduct.oemNumber || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, oemNumber: e.target.value })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label htmlFor="prod-cat" className="block text-xs font-semibold text-[#334155] mb-1">
                    التصنيف
                  </label>
                  <select
                    id="prod-cat"
                    value={editingProduct.category || CATEGORY_OPTIONS[0]}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm bg-white"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-brand" className="block text-xs font-semibold text-[#334155] mb-1">
                    ماركة السيارة
                  </label>
                  <select
                    id="prod-brand"
                    value={editingProduct.carBrand || BRAND_OPTIONS[0]}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, carBrand: e.target.value })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm bg-white"
                  >
                    {BRAND_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-compat" className="block text-xs font-semibold text-[#334155] mb-1">
                    الموديلات المتوافقة
                  </label>
                  <input
                    id="prod-compat"
                    type="text"
                    value={editingProduct.compatibility || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, compatibility: e.target.value })
                    }
                    placeholder="مثال: كامري 2020–2025"
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-[#334155] mb-1">
                    السعر الحالي *
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={editingProduct.price ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="prod-old-price" className="block text-xs font-semibold text-[#334155] mb-1">
                    السعر قبل الخصم (اختياري)
                  </label>
                  <input
                    id="prod-old-price"
                    type="number"
                    min="0"
                    step="any"
                    value={editingProduct.oldPrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        oldPrice: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-semibold text-[#334155] mb-1">
                    الكمية بالمخزون
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    value={editingProduct.stock ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="prod-warranty" className="block text-xs font-semibold text-[#334155] mb-1">
                    الضمان (بالأشهر)
                  </label>
                  <input
                    id="prod-warranty"
                    type="number"
                    min="0"
                    value={editingProduct.warrantyMonths ?? 12}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        warrantyMonths: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm font-mono tabular-nums"
                  />
                </div>

                {/* Image Picker / Upload */}
                <div className="sm:col-span-2 space-y-2 pt-2 border-t border-[#E2E8F0]">
                  <div className="flex items-center justify-between">
                    <label htmlFor="prod-img" className="text-xs font-semibold text-[#334155] inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>صورة القطعة (ارفع صورة أو اختر من المعرض أو أدخل رابطاً)</span>
                    </label>
                    <label className="px-3 py-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{uploadingImage ? 'جاري الرفع...' : 'رفع من الجهاز'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, (url) =>
                              setEditingProduct((prev) =>
                                prev ? { ...prev, imageUrl: url } : prev
                              )
                            );
                          }
                        }}
                      />
                    </label>
                  </div>

                  <input
                    id="prod-img"
                    type="text"
                    value={editingProduct.imageUrl || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                    }
                    placeholder="/uploads/... أو https://..."
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-xs font-mono"
                    dir="ltr"
                  />

                  <div className="flex flex-wrap gap-2 pt-1">
                    {STUDIO_GALLERY.map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() =>
                          setEditingProduct({ ...editingProduct, imageUrl: item.url })
                        }
                        className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                          editingProduct.imageUrl === item.url
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#94A3B8]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#334155] mb-1">
                    وصف القطعة
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={editingProduct.description || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full p-3 border border-[#CBD5E1] rounded-md text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 px-4 border border-[#CBD5E1] rounded-md text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="h-10 px-6 bg-[#E11D48] hover:bg-[#BE123C] text-white rounded-md text-xs font-bold cursor-pointer"
                >
                  {savingProduct ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GPS Visitor Location Preview Modal */}
      {mapVisitor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="map-modal-title"
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#CBD5E1] rounded-lg max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 id="map-modal-title" className="font-display text-base font-extrabold text-[#0F172A]">
                  موقع الزائر: {mapVisitor.city}
                </h2>
                <p className="text-xs text-[#64748B] font-mono" dir="ltr">
                  {formatCoords(mapVisitor.lat, mapVisitor.lng)} (±{mapVisitor.accuracy}m)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapVisitor(null)}
                aria-label="إغلاق الخريطة"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-xs text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 space-y-1">
                <p>
                  <strong>العنوان التقريبي:</strong> {mapVisitor.locationName}
                </p>
                <p>
                  <strong>الجهاز:</strong> {mapVisitor.deviceSummary}
                </p>
                <p>
                  <strong>وقت الدخول:</strong>{' '}
                  {new Date(mapVisitor.timestamp).toLocaleString('ar-SA')}
                </p>
              </div>

              <div className="w-full h-64 bg-[#EEF2F6] border border-[#E2E8F0] rounded overflow-hidden">
                <iframe
                  title={`خريطة موقع ${mapVisitor.id}`}
                  className="w-full h-full border-0"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${(
                    mapVisitor.lng - 0.02
                  ).toFixed(5)},${(mapVisitor.lat - 0.02).toFixed(5)},${(
                    mapVisitor.lng + 0.02
                  ).toFixed(5)},${(mapVisitor.lat + 0.02).toFixed(
                    5
                  )}&layer=mapnik&marker=${mapVisitor.lat.toFixed(5)},${mapVisitor.lng.toFixed(
                    5
                  )}`}
                />
              </div>

              {(() => {
                const modalLinks = buildLocationShareLinks(
                  mapVisitor.lat,
                  mapVisitor.lng,
                  mapVisitor.locationName || mapVisitor.city
                );
                return (
                  <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                    <p className="text-xs font-bold text-[#0F172A]">
                      مشاركة الموقع وفتحه عبر التطبيقات
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <a
                        href={modalLinks.wazeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>فتح في ويز</span>
                      </a>
                      <a
                        href={modalLinks.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>واتساب</span>
                      </a>
                      <a
                        href={modalLinks.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#E11D48]" aria-hidden="true" />
                        <span>خرائط جوجل</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          handleShareLocation(
                            mapVisitor.lat,
                            mapVisitor.lng,
                            mapVisitor.locationName || mapVisitor.city
                          )
                        }
                        className="h-9 px-3 border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>تطبيق آخر</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-3">
                        <a
                          href={modalLinks.openStreetMapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#E11D48] hover:underline inline-flex items-center gap-1"
                        >
                          <span>OpenStreetMap</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyLocation(
                              mapVisitor.lat,
                              mapVisitor.lng,
                              mapVisitor.locationName || mapVisitor.city
                            )
                          }
                          className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>نسخ الإحداثيات والروابط</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMapVisitor(null)}
                        className="h-9 px-4 bg-[#0F172A] text-white text-xs font-semibold rounded-md cursor-pointer"
                      >
                        إغلاق
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
