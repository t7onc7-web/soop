import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

interface ProductRecord {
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

interface StoreSettingsRecord {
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

interface VisitorRecord {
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

interface OrderItemRecord {
  productId: string;
  name: string;
  oemNumber: string;
  quantity: number;
  unitPrice: number;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
  lat: number;
  lng: number;
  locationName: string;
  items: OrderItemRecord[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: 'جديد' | 'قيد التجهيز' | 'تم الشحن' | 'مكتمل' | 'ملغي';
  createdAt: string;
}

interface DatabaseSchema {
  adminPasswordHash: string | null;
  settings: StoreSettingsRecord;
  products: ProductRecord[];
  visitors: VisitorRecord[];
  orders: OrderRecord[];
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function createSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    adminPasswordHash: null,
    settings: {
      storeName: 'أوتو بارت',
      heroTitle: 'قطع غيار أصلية بدقة المصنع وتوصيل مباشر لموقعك',
      heroSubtitle:
        'تصفح تشكيلة قطع غيار معتمدة لأنظمة المكابح، المحرك، التعليق والإضاءة مع ضمان الوكيل ومطابقة رقم الهيكل.',
      heroImageUrl: '/src/assets/images/hero_auto_parts_1796569538506.jpg',
      currency: 'د.ع',
      topBannerText: 'شحن مجاني للطلبات فوق 150,000 د.ع · توصيل سريع لجميع المحافظات حسب موقعك الجغرافي',
      freeShippingThreshold: 150000,
      shippingFee: 10000,
      gpsGateMessage:
        'نعتذر مسبقاً من عملائنا خارج العراق؛ البيع والتوصيل في هذا المتجر متاحان حصراً داخل جمهورية العراق لعدم شمول التوصيل لدى شركات النقل إلى خارج العراق. للمتابعة والدخول يرجى تفعيل الموقع (GPS).',
    },
    products: [
      {
        id: 'part-1',
        name: 'طقم هوبات وفحمات مكابح سيراميك أمامي',
        oemNumber: 'BRK-4402-OEM',
        category: 'نظام المكابح',
        carBrand: 'تويوتا',
        compatibility: 'تويوتا كامري 2018–2025 · أفالون',
        price: 195000,
        oldPrice: 230000,
        stock: 14,
        imageUrl: '/src/assets/images/part_brake_kit_1796569538190.jpg',
        fallbackVisual: 'brake',
        description:
          'طقم هوبات مهواة ومثقوبة لتبديد الحرارة مع كليبر عالي الأداء وفحمات سيراميك خالية من الغبار والضجيج.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-2',
        name: 'طقم فلتر زيت المحرك وفلتر الهواء الرياضي',
        oemNumber: 'FLT-9018-SY',
        category: 'المحرك والفلاتر',
        carBrand: 'هيونداي',
        compatibility: 'هيونداي سوناتا · إلنترا · توسان 2020–2025',
        price: 45000,
        oldPrice: 58000,
        stock: 42,
        imageUrl: '/src/assets/images/part_oil_filter_1796569539224.jpg',
        fallbackVisual: 'filter',
        description:
          'فلتر زيت صناعي عالي الكثافة مع فلتر هواء عالي التدفق يحسن استجابة المحرك ويطيل عمر الزيت.',
        warrantyMonths: 12,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-3',
        name: 'مساعد أمامي هيدروليكي مع يايات ضغط',
        oemNumber: 'SUS-3310-HD',
        category: 'نظام التعليق',
        carBrand: 'نيسان',
        compatibility: 'نيسان ألتيما · ماكسيما 2019–2024',
        price: 165000,
        oldPrice: null,
        stock: 9,
        imageUrl: '/src/assets/images/part_shock_absorber_1796569539078.jpg',
        fallbackVisual: 'suspension',
        description:
          'مساعد تعليق أمامي متكامل لامتصاص الصدمات بثبات عالٍ على المنعطفات والطرق الوعرة.',
        warrantyMonths: 18,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-4',
        name: 'شمعة إضاءة أمامية LED ماتريكس كاملة',
        oemNumber: 'LGT-7740-MX',
        category: 'الإضاءة والكهرباء',
        carBrand: 'مرسيدس',
        compatibility: 'مرسيدس E-Class / C-Class 2020–2025',
        price: 480000,
        oldPrice: 540000,
        stock: 6,
        imageUrl: '/src/assets/images/part_led_headlight_1796569538840.jpg',
        fallbackVisual: 'headlight',
        description:
          'وحدة إضاءة أمامية بتقنية LED Matrix عالية السطوع مع عدسات بروجكتور أصلية ومقاومة للماء.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-5',
        name: 'جنط ألمنيوم مطروق 19 إنش رمادي مطفي',
        oemNumber: 'WHL-1905-FG',
        category: 'الإطارات والجنوط',
        carBrand: 'فورد',
        compatibility: 'فورد موستانج · إكسبلورر 5×114.3',
        price: 360000,
        oldPrice: 410000,
        stock: 8,
        imageUrl: '/src/assets/images/part_alloy_wheel_1796569539844.jpg',
        fallbackVisual: 'wheel',
        description:
          'جنط رياضي خفيف الوزن مصنوع من الألمنيوم المطروق لتقليل الوزن غير المعلق وتحسين الثبات.',
        warrantyMonths: 36,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-6',
        name: 'مجموعة صيانة شاملة للمحرك والتعليق',
        oemNumber: 'KIT-8820-PRO',
        category: 'المحرك والفلاتر',
        carBrand: 'تويوتا',
        compatibility: 'تويوتا لاندكروزر · هايلكس V6',
        price: 590000,
        oldPrice: 660000,
        stock: 5,
        imageUrl: '/src/assets/images/hero_auto_parts_1796569538506.jpg',
        fallbackVisual: 'filter',
        description:
          'باقة صيانة كبرى تشمل هوب مهوى وبستم محرك وفلتر زيت ومساعدين رياضيين بجودة الوكالة.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-7',
        name: 'طقم بواجي إيريديوم ليزر (4 حبات)',
        oemNumber: 'SPK-5504-IR',
        category: 'الإضاءة والكهرباء',
        carBrand: 'كيا',
        compatibility: 'كيا سبورتاج · سيراتو · K5 2019–2025',
        price: 62000,
        oldPrice: null,
        stock: 28,
        imageUrl: '',
        fallbackVisual: 'spark_plugs',
        description:
          'شمعات احتراق برأس إيريديوم دقيق لاشتعال أسرع وتوفير الوقود وتقليل الاهتزاز.',
        warrantyMonths: 12,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-8',
        name: 'طقم سير تايمنج مع شداد وبكرة أصلية',
        oemNumber: 'TMB-2090-KT',
        category: 'المحرك والفلاتر',
        carBrand: 'نيسان',
        compatibility: 'نيسان باثفايندر · إكس تريل 2017–2024',
        price: 135000,
        oldPrice: 155000,
        stock: 11,
        imageUrl: '',
        fallbackVisual: 'timing_belt',
        description:
          'سير توقيت مقوى بالألياف الحرارية مع بكرات شداد معدنية صامتة لمزامنة عمود الكامات بدقة.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-9',
        name: 'دينمو شحن أصلي 150 أمبير عالي التحمل',
        oemNumber: 'ALT-6120-HD',
        category: 'الإضاءة والكهرباء',
        carBrand: 'تويوتا',
        compatibility: 'تويوتا كورولا · كامري · راف فور 2018–2024',
        price: 275000,
        oldPrice: null,
        stock: 7,
        imageUrl: '',
        fallbackVisual: 'alternator',
        description:
          'مولد كهربائي أصلي بلفائف نحاسية معزولة حرارياً لتوفير شحن مستقر للبطارية وأنظمة السيارة.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-10',
        name: 'بطارية سيارة AGM 80 أمبير مقاومة للحرارة',
        oemNumber: 'BAT-8002-AGM',
        category: 'الإضاءة والكهرباء',
        carBrand: 'هيونداي',
        compatibility: 'هيونداي سانتافي · أزيرا · سوناتا',
        price: 185000,
        oldPrice: 210000,
        stock: 16,
        imageUrl: '',
        fallbackVisual: 'battery',
        description:
          'بطارية جافة بتقنية AGM مصممة لتحمل درجات الحرارة العالية مع تيار تشغيل بارد مرتفع.',
        warrantyMonths: 18,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-11',
        name: 'رديتر تبريد ألمنيوم مزدوج المراوح',
        oemNumber: 'RAD-3044-AL',
        category: 'المحرك والفلاتر',
        carBrand: 'كيا',
        compatibility: 'كيا سورينتو · تيلورايد · K5 2020–2025',
        price: 240000,
        oldPrice: null,
        stock: 8,
        imageUrl: '',
        fallbackVisual: 'radiator',
        description:
          'مشع تبريد ألمنيوم عالي الكفاءة مع قنوات تدفق موسعة لحماية المحرك في الأجواء الحارة.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-12',
        name: 'طقم كلتش وديسك مع رولمان بلي أصلي',
        oemNumber: 'CLT-4110-MK',
        category: 'المحرك والفلاتر',
        carBrand: 'شيفروليه',
        compatibility: 'شيفروليه كروز · أفيو · ماليبو',
        price: 215000,
        oldPrice: 250000,
        stock: 10,
        imageUrl: '',
        fallbackVisual: 'clutch',
        description:
          'مجموعة قابض متكاملة لنقل عزم سلس بدون انزلاق أو اهتزاز عند تبديل السرعات.',
        warrantyMonths: 18,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-13',
        name: 'طرمبة بنزين إلكترونية مع العوامة والفلتر',
        oemNumber: 'FPM-7205-EF',
        category: 'المحرك والفلاتر',
        carBrand: 'تويوتا',
        compatibility: 'تويوتا لاندكروزر · برادو · فورتشنر',
        price: 190000,
        oldPrice: null,
        stock: 12,
        imageUrl: '',
        fallbackVisual: 'fuel_pump',
        description:
          'مضخة وقود كهربائية بضغط ثابت لضمان احتراق مثالي واستجابة فورية لدواسة الوقود.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-14',
        name: 'حساس أكسجين وعادم أصلي عالي الدقة',
        oemNumber: 'SNS-1180-OX',
        category: 'الإضاءة والكهرباء',
        carBrand: 'فورد',
        compatibility: 'فورد تورس · فيوجن · إيدج 2016–2023',
        price: 95000,
        oldPrice: null,
        stock: 19,
        imageUrl: '',
        fallbackVisual: 'sensor',
        description:
          'حساس قياس نسبة الأكسجين في العادم لتقليل استهلاك الوقود وإطفاء لمبة فحص المحرك.',
        warrantyMonths: 12,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-15',
        name: 'فحمات مكابح خلفية سيراميك مقاومة للحرارة',
        oemNumber: 'BRK-2285-RR',
        category: 'نظام المكابح',
        carBrand: 'كيا',
        compatibility: 'كيا K5 · أوبتيما · كادينزا 2018–2025',
        price: 85000,
        oldPrice: 105000,
        stock: 25,
        imageUrl: '/src/assets/images/part_brake_kit_1796569538190.jpg',
        fallbackVisual: 'brake',
        description:
          'لقم مكابح خلفية بمركب سيراميكي ناعم على الهوبات ويمنح مسافة توقف قصيرة وآمنة.',
        warrantyMonths: 12,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-16',
        name: 'مقصات وذراع توازن أمامي سفلي (طقم يمين ويسار)',
        oemNumber: 'SUS-6640-CA',
        category: 'نظام التعليق',
        carBrand: 'شيفروليه',
        compatibility: 'شيفروليه تاهو · سلفرادو · ماليبو',
        price: 260000,
        oldPrice: null,
        stock: 7,
        imageUrl: '/src/assets/images/part_shock_absorber_1796569539078.jpg',
        fallbackVisual: 'suspension',
        description:
          'طقم مقصات أمامية مع ركبة وبوشات مطاطية مقواة لعزل اهتزازات الطريق واستقامة العجلات.',
        warrantyMonths: 24,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-17',
        name: 'طقم مساحات زجاج أمامية سيليكون هجينة',
        oemNumber: 'WPR-1022-HY',
        category: 'الإضاءة والكهرباء',
        carBrand: 'مرسيدس',
        compatibility: 'مرسيدس جميع الفئات 2018–2025',
        price: 38000,
        oldPrice: null,
        stock: 35,
        imageUrl: '',
        fallbackVisual: 'wiper',
        description:
          'مساحات سيليكون مرنة لمسح صامت ونظيف في الأمطار والغبار دون خدش الزجاج.',
        warrantyMonths: 12,
        active: true,
        updatedAt: now,
      },
      {
        id: 'part-18',
        name: 'جنط رياضي 18 إنش ألمنيوم مقوى',
        oemNumber: 'WHL-1804-SP',
        category: 'الإطارات والجنوط',
        carBrand: 'هيونداي',
        compatibility: 'هيونداي إلنترا · سوناتا · كونا 5×114.3',
        price: 310000,
        oldPrice: 345000,
        stock: 10,
        imageUrl: '/src/assets/images/part_alloy_wheel_1796569539844.jpg',
        fallbackVisual: 'wheel',
        description:
          'جنط رياضي متوازن عالي الصلابة بمقاس 18 إنش يجمع بين الخفة والمظهر العصري.',
        warrantyMonths: 36,
        active: true,
        updatedAt: now,
      },
    ],
    visitors: [],
    orders: [],
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

function writeDb(db: DatabaseSchema): void {
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPasscode(password: string, envPasscode: string): boolean {
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(envPasscode, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface TokenPayload {
  type: 'admin' | 'gps';
  sub: string;
  lat?: number;
  lng?: number;
  countryCode?: string;
  locationName?: string;
  exp: number;
}

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string, expectedType: 'admin' | 'gps'): TokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (parsed.type !== expectedType) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getBearerToken(req: Request): string {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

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

function isPointInIraqPolygon(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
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

function isLocationInIraq(lat: number, lng: number, countryCode?: string): boolean {
  const normalized = typeof countryCode === 'string' ? countryCode.trim().toLowerCase() : '';
  if (normalized) {
    return normalized === 'iq';
  }
  return isPointInIraqPolygon(lat, lng);
}

function requireIraqGps(req: Request, res: Response, next: NextFunction): void {
  const gpsToken = String(req.headers['x-gps-token'] || '');
  const verified = verifyToken(gpsToken, 'gps');
  if (
    !verified ||
    typeof verified.lat !== 'number' ||
    typeof verified.lng !== 'number' ||
    verified.countryCode !== 'iq' ||
    !isLocationInIraq(verified.lat, verified.lng, verified.countryCode)
  ) {
    res.status(403).json({
      error: 'لا يمكن فتح المتجر إلا بعد تفعيل GPS والتحقق من وجودك داخل العراق.',
      code: 'GPS_REQUIRED',
    });
    return;
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  const verified = verifyToken(token, 'admin');
  if (!verified) {
    res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول للوحة الإدارة.' });
    return;
  }
  next();
}

function isSafeImagePath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function summarizeUserAgent(ua: string): string {
  if (!ua) return 'متصفح غير معروف';
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const os = /iPhone|iPad/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'جهاز';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
      ? 'Chrome'
      : /Safari\//i.test(ua)
        ? 'Safari'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : 'Browser';
  return `${isMobile ? 'جوال' : 'كمبيوتر'} · ${os} (${browser})`;
}

async function reverseGeocode(
  lat: number,
  lng: number
): Promise<{ locationName: string; city: string; country: string; countryCode: string }> {
  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('lat', lat.toFixed(6));
    url.searchParams.set('lon', lng.toFixed(6));
    url.searchParams.set('accept-language', 'ar');

    const response = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'AutoPartStore/1.0 (gps-gate-verification)',
      },
      signal: AbortSignal.timeout(3500),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        display_name?: string;
        address?: Record<string, string>;
      };
      const addr = data.address || {};
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.state ||
        addr.county ||
        'منطقة محددة';
      const neighbourhood = addr.suburb || addr.neighbourhood || addr.road || '';
      const country = addr.country || '';
      const countryCode = (addr.country_code || '').trim().toLowerCase();
      const locationName =
        [neighbourhood, city, country].filter(Boolean).join('، ') ||
        data.display_name ||
        `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

      return { locationName, city, country: country || '—', countryCode };
    }
  } catch {
    // Fallback cleanly when offline or Nominatim is unreachable
  }

  return {
    locationName: `إحداثيات GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    city: 'موقع محدد عبر GPS',
    country: '—',
    countryCode: '',
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public bootstrap: only branding settings (no catalog products before GPS verification!)
  app.get('/api/public/bootstrap', (_req, res) => {
    const db = readDb();
    res.json({
      settings: db.settings,
      gpsRequired: true,
    });
  });

  // GPS Visitor Check-in: mandatory to unlock the store
  app.post('/api/visitors/checkin', async (req, res) => {
    const { lat, lng, accuracy } = req.body ?? {};
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'إحداثيات الموقع (GPS) غير صالحة.' });
      return;
    }

    const safeAccuracy =
      typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0
        ? Math.round(accuracy)
        : 0;

    const geo = await reverseGeocode(lat, lng);
    if (!isLocationInIraq(lat, lng, geo.countryCode)) {
      res.status(403).json({
        error:
          'نعتذر منك، خدماتنا والبيع متاحان حصراً داخل جمهورية العراق فقط لعدم شمول التوصيل لدى شركات الشحن إلى خارج العراق.',
        outsideIraq: true,
        detectedCountry: geo.country !== '—' ? geo.country : '',
      });
      return;
    }

    const visitor: VisitorRecord = {
      id: `vis-${crypto.randomUUID().slice(0, 8)}`,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      accuracy: safeAccuracy,
      locationName: geo.locationName,
      city: geo.city,
      country: geo.country !== '—' ? geo.country : 'العراق',
      deviceSummary: summarizeUserAgent(req.headers['user-agent'] || ''),
      timestamp: new Date().toISOString(),
    };

    const db = readDb();
    db.visitors.unshift(visitor);
    if (db.visitors.length > 500) {
      db.visitors = db.visitors.slice(0, 500);
    }
    writeDb(db);

    const token = signToken({
      type: 'gps',
      sub: visitor.id,
      lat: visitor.lat,
      lng: visitor.lng,
      countryCode: 'iq',
      locationName: visitor.locationName,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, visitor });
  });

  // Lightweight live GPS verification for 5-second active session checks (does not duplicate visitor logs)
  app.post('/api/visitors/verify', requireIraqGps, async (req, res) => {
    const { lat, lng } = req.body ?? {};
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ valid: false, error: 'إحداثيات غير صالحة.' });
      return;
    }

