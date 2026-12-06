import React, { useState } from 'react';
import { Lock, MapPin, Navigation, ShieldAlert } from 'lucide-react';
import type { GpsSession, StoreSettings } from '../types/store';

interface GpsGateProps {
  settings: StoreSettings;
  onUnlocked: (session: GpsSession) => void;
}

export const GpsGate: React.FC<GpsGateProps> = ({ settings, onUnlocked }) => {
  const [status, setStatus] = useState<'idle' | 'requesting' | 'verifying' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [outsideIraq, setOutsideIraq] = useState<boolean>(false);

  const handleRequestGps = () => {
    setErrorMsg('');
    setOutsideIraq(false);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('error');
      setErrorMsg(
        'متصفحك لا يدعم خدمة تحديد الموقع الجغرافي (GPS). لا يمكن فتح المتجر أو لوحة الإدارة بدون التحقق من موقعك داخل العراق.'
      );
      return;
    }

    setStatus('requesting');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setStatus('verifying');
        try {
          const response = await fetch('/api/visitors/checkin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              accuracy: position.coords.accuracy ?? 0,
            }),
          });

          const data = await response.json();
          if (!response.ok || !data.token || !data.visitor) {
            if (data.outsideIraq) {
              setOutsideIraq(true);
            }
            throw new Error(data.error || 'تعذر توثيق إحداثيات الموقع على الخادم.');
          }

          onUnlocked({ token: data.token, visitor: data.visitor });
        } catch (err) {
          setStatus('error');
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'حدث خطأ أثناء التحقق من الموقع الجغرافي. يرجى المحاولة مرة أخرى.'
          );
        }
      },
      (geoError) => {
        setStatus('error');
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setErrorMsg(
            'لم يتم السماح بقراءة الموقع (GPS). نعتذر منك، لا يمكن فتح المتجر أو لوحة الإدارة إلا بعد قبول تحديد الموقع والتأكد من وجودك داخل العراق.'
          );
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          setErrorMsg(
            'تعذر التقاط إشارة GPS الحالية. تأكد من تفعيل خدمات الموقع على جهازك ثم أعد المحاولة.'
          );
        } else if (geoError.code === geoError.TIMEOUT) {
          setErrorMsg('انتهت مهلة تحديد الموقع. يرجى المحاولة مجدداً في مكان ذي إشارة واضحة.');
        } else {
          setErrorMsg('تعذر الحصول على الموقع الجغرافي. يرجى قبول تفعيل الموقع للدخول.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  const isBusy = status === 'requesting' || status === 'verifying';

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col justify-between p-4 sm:p-6">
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
      <main className="max-w-2xl w-full mx-auto my-8">
        <section className="bg-white border border-[#CBD5E1] rounded-lg p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-8 border-b border-[#E2E8F0]">
            {/* Crisp Flat Vector Radar Emblem */}
            <div className="w-20 h-20 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
                <circle cx="32" cy="32" r="22" stroke="#334155" strokeWidth="2" />
                <circle cx="32" cy="32" r="13" stroke="#475569" strokeWidth="2" />
                <path
                  d="M32 10V18M32 46V54M10 32H18M46 32H54"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M32 18C26.5 18 22 22.5 22 28C22 35.5 32 46 32 46C32 46 42 35.5 42 28C42 22.5 37.5 18 32 18Z"
                  fill="#E11D48"
                />
                <circle cx="32" cy="28" r="3.5" fill="#FFFFFF" />
              </svg>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E11D48]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>التحقق الإلزامي من الموقع داخل جمهورية العراق</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-tight">
                قبول تفعيل الموقع (GPS) للدخول إلى المتجر
              </h1>
            </div>
          </div>

          <div className="py-6 space-y-5">
            <p className="text-base text-[#334155] leading-relaxed">
              {settings.gpsGateMessage}
            </p>

            {/* Apology & Iraq-exclusivity hint before acceptance */}
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-md p-4 space-y-1.5 text-sm text-[#92400E]">
              <p className="font-display font-bold text-[#78350F]">
                عذراً لعملائنا الكرام خارج العراق
              </p>
              <p className="leading-relaxed">
                بسبب عدم شمول التوصيل لدى شركات الشحن إلى خارج العراق، يقتصر البيع وفتح المتجر
                ولوحة الإدارة على المتواجدين داخل جمهورية العراق فقط. بقبولك التحقق أدناه نؤكد
                نطاق التغطية ونفتح لك الكتالوج مباشرة.
              </p>
            </div>

            {/* Clear 3-step flat checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-4">
              <div className="space-y-1">
                <span className="font-mono text-xs font-semibold text-[#E11D48]">01. القبول</span>
                <p className="text-sm font-medium text-[#0F172A]">السماح للمتصفح بقراءة إحداثيات GPS</p>
              </div>
              <div className="space-y-1">
                <span className="font-mono text-xs font-semibold text-[#E11D48]">02. النطاق</span>
                <p className="text-sm font-medium text-[#0F172A]">التحقق من وجود الموقع داخل العراق حصراً</p>
              </div>
              <div className="space-y-1">
                <span className="font-mono text-xs font-semibold text-[#E11D48]">03. الدخول</span>
                <p className="text-sm font-medium text-[#0F172A]">فتح كتالوج قطع الغيار والأسعار</p>
              </div>
            </div>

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
                      : 'تعذر الدخول بدون التحقق من الموقع الجغرافي'}
                  </p>
                  <p>{errorMsg}</p>
                </div>
              </div>
            )}

            {/* Single accept-only button (intentionally NO reject/decline button) */}
            <button
              type="button"
              onClick={handleRequestGps}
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

            <p className="text-xs text-[#64748B] text-center">
              لا يمكن فتح أي جزء من الموقع أو لوحة الإدارة إلا بعد قبول الموقع والتحقق من وجودك داخل العراق.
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
