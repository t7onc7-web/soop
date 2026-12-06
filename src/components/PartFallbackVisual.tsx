import React from 'react';
import type { Product } from '../types/store';

interface PartFallbackVisualProps {
  variant: Product['fallbackVisual'];
  title: string;
}

export const PartFallbackVisual: React.FC<PartFallbackVisualProps> = ({ variant, title }) => {
  return (
    <div
      className="w-full h-full bg-[#EEF2F6] flex flex-col items-center justify-center p-6 select-none"
      aria-label={title}
    >
      {variant === 'spark_plugs' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="44" y="18" width="16" height="10" rx="2" fill="#94A3B8" />
          <rect x="48" y="28" width="8" height="8" fill="#64748B" />
          <rect x="42" y="36" width="20" height="28" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M42 44H62M42 52H62" stroke="#E11D48" strokeWidth="2" />
          <rect x="38" y="64" width="28" height="14" rx="2" fill="#1E293B" />
          <rect x="44" y="78" width="16" height="18" fill="#64748B" />
          <path d="M44 83H60M44 88H60M44 93H60" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M52 96V104H46" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />

          <rect x="100" y="18" width="16" height="10" rx="2" fill="#94A3B8" />
          <rect x="104" y="28" width="8" height="8" fill="#64748B" />
          <rect x="98" y="36" width="20" height="28" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M98 44H118M98 52H118" stroke="#E11D48" strokeWidth="2" />
          <rect x="94" y="64" width="28" height="14" rx="2" fill="#1E293B" />
          <rect x="100" y="78" width="16" height="18" fill="#64748B" />
          <path d="M100 83H116M100 88H116M100 93H116" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M108 96V104H102" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : variant === 'timing_belt' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <circle cx="48" cy="60" r="24" fill="#FFFFFF" stroke="#1E293B" strokeWidth="6" />
          <circle cx="48" cy="60" r="8" fill="#E11D48" />
          <circle cx="112" cy="46" r="16" fill="#FFFFFF" stroke="#1E293B" strokeWidth="5" />
          <circle cx="112" cy="46" r="5" fill="#64748B" />
          <circle cx="110" cy="84" r="12" fill="#FFFFFF" stroke="#475569" strokeWidth="4" />
          <circle cx="110" cy="84" r="4" fill="#0F172A" />
          <path
            d="M42 36L110 30M48 84L110 96M128 46L122 84"
            stroke="#0F172A"
            strokeWidth="4"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        </svg>
      ) : variant === 'alternator' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <circle cx="76" cy="60" r="34" fill="#FFFFFF" stroke="#1E293B" strokeWidth="4" />
          <circle cx="76" cy="60" r="22" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="76" cy="60" r="9" fill="#0F172A" />
          <path d="M76 32V42M76 78V88M48 60H58M94 60H104M56 40L63 47M89 73L96 80M96 40L89 47M63 73L56 80" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="110" y="48" width="16" height="24" rx="2" fill="#1E293B" />
          <path d="M126 54H134M126 66H134" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : variant === 'battery' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="36" y="34" width="88" height="62" rx="4" fill="#1E293B" />
          <rect x="44" y="24" width="16" height="10" rx="1.5" fill="#E11D48" />
          <rect x="100" y="24" width="16" height="10" rx="1.5" fill="#64748B" />
          <rect x="46" y="48" width="68" height="32" rx="2" fill="#FFFFFF" />
          <path d="M84 54L74 66H82L78 76L88 64H80L84 54Z" fill="#E11D48" />
          <path d="M54 64H64M59 59V69" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M98 64H108" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : variant === 'radiator' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="28" y="26" width="104" height="68" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="4" />
          <rect x="38" y="34" width="84" height="52" fill="#E2E8F0" />
          <path d="M38 42H122M38 50H122M38 58H122M38 66H122M38 74H122M38 82H122" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="58" cy="60" r="16" fill="#0F172A" opacity="0.85" />
          <circle cx="102" cy="60" r="16" fill="#0F172A" opacity="0.85" />
          <circle cx="58" cy="60" r="4" fill="#E11D48" />
          <circle cx="102" cy="60" r="4" fill="#E11D48" />
          <rect x="108" y="18" width="14" height="8" rx="1.5" fill="#E11D48" />
        </svg>
      ) : variant === 'clutch' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <circle cx="80" cy="60" r="38" fill="#FFFFFF" stroke="#1E293B" strokeWidth="4" />
          <circle cx="80" cy="60" r="28" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />
          <circle cx="80" cy="60" r="12" fill="#0F172A" />
          <circle cx="80" cy="60" r="5" fill="#E11D48" />
          <rect x="75" y="26" width="10" height="8" rx="1.5" fill="#E11D48" />
          <rect x="75" y="86" width="10" height="8" rx="1.5" fill="#E11D48" />
          <rect x="46" y="55" width="8" height="10" rx="1.5" fill="#E11D48" />
          <rect x="106" y="55" width="8" height="10" rx="1.5" fill="#E11D48" />
        </svg>
      ) : variant === 'fuel_pump' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="56" y="20" width="48" height="12" rx="2" fill="#1E293B" />
          <rect x="64" y="32" width="32" height="58" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect x="68" y="42" width="24" height="36" rx="2" fill="#0F172A" />
          <path d="M64 90H96L102 100H58L64 90Z" fill="#E11D48" />
          <path d="M104 26H122V56" stroke="#64748B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="114" y="56" width="16" height="22" rx="3" fill="#1E293B" />
        </svg>
      ) : variant === 'sensor' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <rect x="72" y="20" width="16" height="26" rx="2" fill="#94A3B8" />
          <circle cx="80" cy="28" r="2" fill="#0F172A" />
          <circle cx="80" cy="36" r="2" fill="#0F172A" />
          <rect x="64" y="46" width="32" height="12" rx="2" fill="#1E293B" />
          <rect x="70" y="58" width="20" height="18" fill="#64748B" />
          <path d="M80 76V92C80 98 92 100 106 96" stroke="#E11D48" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="106" y="88" width="18" height="14" rx="2" fill="#0F172A" />
        </svg>
      ) : variant === 'wiper' ? (
        <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
          <path d="M26 76C54 64 104 64 134 76" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
          <path d="M36 44C62 34 100 34 124 44" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          <rect x="74" y="62" width="12" height="14" rx="2" fill="#E11D48" />
          <rect x="75" y="34" width="10" height="12" rx="2" fill="#E11D48" />
        </svg>
      ) : (
        <svg viewBox="0 0 160 120" className="w-32 h-24" fill="none" aria-hidden="true">
          <circle cx="80" cy="60" r="36" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="80" cy="60" r="24" stroke="#1E293B" strokeWidth="4" />
          <circle cx="80" cy="60" r="8" fill="#E11D48" />
          <path d="M80 24V36M80 84V96M44 60H56M104 60H116" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      <span className="mt-2 text-xs font-medium text-[#64748B] truncate max-w-full">
        مخطط فني للقطعة
      </span>
    </div>
  );
};