    if (isPointInIraqPolygon(lat, lng)) {
      res.json({ valid: true, outsideIraq: false });
      return;
    }

    const geo = await reverseGeocode(lat, lng);
    const inIraq = isLocationInIraq(lat, lng, geo.countryCode);
    if (!inIraq) {
      res.status(403).json({ valid: false, outsideIraq: true });
      return;
    }

    res.json({ valid: true, outsideIraq: false });
  });

  // Gated Store Catalog: requires valid Iraq GPS token
  app.get('/api/public/catalog', requireIraqGps, (_req, res) => {
    const db = readDb();
    res.json({
      settings: db.settings,
      products: db.products.filter((p) => p.active),
    });
  });

  // Customer Order submission (requires verified Iraq GPS session)
  app.post('/api/orders', requireIraqGps, (req, res) => {
    const gpsToken = String(req.headers['x-gps-token'] || '');
    const gpsPayload = verifyToken(gpsToken, 'gps');
    if (!gpsPayload || typeof gpsPayload.lat !== 'number' || typeof gpsPayload.lng !== 'number') {
      res.status(403).json({ error: 'يتطلب إتمام الطلب تفعيل GPS داخل العراق أولاً.' });
      return;
    }

    const { customerName, customerPhone, deliveryAddress, notes, items } = req.body ?? {};
    if (typeof customerName !== 'string' || customerName.trim().length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم الكامل.' });
      return;
    }
    if (typeof customerPhone !== 'string' || customerPhone.trim().length < 7) {
      res.status(400).json({ error: 'يرجى إدخال رقم جوال صحيح.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'سلة المشتريات فارغة.' });
      return;
    }

    const db = readDb();
    const orderItems: OrderItemRecord[] = [];
    let subtotal = 0;

    for (const rawItem of items) {
      const productId = String(rawItem?.productId || '');
      const qty = Math.floor(Number(rawItem?.quantity) || 0);
      if (!productId || qty <= 0) {
        res.status(400).json({ error: 'بيانات عناصر السلة غير صالحة.' });
        return;
      }
      const product = db.products.find((p) => p.id === productId && p.active);
      if (!product) {
        res.status(404).json({ error: 'أحد المنتجات غير متوفر حالياً.' });
        return;
      }
      if (product.stock < qty) {
        res.status(400).json({ error: `الكمية المطلوبة من "${product.name}" غير متوفرة في المخزون.` });
        return;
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

    // Decrement stock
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

    const order: OrderRecord = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber: `AP-${1001 + db.orders.length}`,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryAddress:
        typeof deliveryAddress === 'string' && deliveryAddress.trim()
          ? deliveryAddress.trim()
          : gpsPayload.locationName || 'حسب موقع GPS',
      notes: typeof notes === 'string' ? notes.trim() : '',
      lat: gpsPayload.lat,
      lng: gpsPayload.lng,
      locationName: gpsPayload.locationName || '',
      items: orderItems,
      subtotal,
      shippingFee,
      total,
      status: 'جديد',
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    writeDb(db);

    res.status(201).json({ order });
  });

  // Admin status & auth routes (also strictly gated by Iraq GPS verification)
  app.get('/api/admin/status', requireIraqGps, (req, res) => {
    const db = readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const configured = Boolean(envPasscode) || Boolean(db.adminPasswordHash);
    const token = getBearerToken(req);
    const authenticated = Boolean(verifyToken(token, 'admin'));
    res.json({
      configured,
      usingEnvPasscode: Boolean(envPasscode),
      authenticated,
    });
  });

  app.post('/api/admin/claim', requireIraqGps, (req, res) => {
    const db = readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode || db.adminPasswordHash) {
      res.status(409).json({ error: 'تم إعداد كلمة مرور الإدارة مسبقاً.' });
      return;
    }

    const password = String(req.body?.password || '');
    if (password.length < 6) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.' });
      return;
    }

    db.adminPasswordHash = hashPassword(password);
    writeDb(db);

    const token = signToken({
      type: 'admin',
      sub: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', requireIraqGps, (req, res) => {
    const password = String(req.body?.password || '');
    const db = readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    let valid = false;
    if (envPasscode) {
      valid = verifyEnvPasscode(password, envPasscode);
    } else if (db.adminPasswordHash) {
      valid = verifyScryptPassword(password, db.adminPasswordHash);
    } else {
      res.status(400).json({ error: 'يرجى تعيين كلمة مرور الإدارة أولاً.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
      return;
    }

    const token = signToken({
      type: 'admin',
      sub: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    res.json({ token });
  });

  // Protected Admin Dashboard Data
  app.get('/api/admin/dashboard', requireIraqGps, requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({
      settings: db.settings,
      products: db.products,
      visitors: db.visitors,
      orders: db.orders,
    });
  });

  // Protected Image Upload (Base64 JSON payload, strict type & path confinement)
  app.post('/api/upload', requireIraqGps, requireAdmin, (req, res) => {
    const { mimeType, base64Data } = req.body ?? {};
    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[String(mimeType || '')];
    if (!ext) {
      res.status(400).json({ error: 'صيغة الصورة غير مدعومة (JPG, PNG, WEBP فقط).' });
      return;
    }
    if (typeof base64Data !== 'string' || !base64Data.trim()) {
      res.status(400).json({ error: 'بيانات الصورة مفقودة.' });
      return;
    }

    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'حجم الصورة يجب أن لا يتجاوز 3 ميجابايت.' });
      return;
    }

    const safeFileName = `part-${crypto.randomUUID()}${ext}`;
    const resolvedTarget = path.resolve(UPLOADS_DIR, safeFileName);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسار الملف غير صالح.' });
      return;
    }

    fs.writeFileSync(resolvedTarget, buffer);
    res.status(201).json({ imageUrl: `/uploads/${safeFileName}` });
  });

  // Protected Product CRUD
  app.post('/api/products', requireIraqGps, requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const name = String(body.name || '').trim();
    const oemNumber = String(body.oemNumber || '').trim();
    const category = String(body.category || '').trim();
    const carBrand = String(body.carBrand || '').trim();
    const compatibility = String(body.compatibility || '').trim();
    const price = Number(body.price);
    const oldPrice = body.oldPrice ? Number(body.oldPrice) : null;
    const stock = Math.max(0, Math.floor(Number(body.stock) || 0));
    const imageUrl = String(body.imageUrl || '').trim();
    const description = String(body.description || '').trim();
    const warrantyMonths = Math.max(0, Math.floor(Number(body.warrantyMonths) || 12));
    const active = body.active !== false;

    if (!name || !oemNumber || !category || !carBrand || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'يرجى إكمال بيانات المنتج الأساسية والسعر بشكل صحيح.' });
      return;
    }
    if (!isSafeImagePath(imageUrl)) {
      res.status(400).json({ error: 'رابط الصورة غير آمن أو غير صالح.' });
      return;
    }

    const db = readDb();
    const product: ProductRecord = {
      id: `part-${crypto.randomUUID().slice(0, 8)}`,
      name,
      oemNumber,
      category,
      carBrand,
      compatibility: compatibility || carBrand,
      price: Math.round(price * 100) / 100,
      oldPrice: oldPrice && Number.isFinite(oldPrice) && oldPrice > price ? Math.round(oldPrice * 100) / 100 : null,
      stock,
      imageUrl,
      fallbackVisual: 'brake',
      description,
      warrantyMonths,
      active,
      updatedAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    writeDb(db);
    res.status(201).json({ product });
  });

  app.put('/api/products/:id', requireIraqGps, requireAdmin, (req, res) => {
    const db = readDb();
    const index = db.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'القطعة غير موجودة.' });
      return;
    }

