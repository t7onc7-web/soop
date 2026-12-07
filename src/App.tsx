import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { GpsGate } from './components/GpsGate';
import { Header } from './components/Header';
import { Storefront } from './components/Storefront';
import type { CartItem, GpsSession, Product, StoreSettings } from './types/store';
import { isPointInIraqPolygon } from './utils/storeLogic';

const DEFAULT_SETTINGS: StoreSettings = {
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
};

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [gpsSession, setGpsSession] = useState<GpsSession | null>(null);
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setSettings(data.settings);
      }
    } catch {
      // Keep default branding if transient error
    } finally {
      setBootLoading(false);
    }
  }, []);

  const loadCatalog = useCallback(async (token: string) => {
    const res = await fetch('/api/public/catalog', {
      headers: { 'x-gps-token': token },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.products)) setProducts(data.products);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onHashChange = () => {
      if (!gpsSession) {
        setView('store');
        return;
      }
      if (window.location.hash === '#admin') {
        setView('admin');
      } else if (window.location.hash === '#top') {
        setView('store');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [gpsSession]);

  useEffect(() => {
    if (!gpsSession || typeof navigator === 'undefined') {
      return;
    }
    let active = true;
    let permStatus: PermissionStatus | null = null;

    const lockOut = () => {
      if (!active) return;
      setGpsSession(null);
      setAdminToken(null);
      setProducts([]);
      setView('store');
    };

    const checkSessionGps = async () => {
      if (!active) return;
      if (navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (!active) return;
          if (perm.state !== 'granted') {
            lockOut();
            return;
          }
        } catch {
          // Ignore if Permissions API does not support geolocation
        }
      }

      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            if (!active) return;
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            if (isPointInIraqPolygon(lat, lng)) {
              return;
            }
            // Confirm with server reverse-geocode before locking out border towns
            try {
              const res = await fetch('/api/visitors/verify', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-gps-token': gpsSession.token,
                },
                body: JSON.stringify({ lat, lng }),
              });
              if (!active) return;
              if (!res.ok) {
                lockOut();
                return;
              }
              const data = (await res.json()) as { valid?: boolean };
              if (!data.valid) {
                lockOut();
              }
            } catch {
              if (active) lockOut();
            }
          },
          (geoErr) => {
            if (!active) return;
            if (geoErr.code === geoErr.PERMISSION_DENIED) {
              lockOut();
            }
          },
          {
            enableHighAccuracy: false,
            timeout: 4500,
            maximumAge: 4000,
          }
        );
      }
    };

    const onPermissionChange = () => {
      if (permStatus && permStatus.state !== 'granted') {
        lockOut();
      }
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (!active) return;
          permStatus = status;
          if (status.state !== 'granted') {
            lockOut();
            return;
          }
          status.addEventListener('change', onPermissionChange);
        })
        .catch(() => {
          // Ignore
        });
    }

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkSessionGps();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const intervalId = window.setInterval(() => {
      void checkSessionGps();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      permStatus?.removeEventListener('change', onPermissionChange);
    };
  }, [gpsSession]);

  const handleGpsUnlocked = async (session: GpsSession) => {
    setView('store');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '#top');
    }
    setGpsSession(session);
    await loadCatalog(session.token);
  };

  const handleNavigateView = (nextView: 'store' | 'admin', sectionId?: string) => {
    setView(nextView);
    if (nextView === 'admin') {
      window.location.hash = '#admin';
    } else {
      if (window.location.hash === '#admin') {
        window.history.replaceState(null, '', '#top');
      }
      if (sectionId) {
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    }
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: Math.min(product.stock, item.quantity + quantity) }
            : item
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock, quantity) }];
    });
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock, quantity) }
          : item
      )
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center p-6">
        <p className="font-display text-base font-bold text-[#475569]">
          جاري تجهيز المتجر...
        </p>
      </div>
    );
  }

  // Mandatory Iraq GPS Gate: Both storefront AND admin dashboard remain locked until Iraq GPS is verified
  if (!gpsSession) {
    return (
      <GpsGate
        settings={settings}
        onUnlocked={handleGpsUnlocked}
      />
    );
  }

  // Admin View (Accessible only after passing Iraq GPS verification)
  if (view === 'admin') {
    return (
      <AdminDashboard
        gpsToken={gpsSession.token}
        adminToken={adminToken}
        onSetAdminToken={setAdminToken}
        onGpsRequired={() => setGpsSession(null)}
        onExitAdmin={() => handleNavigateView('store', 'top')}
        onStoreUpdated={(nextSettings, nextProducts) => {
          setSettings(nextSettings);
          setProducts(nextProducts);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        storeName={settings.storeName}
        cartCount={cartCount}
        activeView={view}
        onNavigateView={handleNavigateView}
        onOpenCart={() => setCartOpen(true)}
      />
      <Storefront
        settings={settings}
        products={products}
        gpsSession={gpsSession}
        cart={cart}
        cartOpen={cartOpen}
        onCloseCart={() => setCartOpen(false)}
        onOpenCart={() => setCartOpen(true)}
        onAddToCart={handleAddToCart}
        onUpdateCartQuantity={handleUpdateCartQuantity}
        onRemoveFromCart={handleRemoveFromCart}
        onClearCart={() => setCart([])}
        onOpenAdmin={() => handleNavigateView('admin')}
      />
    </div>
  );
}
