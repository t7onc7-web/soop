import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, MapPin, Navigation, ShieldAlert } from 'lucide-react';
import type { GpsSession, StoreSettings } from '../types/store';

interface GpsGateProps {
  settings: StoreSettings;
  onUnlocked: (session: GpsSession) => void;
}

const PERMISSION_DENIED_MSG =
  'تم رفض إذن تحديد الموقع (GPS). يُمنع الدخول إلى المتجر منعاً باتاً حتى للمتواجدين داخل العراق في حال عدم قبول تفعيل الموقع. يرجى تفعيل إذن الموقع من إعدادات المتصفح ثم الضغط على الزر أعلاه (يتم الفحص تلقائياً كل 5 ثوانٍ).';

function readBrowserPosition(highAccuracy: boolean): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: highAccuracy,
      timeout: highAccuracy ? 7000 : 8000,
      maximumAge: highAccuracy ? 0 : 15000,
    });
  });
}

export const GpsGate: React.FC<GpsGateProps> = ({ settings, onUnlocked }) => {
  const [status, setStatus] = useState<'idle' | 'requesting' | 'verifying' | 'error'>('requesting');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [outsideIraq, setOutsideIraq] = useState<boolean>(false);

  const onUnlockedRef = useRef(onUnlocked);
  const hasAutoRequestedRef = useRef(false);
  const isBusyRef = useRef(false);
  const statusRef = useRef(status);
  const lastDeniedCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  onUnlockedRef.current = onUnlocked;
  statusRef.current = status;

  const verifyAndUnlockPosition = useCallback(async (position: GeolocationPosition) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    setStatus('verifying');
    const response = await fetch('/api/visitors/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat,
        lng,
        accuracy: position.coords.accuracy ?? 0,
      }),
    });

    const data = await response.json();
    if (!response.ok || !data.token || !data.visitor) {
      if (data.outsideIraq) {
        lastDeniedCoordsRef.current = { lat, lng };
        setOutsideIraq(true);
      }
      throw new Error(data.error || 'تعذر توثيق إحداثيات الموقع على الخادم.');
    }

    lastDeniedCoordsRef.current = null;
    onUnlockedRef.current({ token: data.token, visitor: data.visitor });
  }, []);

  const handleRequestGps = useCallback(
    async (interactive = true) => {
      if (isBusyRef.current) return;

      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setStatus('error');
        setErrorMsg(
          'متصفحك لا يدعم خدمة تحديد الموقع الجغرافي (GPS). لا يمكن فتح المتجر بدون التحقق من موقعك داخل العراق.'
        );
        return;
      }

      isBusyRef.current = true;
      const startedAt = Date.now();
      if (interactive) {
        setErrorMsg('');
        setOutsideIraq(false);
        setStatus('requesting');
      }

      try {
        let position: GeolocationPosition;
        try {
          position = await readBrowserPosition(true);
        } catch (firstErr) {
          const code =
            firstErr && typeof firstErr === 'object' && 'code' in firstErr
              ? Number((firstErr as { code: number }).code)
              : 0;
          // If user denied permission, do not fall back; block immediately
          if (code === 1) {
            throw firstErr;
          }
          // Fast indoor / Wi-Fi fallback if high-accuracy GPS timed out or was unavailable
          position = await readBrowserPosition(false);
        }

        // Avoid duplicate out-of-Iraq check during silent polling if coordinates have not moved
        if (!interactive && lastDeniedCoordsRef.current) {
          const sameCoords =
            Math.abs(position.coords.latitude - lastDeniedCoordsRef.current.lat) < 0.001 &&
            Math.abs(position.coords.longitude - lastDeniedCoordsRef.current.lng) < 0.001;
          if (sameCoords) {
            return;
          }
        }

        setOutsideIraq(false);
        await verifyAndUnlockPosition(position);
      } catch (err) {
        if (interactive) {
          const elapsed = Date.now() - startedAt;
          if (elapsed < 220) {
            await new Promise((r) => window.setTimeout(r, 220 - elapsed));
          }
        }

        const code =
          err && typeof err === 'object' && 'code' in err
            ? Number((err as { code: number }).code)
            : 0;

        if (code === 1) {
          setOutsideIraq(false);
          setStatus('error');
          setErrorMsg(PERMISSION_DENIED_MSG);
        } else if (code === 2) {
          setOutsideIraq(false);
          setStatus('error');
          setErrorMsg(
            'تعذر التقاط إشارة GPS الحالية. تأكد من تشغيل خدمة الموقع (Location/GPS) على جهازك ثم أعد المحاولة.'
          );
        } else if (code === 3) {
          setOutsideIraq(false);
          setStatus('error');
          setErrorMsg(
            'انتهت مهلة تحديد الموقع. تأكد من تفعيل الـ GPS أو الاتصال بالإنترنت ثم أعد المحاولة.'
          );
        } else {
          setStatus('error');
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'حدث خطأ أثناء التحقق من الموقع الجغرافي. يرجى المحاولة مرة أخرى.'
          );
        }
      } finally {
        isBusyRef.current = false;
      }
    },
    [verifyAndUnlockPosition]
  );

  // Automatic mandatory request immediately when entering the site
  useEffect(() => {
    if (hasAutoRequestedRef.current) return;
    hasAutoRequestedRef.current = true;
    void handleRequestGps(true);
  }, [handleRequestGps]);

  // Accurate 5-second background re-verification + instant check on permission change or tab focus
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    let active = true;
    let permStatus: PermissionStatus | null = null;
    let lastPermState: PermissionState | null = null;

    const runContinuousGpsCheck = async () => {
      if (!active || isBusyRef.current) return;

      if (navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (!active || isBusyRef.current) return;
          const prev = lastPermState;
          lastPermState = perm.state;
          // Repeat request continuously even if denied/prompt until accepted
          await handleRequestGps(prev === 'denied' && perm.state === 'prompt');
          return;
        } catch {
          // Permissions API not supported for geolocation (e.g., iOS Safari)
        }
      }

      if (statusRef.current !== 'idle') {
        await handleRequestGps(false);
      }
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (!active) return;
          permStatus = perm;
          lastPermState = perm.state;
          perm.addEventListener('change', runContinuousGpsCheck);
        })
        .catch(() => {
          // Ignore
        });
    }

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void runContinuousGpsCheck();
      }
    };

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    const intervalId = window.setInterval(() => {
      void runContinuousGpsCheck();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      permStatus?.removeEventListener('change', runContinuousGpsCheck);
    };
  }, [handleRequestGps]);

  const isBusy = status === 'requesting' || status === 'verifying';

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col p-4 sm:p-6">
      {/* Top minimal bar — no Admin bypass allowed before Iraq GPS check */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <span className="font-display text-xl font-extrabold text-[#0F172A] whitespace-nowrap">
          {settings.storeName}
        </span>
        <span className="text-xs font-semibold text-[#475569] whitespace-nowrap">
          التوصيل والخدمة داخل العراق حصراً
        </span>
      </div>

      {/* Main Flat GPS Verification Card */}
      <main className="max-w-2xl w-full mx-auto mt-3 sm:mt-8 mb-auto">
        <section className="bg-white border border-[#CBD5E1] rounded-lg p-5 sm:p-8">
          <div className="pb-4 sm:pb-5 border-b border-[#E2E8F0]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>التحقق الإلزامي من الموقع داخل جمهورية العراق</span>
              </div>
              <h1 className="font-display text-xl sm:text-3xl font-extrabold text-[#0F172A] leading-tight">
                قبول تفعيل الموقع (GPS) للدخول إلى المتجر
              </h1>
            </div>
          </div>

          <div className="pt-4 sm:pt-5 space-y-4">
            {/* Primary accept-only button placed at the top so it is visible without scrolling on all screens */}
            <button
              type="button"
              onClick={() => void handleRequestGps(true)}
              disabled={isBusy}
              className="w-full py-3.5 px-6 bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#94A3B8] text-white font-display font-bold text-base rounded-md transition-colors inline-flex items-center justify-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            >
              {status === 'requesting' ? (
                <>
                  <Navigation className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>جاري طلب إذن الموقع من جهازك...</span>
                </>
              ) : status === 'verifying' ? (
                <>
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                  <span>جاري التحقق من الموقع داخل العراق...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                  <span>
                    {status === 'error'
                      ? 'إعادة محاولة قبول الموقع (GPS) والدخول'
                      : 'قبول تفعيل الموقع (GPS) والدخول إلى المتجر'}
                  </span>
                </>
              )}
            </button>

            {status === 'error' && errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 bg-[#FFF1F2] border border-[#FECDD3] rounded-md text-[#9F1239]"
              >
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">
                    {outsideIraq
                      ? 'نعتذر، المتجر غير متاح خارج جمهورية العراق'
                      : 'ممنوع الدخول بدون قبول تحديد الموقع (GPS)'}
                  </p>
                  <p>{errorMsg}</p>
                </div>
              </div>
            )}

            <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
              {settings.gpsGateMessage}
            </p>

            <p className="text-xs text-[#64748B] text-center">
              يُمنع دخول المتجر منعاً باتاً عند رفض تحديد الموقع حتى من داخل العراق؛ يجب قبول الـ GPS والتحقق من وجودك داخل العراق.
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center py-3 text-xs text-[#64748B]">
        {settings.storeName} · جميع الحقوق محفوظة {new Date().getFullYear()}
      </footer>
    </div>
  );
};
