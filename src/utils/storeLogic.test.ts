import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocationShareLinks,
  buildVisitorCsv,
  calculateCartTotals,
  filterProducts,
  formatCoords,
  isLocationInIraq,
  isPointInIraqPolygon,
  isSafeImageUrl,
  isValidCoordinates,
  resolveAssetUrl,
  validateProductInput,
} from './storeLogic';
import type { Product, VisitorLog } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'طقم هوبات مكابح سيراميك',
    oemNumber: 'BRK-101',
    category: 'نظام المكابح',
    carBrand: 'تويوتا',
    compatibility: 'كامري 2020-2025',
    price: 450,
    oldPrice: 520,
    stock: 10,
    imageUrl: '/src/assets/images/part_brake_kit_1796569538190.jpg',
    fallbackVisual: 'brake',
    description: 'هوبات أمامية مهواة',
    warrantyMonths: 24,
    active: true,
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'p2',
    name: 'فلتر زيت رياضي',
    oemNumber: 'FLT-202',
    category: 'المحرك والفلاتر',
    carBrand: 'هيونداي',
    compatibility: 'سوناتا 2022',
    price: 120,
    oldPrice: null,
    stock: 0,
    imageUrl: '',
    fallbackVisual: 'filter',
    description: 'فلتر زيت صناعي',
    warrantyMonths: 12,
    active: true,
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'p3',
    name: 'قطعة مخفية',
    oemNumber: 'HID-999',
    category: 'نظام المكابح',
    carBrand: 'تويوتا',
    compatibility: 'الكل',
    price: 300,
    oldPrice: null,
    stock: 5,
    imageUrl: '',
    fallbackVisual: 'brake',
    description: 'غير نشط',
    warrantyMonths: 12,
    active: false,
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

test('filterProducts filters by active status, category, brand, and OEM search', () => {
  const allActive = filterProducts(sampleProducts, {
    search: '',
    category: 'الكل',
    carBrand: 'الكل',
  });
  assert.equal(allActive.length, 2);

  const byOem = filterProducts(sampleProducts, {
    search: 'brk-101',
    category: 'الكل',
    carBrand: 'الكل',
  });
  assert.equal(byOem.length, 1);
  assert.equal(byOem[0].id, 'p1');

  const inStockOnly = filterProducts(sampleProducts, {
    search: '',
    category: 'الكل',
    carBrand: 'الكل',
    onlyInStock: true,
  });
  assert.equal(inStockOnly.length, 1);
});

test('calculateCartTotals computes subtotal, free shipping threshold, and total', () => {
  const belowThreshold = calculateCartTotals(
    [{ product: sampleProducts[1], quantity: 2 }],
    500,
    35
  );
  assert.equal(belowThreshold.itemCount, 2);
  assert.equal(belowThreshold.subtotal, 240);
  assert.equal(belowThreshold.shippingFee, 35);
  assert.equal(belowThreshold.total, 275);
  assert.equal(belowThreshold.remainingForFreeShipping, 260);

  const aboveThreshold = calculateCartTotals(
    [{ product: sampleProducts[0], quantity: 2 }],
    500,
    35
  );
  assert.equal(aboveThreshold.subtotal, 900);
  assert.equal(aboveThreshold.shippingFee, 0);
  assert.equal(aboveThreshold.total, 900);
  assert.equal(aboveThreshold.remainingForFreeShipping, 0);
});

test('isValidCoordinates and formatCoords validate latitude and longitude ranges', () => {
  assert.equal(isValidCoordinates(24.7136, 46.6753), true);
  assert.equal(isValidCoordinates(-91, 46.6), false);
  assert.equal(isValidCoordinates(24.7, 181), false);
  assert.equal(isValidCoordinates(Number.NaN, 46.6), false);
  assert.equal(formatCoords(24.7136, 46.6753), '24.71360, 46.67530');
  assert.equal(formatCoords(999, 0), '—');
});

