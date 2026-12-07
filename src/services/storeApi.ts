import { createSeedProducts, DEFAULT_STORE_SETTINGS } from '../data/seedCatalog';
import type {
  GpsSession,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  StoreSettings,
  VisitorLog,
} from '../types/store';
import {
  isLocationInIraq,
  isPointInIraqPolygon,
  isSafeImageUrl,
  isValidCoordinates,
} from '../utils/storeLogic';

interface StaticDatabase {
  adminPasswordHash: string | null;
  settings: StoreSettings;
  products: Product[];
  visitors: VisitorLog[];
  orders: Order[];
}

const STATIC_DB_KEY = 'autopart_static_db_v1';
const STATIC_ADMIN_TOKEN_KEY = 'autopart_static_admin_token_v1';

let detectedStaticMode = import.meta.env.VITE_STATIC_MODE === 'true';

export function isStaticMode(): boolean {
  return detectedStaticMode;
}

function readStaticDb(): StaticDatabase {
  try {
    const raw = window.localStorage.getItem(STATIC_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticDatabase>;
      if (parsed && parsed.settings && Array.isArray(parsed.products)) {
        return {
          adminPasswordHash: parsed.adminPasswordHash ?? null,
          settings: { ...DEFAULT_STORE_SETTINGS, ...parsed.settings },
          products: parsed.products,
          visitors: Array.isArray(parsed.visitors) ? parsed.visitors : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        };
      }
    }
  } catch {
    // Re-seed if storage corrupted or unavailable
  }
  const seed: StaticDatabase = {
    adminPasswordHash: null,
    settings: { ...DEFAULT_STORE_SETTINGS },
    products: createSeedProducts(),
    visitors: [],
    orders: [],
  };
  writeStaticDb(seed);
  return seed;
}

