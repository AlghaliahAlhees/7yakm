'use client';


interface ThemePickerProps {
  value: RsvpTheme;
  onChange: (theme: RsvpTheme) => void;
  isAr: boolean;
}
export type RsvpTheme = 'kuwaiti' | 'gold' | 'petals' | 'leaves';

const THEMES: {
  id: RsvpTheme;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  bg: string;
  border: string;
  accent: string;
}[] = [
  {
    id: 'kuwaiti',
    titleAr: 'إطار ملكي كويتي',
    titleEn: 'Royal Kuwaiti Frame',
    descAr: 'إطار مزخرف ناعم بألوان العاج والذهبي المعتّق',
    descEn: 'Scalloped double-lined ivory frame & antique gold',
    bg: 'from-[#F6F1E9] via-[#EFE7DA] to-[#F6F1E9]',
    border: 'border-[#C5B08E]',
    accent: '#7D6644',
  },
  {
    id: 'gold',
    titleAr: 'حرير شامبانيا',
    titleEn: 'Champagne Silk',
    descAr: 'تموجات حريرية ناعمة بلون اللؤلؤ والشامبانيا',
    descEn: 'Flowing champagne silk waves & pearl shimmer',
    bg: 'from-[#F7F3EC] via-[#EDE5D8] to-[#F7F3EC]',
    border: 'border-[#CDBB9E]',
    accent: '#877050',
  },
  {
    id: 'petals',
    titleAr: 'ورق كتان وزهور لؤلؤية',
    titleEn: 'Linen & Pearl Florals',
    descAr: 'ملمس كتان هادئ مع زهور مائية شفافة في الزوايا',
    descEn: 'Fine linen texture with translucent corner pearl florals',
    bg: 'from-[#F9F8F6] via-[#F2F0EC] to-[#F9F8F6]',
    border: 'border-[#D5CFC6]',
    accent: '#6E665D',
  },
  {
    id: 'leaves',
    titleAr: 'أغصان ناعمة',
    titleEn: 'Soft Botanical',
    descAr: 'إطار نباتي هادئ بدرجات الأخضر الزيتوني المعتّق',
    descEn: 'Muted sage-olive botanical accents on warm ivory',
    bg: 'from-[#F5F7F4] via-[#EBF0E9] to-[#F5F7F4]',
    border: 'border-[#A7B8A8]',
    accent: '#4A6350',
  },
];


export default function ThemePicker({ value, onChange, isAr }: ThemePickerProps) {
  return (
    <div className="space-y-2">
      <style jsx>{`
        @keyframes miniFall {
          0% {
            transform: translateY(-10px) rotate(0deg);
            opacity: 0;
          }
          25% {
            opacity: 0.9;
          }
          100% {
            transform: translateY(78px) rotate(180deg);
            opacity: 0;
          }
        }
        @keyframes miniRise {
          0% {
            transform: translateY(75px) scale(0.8);
            opacity: 0;
          }
          30% {
            opacity: 0.9;
          }
          100% {
            transform: translateY(-10px) scale(1.1);
            opacity: 0;
          }
        }
        .mini-fall {
          animation: miniFall 3.6s ease-in-out infinite;
        }
        .mini-rise {
          animation: miniRise 3.8s ease-in-out infinite;
        }
      `}</style>

      <label className="block text-xs font-bold text-stone-700">
        {isAr ? 'تصميم صفحة الدعوة (معاينة مباشرة)' : 'Guest RSVP Page Design (Live Preview)'}
      </label>

      <div className="grid grid-cols-3 gap-2.5">
        {THEMES.map((item) => {
          const selected = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`group text-start rounded-xl border-2 p-2 transition bg-white ${
                selected
                  ? `${item.border} ring-2 ring-[#2E5A44]/20 shadow-xs`
                  : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              {/* Live Animated Mini Preview Box */}
              <div
                className={`relative h-20 w-full rounded-lg bg-gradient-to-b ${item.bg} overflow-hidden border border-stone-200/60 flex items-center justify-center`}
              >
                {/* Animated particles inside preview */}
                {[
                  { left: '16%', delay: '0s' },
                  { left: '48%', delay: '1.2s' },
                  { left: '78%', delay: '2.3s' },
                ].map((p, i) => (
                  <span
                    key={i}
                    className={item.id === 'gold' ? 'mini-rise' : 'mini-fall'}
                    style={{
                      position: 'absolute',
                      left: p.left,
                      top: item.id === 'gold' ? undefined : 0,
                      bottom: item.id === 'gold' ? 0 : undefined,
                      animationDelay: p.delay,
                    }}
                  >
                    {item.id === 'petals' && (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M12 2C8 6 5 11 7 16C9 20 15 20 17 16C19 11 16 6 12 2Z"
                          fill="#E8A598"
                        />
                      </svg>
                    )}
                    {item.id === 'leaves' && (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M19 3C11 3 5 9 5 17C5 19 6 20 8 20C16 20 21 14 21 6C21 4 20 3 19 3Z"
                          fill="#4A7C59"
                        />
                      </svg>
                    )}
                    {item.id === 'gold' && (
                      <span className="block w-2 h-2 rounded-full bg-[#C8A464] shadow-xs" />
                    )}
                  </span>
                ))}

                {/* Mini Invite Card Mockup */}
                <div className="relative z-10 w-14 h-12 bg-white/95 rounded-md border border-stone-200/80 shadow-2xs p-1.5 flex flex-col items-center justify-center gap-1">
                  <span
                    className="w-6 h-1 rounded-full"
                    style={{ backgroundColor: item.accent }}
                  />
                  <span className="w-9 h-1 rounded-full bg-stone-300" />
                  <span className="w-7 h-2 rounded-xs bg-[#2E5A44] mt-0.5" />
                </div>
              </div>

              <div className="mt-2">
                <p className="text-xs font-bold text-stone-900 leading-tight">
                  {isAr ? item.titleAr : item.titleEn}
                </p>
                <p className="text-[10px] text-stone-500 mt-0.5 line-clamp-1">
                  {isAr ? item.descAr : item.descEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