    const current = db.products[index];
    const body = req.body ?? {};

    const nextImageUrl =
      body.imageUrl !== undefined ? String(body.imageUrl).trim() : current.imageUrl;
    if (!isSafeImagePath(nextImageUrl)) {
      res.status(400).json({ error: 'رابط الصورة غير صالح.' });
      return;
    }

    const nextPrice = body.price !== undefined ? Number(body.price) : current.price;
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      res.status(400).json({ error: 'السعر يجب أن يكون أكبر من صفر.' });
      return;
    }

    const rawOldPrice = body.oldPrice !== undefined ? body.oldPrice : current.oldPrice;
    const parsedOldPrice =
      rawOldPrice !== null && rawOldPrice !== '' && Number(rawOldPrice) > nextPrice
        ? Math.round(Number(rawOldPrice) * 100) / 100
        : null;

    const updated: ProductRecord = {
      ...current,
      name: body.name !== undefined ? String(body.name).trim() || current.name : current.name,
      oemNumber:
        body.oemNumber !== undefined
          ? String(body.oemNumber).trim() || current.oemNumber
          : current.oemNumber,
      category:
        body.category !== undefined
          ? String(body.category).trim() || current.category
          : current.category,
      carBrand:
        body.carBrand !== undefined
          ? String(body.carBrand).trim() || current.carBrand
          : current.carBrand,
      compatibility:
        body.compatibility !== undefined
          ? String(body.compatibility).trim()
          : current.compatibility,
      price: Math.round(nextPrice * 100) / 100,
      oldPrice: parsedOldPrice,
      stock:
        body.stock !== undefined
          ? Math.max(0, Math.floor(Number(body.stock) || 0))
          : current.stock,
      imageUrl: nextImageUrl,
      description:
        body.description !== undefined ? String(body.description).trim() : current.description,
      warrantyMonths:
        body.warrantyMonths !== undefined
          ? Math.max(0, Math.floor(Number(body.warrantyMonths) || 0))
          : current.warrantyMonths,
      active: body.active !== undefined ? Boolean(body.active) : current.active,
      updatedAt: new Date().toISOString(),
    };