function writeStaticDb(db: StaticDatabase): void {
  try {
    window.localStorage.setItem(STATIC_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

async function sha256Hex(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return value;
}

async function hashStaticPassword(password: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(saltBytes);
  }
  const salt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hash = await sha256Hex(`${salt}:${password}`);
  return `${salt}:${hash}`;
}

async function verifyStaticPassword(password: string, stored: string): Promise<boolean> {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = await sha256Hex(`${salt}:${password}`);
  return actual === expected;
}

function summarizeClientDevice(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (!ua) return 'متصفح غير معروف';
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const os = /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS X/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'جهاز';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Safari\//i.test(ua) && !/Chrome\//i.test(ua)
        ? 'Safari'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : 'Browser';
  return `${isMobile ? 'جوال' : 'كمبيوتر'} · ${os} (${browser})`;
}

async function reverseGeocodeClient(
  lat: number,
  lng: number
): Promise<{ locationName: string; city: string; country: string; countryCode: string }> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4000);
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('accept-language', 'ar');

    const response = await fetch(url.toString(), {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error('Nominatim unavailable');
    }
    const data = (await response.json()) as {
      display_name?: string;
      address?: {
        suburb?: string;
        neighbourhood?: string;
        city_district?: string;
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        country?: string;
        country_code?: string;
      };
    };

    const addr = data.address ?? {};
    const area = addr.neighbourhood || addr.suburb || addr.city_district || '';
    const city = addr.city || addr.town || addr.village || addr.state || 'موقع محدد';
    const country = addr.country || '—';
    const countryCode = typeof addr.country_code === 'string' ? addr.country_code.toLowerCase() : '';
    const locationName = [area, city, country !== '—' ? country : '']
      .filter(Boolean)
      .join('، ') || data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    return { locationName, city, country, countryCode };
  } catch {
    return {
      locationName: `موقع (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      city: 'إحداثيات GPS',
      country: '—',
      countryCode: '',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function makeClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function fetchBootstrap(): Promise<{ settings: StoreSettings }> {
  if (detectedStaticMode) {
    const db = readStaticDb();
    return { settings: db.settings };
  }

  try {
    const res = await fetch('/api/public/bootstrap');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { settings?: StoreSettings };
      if (data.settings) {
        return { settings: data.settings };
      }
    }
    if (res.status === 404 || !contentType.includes('application/json')) {
      detectedStaticMode = true;
      const db = readStaticDb();
      return { settings: db.settings };
    }
  } catch {
    // Keep defaults or switch to static mode if running standalone without backend
    if (window.location.hostname.endsWith('github.io')) {
      detectedStaticMode = true;
      return { settings: readStaticDb().settings };
    }
  }

  return { settings: { ...DEFAULT_STORE_SETTINGS } };
}

export async function checkInVisitor(coords: {
  lat: number;
  lng: number;
  accuracy: number;
}): Promise<
  | { ok: true; session: GpsSession }
  | { ok: false; error: string; outsideIraq?: boolean }
> {
  if (!detectedStaticMode) {
    const response = await fetch('/api/visitors/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(coords),
    });
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (!response.ok || !data.token || !data.visitor) {
        return {
          ok: false,
          outsideIraq: Boolean(data.outsideIraq),
          error: data.error || 'تعذر التحقق من الموقع الجغرافي.',
        };
      }
      return {
        ok: true,
        session: { token: data.token, visitor: data.visitor },
      };
    }
    // Fallback automatically to static mode if server API route is absent (e.g., GitHub Pages)
    detectedStaticMode = true;
  }

  const { lat, lng, accuracy } = coords;
  if (!isValidCoordinates(lat, lng)) {
    return { ok: false, error: 'إحداثيات الموقع (GPS) غير صالحة.' };
  }

  const geo = await reverseGeocodeClient(lat, lng);
  if (!isLocationInIraq(lat, lng, geo.countryCode)) {
    return {
      ok: false,
      outsideIraq: true,
      error:
        'نعتذر منك، خدماتنا والبيع متاحان حصراً داخل جمهورية العراق فقط لعدم شمول التوصيل لدى شركات الشحن إلى خارج العراق.',
    };
  }

  const visitor: VisitorLog = {
    id: makeClientId('vis'),
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy: Number.isFinite(accuracy) && accuracy >= 0 ? Math.round(accuracy) : 0,
    locationName: geo.locationName,
    city: geo.city,
    country: geo.country !== '—' ? geo.country : 'العراق',
    deviceSummary: summarizeClientDevice(),
    timestamp: new Date().toISOString(),
  };

  const db = readStaticDb();
  db.visitors.unshift(visitor);
  if (db.visitors.length > 500) {
    db.visitors = db.visitors.slice(0, 500);
  }
  writeStaticDb(db);

  return {
    ok: true,
    session: {
      token: `static-gps-${visitor.id}`,
      visitor,
    },
  };
}

export async function verifyLiveLocation(
  gpsToken: string,
  lat: number,
  lng: number
): Promise<boolean> {
  if (isPointInIraqPolygon(lat, lng)) {
    return true;
  }

  if (!detectedStaticMode) {
    const res = await fetch('/api/visitors/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify({ lat, lng }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { valid?: boolean };
    return Boolean(data.valid);
  }

  const geo = await reverseGeocodeClient(lat, lng);
  return isLocationInIraq(lat, lng, geo.countryCode);
}

export async function fetchCatalog(
  gpsToken: string
): Promise<{ settings: StoreSettings; products: Product[] } | null> {
  if (!detectedStaticMode) {
    const res = await fetch('/api/public/catalog', {
      headers: { 'x-gps-token': gpsToken },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      settings: data.settings,
      products: Array.isArray(data.products) ? data.products : [],
    };
  }

  const db = readStaticDb();
  return {
    settings: db.settings,
    products: db.products.filter((p) => p.active),
  };
}

export async function submitOrder(
  gpsSession: GpsSession,
  payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    notes: string;
    items: Array<{ productId: string; quantity: number }>;
  }
): Promise<Order> {
  if (!detectedStaticMode) {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gps-token': gpsSession.token,
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok || !data.order) {
      throw new Error(data.error || 'تعذر إرسال الطلب.');
    }
    return data.order as Order;
  }

  const db = readStaticDb();
  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const rawItem of payload.items) {
    const product = db.products.find((p) => p.id === rawItem.productId && p.active);
    if (!product) {
      throw new Error('أحد المنتجات غير متوفر حالياً.');
    }
    const qty = Math.floor(Number(rawItem.quantity) || 0);
    if (qty <= 0) {
      throw new Error('بيانات عناصر السلة غير صالحة.');
    }
    if (product.stock < qty) {
      throw new Error(`الكمية المطلوبة من "${product.name}" غير متوفرة في المخزون.`);
    }
    orderItems.push({
      productId: product.id,
      name: product.name,
      oemNumber: product.oemNumber,
      quantity: qty,
      unitPrice: product.price,
    });
    subtotal += product.price * qty;
  }

  for (const item of orderItems) {
    const target = db.products.find((p) => p.id === item.productId);
    if (target) {
      target.stock = Math.max(0, target.stock - item.quantity);
    }
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const shippingFee =
    subtotal >= db.settings.freeShippingThreshold ? 0 : db.settings.shippingFee;
  const total = Math.round((subtotal + shippingFee) * 100) / 100;

  const order: Order = {
    id: makeClientId('ord'),
    orderNumber: `AP-${1001 + db.orders.length}`,
    customerName: payload.customerName.trim(),
    customerPhone: payload.customerPhone.trim(),
    deliveryAddress:
      payload.deliveryAddress.trim() || gpsSession.visitor.locationName || 'حسب موقع GPS',
    notes: payload.notes.trim(),
    lat: gpsSession.visitor.lat,
    lng: gpsSession.visitor.lng,
    locationName: gpsSession.visitor.locationName,
    items: orderItems,
    subtotal,
    shippingFee,
    total,
    status: 'جديد',
    createdAt: new Date().toISOString(),
  };

  db.orders.unshift(order);
  writeStaticDb(db);
  return order;
}

export async function fetchAdminStatus(
  gpsToken: string,
  adminToken: string | null
): Promise<{ gpsDenied?: boolean; configured: boolean; authenticated: boolean }> {
  if (!detectedStaticMode) {
    const headers: Record<string, string> = { 'x-gps-token': gpsToken };
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
    const res = await fetch('/api/admin/status', { headers });
    if (res.status === 403) {
      return { gpsDenied: true, configured: true, authenticated: false };
    }
    const data = await res.json();
    return {
      configured: Boolean(data.configured),
      authenticated: Boolean(data.authenticated),
    };
  }

  const db = readStaticDb();
  const savedToken = window.sessionStorage.getItem(STATIC_ADMIN_TOKEN_KEY);
  return {
    configured: Boolean(db.adminPasswordHash),
    authenticated: Boolean(adminToken && savedToken && adminToken === savedToken),
  };
}

export async function claimOrLoginAdmin(
  gpsToken: string,
  isConfigured: boolean,
  password: string
): Promise<{ gpsDenied?: boolean; token: string }> {
  if (!detectedStaticMode) {
    const endpoint = isConfigured ? '/api/admin/login' : '/api/admin/claim';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify({ password }),
    });
    if (res.status === 403) {
      return { gpsDenied: true, token: '' };
    }
    const data = await res.json();
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'فشل التحقق من كلمة المرور.');
    }
    return { token: data.token as string };
  }

  const db = readStaticDb();
  if (!isConfigured) {
    if (db.adminPasswordHash) {
      throw new Error('تم إعداد كلمة مرور الإدارة مسبقاً.');
    }
    if (password.length < 6) {
      throw new Error('يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.');
    }
    db.adminPasswordHash = await hashStaticPassword(password);
    writeStaticDb(db);
  } else {
    if (!db.adminPasswordHash) {
      throw new Error('يرجى تعيين كلمة مرور الإدارة أولاً.');
    }
    const ok = await verifyStaticPassword(password, db.adminPasswordHash);
    if (!ok) {
      throw new Error('كلمة المرور غير صحيحة.');
    }
  }

  const token = makeClientId('adm');
  window.sessionStorage.setItem(STATIC_ADMIN_TOKEN_KEY, token);
  return { token };
}

export async function fetchAdminDashboard(
  gpsToken: string,
  adminToken: string
): Promise<{
  gpsDenied?: boolean;
  unauthorized?: boolean;
  settings: StoreSettings;
  products: Product[];
  visitors: VisitorLog[];
  orders: Order[];
}> {
  if (!detectedStaticMode) {
    const res = await fetch('/api/admin/dashboard', {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
    });
    if (res.status === 403) {
      return {
        gpsDenied: true,
        settings: DEFAULT_STORE_SETTINGS,
        products: [],
        visitors: [],
        orders: [],
      };
    }
    if (res.status === 401) {
      return {
        unauthorized: true,
        settings: DEFAULT_STORE_SETTINGS,
        products: [],
        visitors: [],
        orders: [],
      };
    }
    const data = await res.json();
    return {
      settings: data.settings,
      products: data.products || [],
      visitors: data.visitors || [],
      orders: data.orders || [],
    };
  }

  const db = readStaticDb();
  return {
    settings: db.settings,
    products: db.products,
    visitors: db.visitors,
    orders: db.orders,
  };
}

export async function uploadAdminImage(
  gpsToken: string,
  adminToken: string,
  payload: { filename: string; mimeType: string; base64Data: string }
): Promise<{ gpsDenied?: boolean; imageUrl: string }> {
  if (!detectedStaticMode) {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 403) {
      return { gpsDenied: true, imageUrl: '' };
    }
    const data = await res.json();
    if (!res.ok || !data.imageUrl) {
      throw new Error(data.error || 'فشل رفع الصورة.');
    }
    return { imageUrl: data.imageUrl as string };
  }

  if (!isSafeImageUrl(payload.base64Data)) {
    throw new Error('صيغة الصورة غير مدعومة.');
  }
  return { imageUrl: payload.base64Data };
}

export async function saveAdminProduct(
  gpsToken: string,
  adminToken: string,
  isNew: boolean,
  productId: string | undefined,
  payload: Partial<Product>
): Promise<{ gpsDenied?: boolean }> {
  if (!detectedStaticMode) {
    const url = isNew ? '/api/products' : `/api/products/${productId}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify(payload),
    });
    if (res.status === 403) return { gpsDenied: true };
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'فشل حفظ المنتج.');
    return {};
  }

  const db = readStaticDb();
  if (isNew) {
    const nextProduct: Product = {
      id: makeClientId('part'),
      name: String(payload.name || '').trim(),
      oemNumber: String(payload.oemNumber || '').trim(),
      category: String(payload.category || 'نظام المكابح'),
      carBrand: String(payload.carBrand || 'تويوتا'),
      compatibility: String(payload.compatibility || '').trim(),
      price: Number(payload.price) || 1,
      oldPrice: payload.oldPrice ? Number(payload.oldPrice) : null,
      stock: Math.max(0, Math.floor(Number(payload.stock) || 0)),
      imageUrl: String(payload.imageUrl || '').trim(),
      fallbackVisual: payload.fallbackVisual || 'brake',
      description: String(payload.description || '').trim(),
      warrantyMonths: Math.max(0, Math.floor(Number(payload.warrantyMonths) || 12)),
      active: payload.active !== false,
      updatedAt: new Date().toISOString(),
    };
    db.products.unshift(nextProduct);
  } else {
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error('المنتج غير موجود.');
    db.products[idx] = {
      ...db.products[idx],
      ...payload,
      updatedAt: new Date().toISOString(),
    };
  }
  writeStaticDb(db);
  return {};
}