test('isSafeImageUrl allows safe paths/URLs and blocks javascript/data XSS payloads', () => {
  assert.equal(isSafeImageUrl('/uploads/part-123.jpg'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('./src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('https://cdn.example.com/part.png'), true);
  assert.equal(isSafeImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/uploads/../../etc/passwd'), false);
});

test('resolveAssetUrl converts root-relative /src/assets paths to ./src/assets for subpath hosting', () => {
  assert.equal(resolveAssetUrl('/src/assets/images/hero.jpg'), './src/assets/images/hero.jpg');
  assert.equal(resolveAssetUrl('https://cdn.example.com/a.jpg'), 'https://cdn.example.com/a.jpg');
  assert.equal(resolveAssetUrl(''), '');
});

test('validateProductInput enforces required fields and positive price', () => {
  const valid = validateProductInput({
    name: 'هوب أمامي',
    oemNumber: 'OEM-1',
    category: 'نظام المكابح',
    carBrand: 'تويوتا',
    price: 250,
    stock: 5,
    imageUrl: '/uploads/test.jpg',
  });
  assert.equal(valid.valid, true);

  const zeroPrice = validateProductInput({
    name: 'هوب أمامي',
    oemNumber: 'OEM-1',
    category: 'نظام المكابح',
    carBrand: 'تويوتا',
    price: 0,
    stock: 5,
    imageUrl: '',
  });
  assert.equal(zeroPrice.valid, false);
});

test('buildVisitorCsv formats visitor logs safely', () => {
  const logs: VisitorLog[] = [
    {
      id: 'vis-1',
      lat: 24.7136,
      lng: 46.6753,
      accuracy: 12,
      locationName: 'العليا، الرياض',
      city: 'الرياض',
      country: 'السعودية',
      deviceSummary: 'كمبيوتر · Linux (Chrome)',
      timestamp: '2026-12-06T12:00:00.000Z',
    },
  ];
  const csv = buildVisitorCsv(logs);
  assert.match(csv, /^ID,Timestamp,Location,City,Country,Latitude,Longitude,Accuracy_m,Device/);
  assert.match(csv, /24\.713600,46\.675300,12/);
});

test('buildLocationShareLinks generates Waze, WhatsApp, and Google Maps share links', () => {
  const links = buildLocationShareLinks(24.7136, 46.6753, 'الرياض - حي الورود');
  assert.equal(links.valid, true);
  assert.equal(links.wazeUrl, 'https://waze.com/ul?ll=24.713600,46.675300&navigate=yes');
  assert.equal(links.googleMapsUrl, 'https://www.google.com/maps?q=24.713600,46.675300');
  assert.ok(links.whatsappUrl.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(links.whatsappUrl).includes('الرياض - حي الورود'));
  assert.ok(decodeURIComponent(links.whatsappUrl).includes('24.713600, 46.675300'));

  const invalid = buildLocationShareLinks(999, 46.6753);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.wazeUrl, '#');
});

test('isPointInIraqPolygon and isLocationInIraq allow Iraqi cities and block outside Iraq', () => {
  // Iraqi cities & border towns: Baghdad, Basra, Erbil, Mosul, Najaf, Zakho, Rutba, Al-Faw, Umm Qasr, Safwan, Sinjar, Al-Qaim, Halabja, Khanaqin
  assert.equal(isPointInIraqPolygon(33.3152, 44.3661), true);
  assert.equal(isPointInIraqPolygon(30.5085, 47.7804), true);
  assert.equal(isPointInIraqPolygon(36.1911, 44.0092), true);
  assert.equal(isPointInIraqPolygon(36.3489, 43.1577), true);
  assert.equal(isPointInIraqPolygon(32.0, 44.33), true);
  assert.equal(isPointInIraqPolygon(37.1487, 42.6859), true);
  assert.equal(isPointInIraqPolygon(33.0381, 40.2847), true);
  assert.equal(isPointInIraqPolygon(29.9742, 48.4728), true);
  assert.equal(isPointInIraqPolygon(30.034, 47.929), true);
  assert.equal(isPointInIraqPolygon(30.114, 47.717), true);
  assert.equal(isPointInIraqPolygon(36.321, 41.876), true);
  assert.equal(isPointInIraqPolygon(34.391, 41.072), true);
  assert.equal(isPointInIraqPolygon(35.177, 45.986), true);
  assert.equal(isPointInIraqPolygon(34.348, 45.39), true);

  // Outside Iraq (including nearby border towns): Riyadh, Kuwait City, Al-Abdali, Arar, Ruwayshid, Abu Kamal, Qasr-e Shirin, Silopi, Tehran, London
  assert.equal(isPointInIraqPolygon(24.7136, 46.6753), false);
  assert.equal(isPointInIraqPolygon(29.3759, 47.9774), false);
  assert.equal(isPointInIraqPolygon(30.03, 47.71), false);
  assert.equal(isPointInIraqPolygon(30.975, 41.038), false);
  assert.equal(isPointInIraqPolygon(32.501, 38.204), false);
  assert.equal(isPointInIraqPolygon(34.451, 40.918), false);
  assert.equal(isPointInIraqPolygon(34.515, 45.579), false);
  assert.equal(isPointInIraqPolygon(37.248, 42.47), false);
  assert.equal(isPointInIraqPolygon(35.6892, 51.389), false);
  assert.equal(isPointInIraqPolygon(51.5074, -0.1278), false);

  // Explicit country code verification takes precedence
  assert.equal(isLocationInIraq(33.3152, 44.3661, 'iq'), true);
  assert.equal(isLocationInIraq(33.3152, 44.3661, 'SA'), false);
  assert.equal(isLocationInIraq(24.7136, 46.6753, 'sa'), false);
  assert.equal(isLocationInIraq(33.3152, 44.3661, ''), true);
});