    db.products[index] = updated;
    writeDb(db);
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', requireIraqGps, requireAdmin, (req, res) => {
    const db = readDb();
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== req.params.id);
    if (db.products.length === before) {
      res.status(404).json({ error: 'القطعة غير موجودة.' });
      return;
    }
    writeDb(db);
    res.json({ ok: true });
  });

  // Protected Store Settings Update
  app.put('/api/settings', requireIraqGps, requireAdmin, (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const heroImageUrl =
      body.heroImageUrl !== undefined
        ? String(body.heroImageUrl).trim()
        : db.settings.heroImageUrl;

    if (!isSafeImagePath(heroImageUrl)) {
      res.status(400).json({ error: 'رابط صورة الواجهة غير صالح.' });
      return;
    }

    db.settings = {
      storeName:
        typeof body.storeName === 'string' && body.storeName.trim()
          ? body.storeName.trim()
          : db.settings.storeName,
      heroTitle:
        typeof body.heroTitle === 'string' && body.heroTitle.trim()
          ? body.heroTitle.trim()
          : db.settings.heroTitle,
      heroSubtitle:
        typeof body.heroSubtitle === 'string' && body.heroSubtitle.trim()
          ? body.heroSubtitle.trim()
          : db.settings.heroSubtitle,
      heroImageUrl,
      currency:
        typeof body.currency === 'string' && body.currency.trim()
          ? body.currency.trim()
          : db.settings.currency,
      topBannerText:
        typeof body.topBannerText === 'string'
          ? body.topBannerText.trim()
          : db.settings.topBannerText,
      freeShippingThreshold:
        body.freeShippingThreshold !== undefined
          ? Math.max(0, Number(body.freeShippingThreshold) || 0)
          : db.settings.freeShippingThreshold,
      shippingFee:
        body.shippingFee !== undefined
          ? Math.max(0, Number(body.shippingFee) || 0)
          : db.settings.shippingFee,
      gpsGateMessage:
        typeof body.gpsGateMessage === 'string' && body.gpsGateMessage.trim()
          ? body.gpsGateMessage.trim()
          : db.settings.gpsGateMessage,
    };

    writeDb(db);
    res.json({ settings: db.settings });
  });

  // Protected GPS Visitor Logs Management
  app.delete('/api/visitors/:id', requireIraqGps, requireAdmin, (req, res) => {
    const db = readDb();
    db.visitors = db.visitors.filter((v) => v.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  app.delete('/api/visitors', requireIraqGps, requireAdmin, (_req, res) => {
    const db = readDb();
    db.visitors = [];
    writeDb(db);
    res.json({ ok: true });
  });

  // Protected Order Status Update
  app.patch('/api/orders/:id', requireIraqGps, requireAdmin, (req, res) => {
    const allowed: OrderRecord['status'][] = [
      'جديد',
      'قيد التجهيز',
      'تم الشحن',
      'مكتمل',
      'ملغي',
    ];
    const nextStatus = req.body?.status as OrderRecord['status'];
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
      return;
    }

    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }
    order.status = nextStatus;
    writeDb(db);
    res.json({ order });
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
