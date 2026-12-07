import type { CartItem, Product, VisitorLog } from '../types/store';

export interface ProductFilterCriteria {
  search: string;
  category: string;
  carBrand: string;
  onlyInStock?: boolean;
}

export function filterProducts(
  products: Product[],
  criteria: ProductFilterCriteria
): Product[] {
  const query = criteria.search.trim().toLowerCase();
  const category = criteria.category.trim();
  const carBrand = criteria.carBrand.trim();

  return products.filter((product) => {
    if (!product.active) return false;
    if (criteria.onlyInStock && product.stock <= 0) return false;

    if (category && category !== 'الكل' && product.category !== category) {
      return false;
    }

    if (carBrand && carBrand !== 'الكل' && product.carBrand !== carBrand) {
      return false;
    }

    if (query) {
      const haystack = [
        product.name,
        product.oemNumber,
        product.carBrand,
        product.compatibility,
        product.category,
        product.description,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  remainingForFreeShipping: number;
}

export function calculateCartTotals(
  items: CartItem[],
  freeShippingThreshold: number,
  baseShippingFee: number
): CartTotals {
  let itemCount = 0;
  let subtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    const price = Math.max(0, Number(item.product.price) || 0);
    itemCount += qty;
    subtotal += qty * price;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const qualifiesFree = subtotal === 0 || subtotal >= freeShippingThreshold;
  const shippingFee = qualifiesFree ? 0 : Math.max(0, baseShippingFee);
  const total = Math.round((subtotal + shippingFee) * 100) / 100;
  const remainingForFreeShipping =
    subtotal >= freeShippingThreshold
      ? 0
      : Math.max(0, Math.round((freeShippingThreshold - subtotal) * 100) / 100);

  return {
    itemCount,
    subtotal,
    shippingFee,
    total,
    remainingForFreeShipping,
  };
}

export function formatPrice(amount: number, currency = 'د.ع'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
  return `${formatted} ${currency}`;
}

export function formatCoords(lat: number, lng: number): string {
  if (!isValidCoordinates(lat, lng)) return '—';
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function isValidCoordinates(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

// Clockwise refined polygon of Iraq's international borders (lat, lng)
const IRAQ_BORDER_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [37.1, 42.36],
  [37.2, 42.58],
  [37.38, 42.85],
  [37.35, 43.55],
  [37.32, 44.2],
  [37.15, 44.8],
  [36.65, 45.05],
  [35.85, 46.15],
  [35.15, 46.25],
  [34.5, 45.5],
  [34.35, 45.5],
  [33.75, 45.55],
  [33.1, 46.05],
  [32.6, 46.5],
  [31.95, 47.45],
  [31.0, 47.85],
  [30.4, 48.1],
  [29.85, 48.65],
  [29.99, 48.1],
  [30.0, 47.92],
  [30.09, 47.71],
  [30.06, 47.42],
  [29.1, 46.55],
  [29.05, 45.5],
  [29.3, 44.3],
  [30.5, 42.2],
  [31.65, 40.4],
  [32.15, 39.2],
  [33.35, 38.79],
  [34.42, 41.01],
  [35.7, 41.35],
  [36.5, 41.55],
  [36.85, 42.1],
];

export function isPointInIraqPolygon(lat: number, lng: number): boolean {
  if (!isValidCoordinates(lat, lng)) return false;
  if (lat < 29.0 || lat > 37.45 || lng < 38.75 || lng > 48.75) {
    return false;
  }

  let inside = false;
  for (let i = 0, j = IRAQ_BORDER_POLYGON.length - 1; i < IRAQ_BORDER_POLYGON.length; j = i++) {
    const [yi, xi] = IRAQ_BORDER_POLYGON[i];
    const [yj, xj] = IRAQ_BORDER_POLYGON[j];

    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isLocationInIraq(lat: number, lng: number, countryCode?: string): boolean {
  if (!isValidCoordinates(lat, lng)) return false;
  const normalized = typeof countryCode === 'string' ? countryCode.trim().toLowerCase() : '';
  if (normalized) {
    return normalized === 'iq';
  }
  return isPointInIraqPolygon(lat, lng);
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('./src/assets/') ||
    trimmed.startsWith('/uploads/')
  ) {
    return !trimmed.includes('..');
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveAssetUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) {
    return `.${trimmed}`;
  }
  return trimmed;
}

export interface ProductValidationResult {
  valid: boolean;
  error?: string;
}

export function validateProductInput(input: {
  name: string;
  oemNumber: string;
  category: string;
  carBrand: string;
  price: number;
  stock: number;
  imageUrl: string;
}): ProductValidationResult {
  if (!input.name.trim()) {
    return { valid: false, error: 'اسم القطعة مطلوب.' };
  }
  if (!input.oemNumber.trim()) {
    return { valid: false, error: 'رقم القطعة (OEM) مطلوب.' };
  }
  if (!input.category.trim()) {
    return { valid: false, error: 'التصنيف مطلوب.' };
  }
  if (!input.carBrand.trim()) {
    return { valid: false, error: 'ماركة السيارة مطلوبة.' };
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return { valid: false, error: 'يجب أن يكون السعر أكبر من صفر.' };
  }
  if (!Number.isFinite(input.stock) || input.stock < 0) {
    return { valid: false, error: 'المخزون يجب أن يكون صفراً أو أكثر.' };
  }
  if (!isSafeImageUrl(input.imageUrl)) {
    return { valid: false, error: 'رابط الصورة غير صالح.' };
  }
  return { valid: true };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildVisitorCsv(visitors: VisitorLog[]): string {
  const headers = [
    'ID',
    'Timestamp',
    'Location',
    'City',
    'Country',
    'Latitude',
    'Longitude',
    'Accuracy_m',
    'Device',
  ];
  const rows = visitors.map((v) =>
    [
      v.id,
      v.timestamp,
      v.locationName,
      v.city,
      v.country,
      v.lat.toFixed(6),
      v.lng.toFixed(6),
      Math.round(v.accuracy),
      v.deviceSummary,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export interface LocationShareLinks {
  valid: boolean;
  coordsText: string;
  wazeUrl: string;
  googleMapsUrl: string;
  openStreetMapUrl: string;
  whatsappUrl: string;
  shareText: string;
}

export function buildLocationShareLinks(
  lat: number,
  lng: number,
  label?: string
): LocationShareLinks {
  if (!isValidCoordinates(lat, lng)) {
    return {
      valid: false,
      coordsText: '—',
      wazeUrl: '#',
      googleMapsUrl: '#',
      openStreetMapUrl: '#',
      whatsappUrl: '#',
      shareText: '',
    };
  }

  const latStr = lat.toFixed(6);
  const lngStr = lng.toFixed(6);
  const coordsText = `${latStr}, ${lngStr}`;
  const wazeUrl = `https://waze.com/ul?ll=${latStr},${lngStr}&navigate=yes`;
  const googleMapsUrl = `https://www.google.com/maps?q=${latStr},${lngStr}`;
  const openStreetMapUrl = `https://www.openstreetmap.org/?mlat=${latStr}&mlon=${lngStr}#map=15/${latStr}/${lngStr}`;

  const cleanLabel = typeof label === 'string' ? label.trim() : '';
  const lines = [
    cleanLabel ? `الموقع: ${cleanLabel}` : 'الموقع الجغرافي المحدد',
    `الإحداثيات: ${coordsText}`,
    `خرائط جوجل: ${googleMapsUrl}`,
    `ويز (Waze): ${wazeUrl}`,
  ];
  const shareText = lines.join('\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return {
    valid: true,
    coordsText,
    wazeUrl,
    googleMapsUrl,
    openStreetMapUrl,
    whatsappUrl,
    shareText,
  };
}