export async function deleteAdminProduct(
  gpsToken: string,
  adminToken: string,
  productId: string
): Promise<{ gpsDenied?: boolean }> {
  if (!detectedStaticMode) {
    const res = await fetch(`/api/products/${productId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
    });
    if (res.status === 403) return { gpsDenied: true };
    if (!res.ok) throw new Error('تعذر الحذف.');
    return {};
  }

  const db = readStaticDb();
  db.products = db.products.filter((p) => p.id !== productId);
  writeStaticDb(db);
  return {};
}

export async function saveAdminSettings(
  gpsToken: string,
  adminToken: string,
  settings: StoreSettings
): Promise<{ gpsDenied?: boolean }> {
  if (!detectedStaticMode) {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify(settings),
    });
    if (res.status === 403) return { gpsDenied: true };
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'فشل حفظ الإعدادات.');
    return {};
  }

  const db = readStaticDb();
  db.settings = { ...settings };
  writeStaticDb(db);
  return {};
}

export async function updateAdminOrderStatus(
  gpsToken: string,
  adminToken: string,
  orderId: string,
  status: OrderStatus
): Promise<{ gpsDenied?: boolean }> {
  if (!detectedStaticMode) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
      body: JSON.stringify({ status }),
    });
    if (res.status === 403) return { gpsDenied: true };
    if (!res.ok) throw new Error('فشل التحديث.');
    return {};
  }

  const db = readStaticDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('الطلب غير موجود.');
  order.status = status;
  writeStaticDb(db);
  return {};
}

export async function deleteAdminVisitor(
  gpsToken: string,
  adminToken: string,
  visitorId: string
): Promise<{ gpsDenied?: boolean }> {
  if (!detectedStaticMode) {
    const res = await fetch(`/api/visitors/${visitorId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-gps-token': gpsToken,
      },
    });
    if (res.status === 403) return { gpsDenied: true };
    return {};
  }

  const db = readStaticDb();
  db.visitors = db.visitors.filter((v) => v.id !== visitorId);
  writeStaticDb(db);
  return {};
}
