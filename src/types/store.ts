export interface Product {
  id: string;
  name: string;
  oemNumber: string;
  category: string;
  carBrand: string;
  compatibility: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  imageUrl: string;
  fallbackVisual:
    | 'spark_plugs'
    | 'timing_belt'
    | 'brake'
    | 'filter'
    | 'suspension'
    | 'headlight'
    | 'wheel'
    | 'alternator'
    | 'battery'
    | 'radiator'
    | 'clutch'
    | 'fuel_pump'
    | 'sensor'
    | 'wiper';
  description: string;
  warrantyMonths: number;
  active: boolean;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  currency: string;
  topBannerText: string;
  freeShippingThreshold: number;
  shippingFee: number;
  gpsGateMessage: string;
}

export interface VisitorLog {
  id: string;
  lat: number;
  lng: number;
  accuracy: number;
  locationName: string;
  city: string;
  country: string;
  deviceSummary: string;
  timestamp: string;
}

export type OrderStatus = 'جديد' | 'قيد التجهيز' | 'تم الشحن' | 'مكتمل' | 'ملغي';

export interface OrderItem {
  productId: string;
  name: string;
  oemNumber: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  lat: number;
  lng: number;
  locationName: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface GpsSession {
  token: string;
  visitor: VisitorLog;
}
