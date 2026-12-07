'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, MapPin, Check, X, Users, Globe, Plus, Minus } from 'lucide-react';
import { createClient } from '@/lib/supabase';

const COPY = {
  en: {
    cordiallyInvited: 'You Are Cordially Invited',
    hostedBy: (name: string) => `Hosted by ${name}`,
    personalInviteFor: 'Personal Invitation For',
    plusGuests: (n: number) => `+ ${n} ${n === 1 ? 'Guest' : 'Guests'}`,
    chooseGuestsLabel: 'How many guests are attending (including you)?',
    maxAllowed: (max: number) => `Up to ${max} total`,
    openMaps: 'Open in Google Maps',
    addToCalendar: 'Add to Calendar',
    notePlaceholder: 'Add a short note or blessing for the host (optional)...',
    acceptBtn: 'Accept Invite',
    declineBtn: 'Decline',
    saving: 'Saving...',
    thanksTitle: 'Thank you!',
    acceptedSub: 'Your attendance has been confirmed. Here is your personal entry pass:',
    declinedSub: 'Thank you for letting us know. Your response has been recorded.',
    passTitle: 'Personal Entry Pass',
    admits: (n: number) => `Admits ${n} (${n === 1 ? 'You' : `You + ${n - 1}`})`,
    scanHint: 'Present this QR code at the entrance',
    switchLang: 'عربي',
  },
  ar: {
    cordiallyInvited: 'يسرّنا دعوتكم لحضور',
    hostedBy: (name: string) => `دعوة من ${name}`,
    personalInviteFor: 'دعوة خاصة إلى',
    plusGuests: (n: number) => `+ ${n} ${n === 1 ? 'مرافق' : 'مرافقين'}`,
    chooseGuestsLabel: 'اختر عدد الحضور (شاملاً لك):',
    maxAllowed: (max: number) => `الحد الأقصى ${max} أشخاص`,
    openMaps: 'فتح الموقع في خرائط جوجل',
    addToCalendar: 'إضافة إلى التقويم',
    notePlaceholder: 'أضف تهنئة أو ملاحظة قصيرة للمضيف (اختياري)...',
    acceptBtn: 'قبول الدعوة',
    declineBtn: 'اعتذار',
    saving: 'جاري الحفظ...',
    thanksTitle: 'شكراً لك!',
    acceptedSub: 'تم تأكيد حضوركم بنجاح. تفضل بطاقة الدخول الخاصة بك:',
    declinedSub: 'شكراً لإبلاغنا، تم تسجيل ردّكم بنجاح.',
    passTitle: 'بطاقة الدخول الشخصية',
    admits: (n: number) => `الدخول لعدد ${n} (${n === 1 ? 'شخص واحد' : `أنت + ${n - 1}`})`,
    scanHint: 'يرجى إبراز رمز الدخول عند البوابة',
    switchLang: 'English',
  },
};

const PARTICLES = [
  { left: '6%', delay: '0s', duration: '11s', size: 16 },
  { left: '15%', delay: '2.5s', duration: '13s', size: 13 },
  { left: '24%', delay: '1s', duration: '10s', size: 18 },
  { left: '34%', delay: '4s', duration: '14s', size: 14 },
  { left: '45%', delay: '0.5s', duration: '12s', size: 17 },
  { left: '56%', delay: '3.2s', duration: '11.5s', size: 13 },
  { left: '66%', delay: '1.8s', duration: '13.5s', size: 16 },
  { left: '76%', delay: '4.6s', duration: '10.5s', size: 14 },
  { left: '85%', delay: '2.1s', duration: '12.5s', size: 17 },
  { left: '93%', delay: '3.8s', duration: '11s', size: 13 },
];

export default function GuestRsvpClient({ initialGuest, event }: { initialGuest: any; event: any }) {
  const supabase = createClient();
  const [lang, setLang] = useState<'en' | 'ar'>('ar');
  const [status, setStatus] = useState<string>(initialGuest.status);
  const [note, setNote] = useState<string>(initialGuest.guest_note || '');
  const [loading, setLoading] = useState(false);

  const maxCompanions = Number(initialGuest.max_companions || 0);
  const canChooseCount = maxCompanions > 0;
  const maxTotalPeople = 1 + maxCompanions;

  const [selectedTotalPeople, setSelectedTotalPeople] = useState<number>(() => {
    if (canChooseCount) {
      const existing = 1 + Number(initialGuest.extra_guests || 0);
      return Math.min(maxTotalPeople, Math.max(1, existing));
    }
    return 1 + Number(initialGuest.extra_guests || 0);
  });

  const t = COPY[lang];
  const isAr = lang === 'ar';
  const isLocked = status === 'accepted' || status === 'declined';
const rawTheme = String(event?.theme || 'petals').trim().toLowerCase();
const theme = (['petals', 'gold', 'leaves', 'kuwaiti'].includes(rawTheme)
  ? rawTheme
  : 'petals') as 'petals' | 'gold' | 'leaves' | 'kuwaiti';
      const palette = {
    kuwaiti: {
      pageBg: 'bg-[#F4EFE6]',
      cardBg: 'bg-[#FBF8F3]',
      border: 'border-[#CBB692]',
      innerBg: 'from-[#F6EFE2]/60 via-[#FBF8F3] to-[#F6EFE2]/60',
      plaqueBg: 'bg-[#F7F1E6]/90 border-[#D5C2A1]',
      accentText: 'text-[#7A6342]',
      pillBg: 'bg-[#F3E9D8] border-[#D2BE9B] text-[#6E5838]',
      btnBg: 'bg-[#7A6342] hover:bg-[#665235]',
    },
    gold: {
      pageBg: 'bg-[#F5F0E8]',
      cardBg: 'bg-[#FCF9F4]',
      border: 'border-[#D4C3A8]',
      innerBg: 'from-[#F4ECE0]/50 via-transparent to-[#F4ECE0]/50',
      plaqueBg: 'bg-[#F8F3EB] border-[#DDD0BC]',
      accentText: 'text-[#856E4D]',
      pillBg: 'bg-[#F5EDE0] border-[#D8C8B0] text-[#735E40]',
      btnBg: 'bg-[#856E4D] hover:bg-[#6F5B3F]',
    },
    petals: {
      pageBg: 'bg-[#F7F6F4]',
      cardBg: 'bg-[#FDFCFB]',
      border: 'border-[#DCD7CF]',
      innerBg: 'from-[#F6F4F0]/50 via-transparent to-[#F6F4F0]/50',
      plaqueBg: 'bg-[#F8F7F5] border-[#E2DDD5]',
      accentText: 'text-[#6E665C]',
      pillBg: 'bg-[#F2EFEA] border-[#D6CFC5] text-[#5E574E]',
      btnBg: 'bg-[#6E665C] hover:bg-[#59524A]',
    },
    leaves: {
      pageBg: 'bg-[#F4F6F3]',
      cardBg: 'bg-[#FCFDFB]',
      border: 'border-[#C5D1C5]',
      innerBg: 'from-[#EDF2EC]/50 via-transparent to-[#EDF2EC]/50',
      plaqueBg: 'bg-[#F5F8F4] border-[#D0DCD0]',
      accentText: 'text-[#49634F]',
      pillBg: 'bg-[#EBF1EA] border-[#C2D0C2] text-[#3E5543]',
      btnBg: 'bg-[#49634F] hover:bg-[#3B5140]',
    },
  }[theme];

  async function handleResponse(newStatus: 'accepted' | 'declined') {
    if (loading || isLocked) return;
    setLoading(true);

    const updatedExtra = canChooseCount
      ? Math.max(0, selectedTotalPeople - 1)
      : Number(initialGuest.extra_guests || 0);

    const { error } = await supabase
      .from('guests')
      .update({
        status: newStatus,
        guest_note: note.trim() || null,
        extra_guests: updatedExtra,
      })
      .eq('id', initialGuest.id);

    setLoading(false);
    if (!error) {
      setStatus(newStatus);
    } else {
      alert(isAr ? 'تعذر حفظ الرد، يرجى المحاولة مرة أخرى.' : 'Could not update RSVP. Please try again.');
    }
  }

  function handleDownloadCalendar() {
    if (!event?.event_date) return;
    const start = new Date(event.event_date);
    const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Dawa Invites//EN',
      'BEGIN:VEVENT',
      `UID:${initialGuest.invite_token}@dawa`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${(event.title || '').replace(/\n/g, ' ')}`,
      `LOCATION:${(event.location_name || '').replace(/\n/g, ' ')}`,
      `DESCRIPTION:${(event.custom_message || '').replace(/\n/g, ' ')}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.title || 'invitation'}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main
      dir={isAr ? 'rtl' : 'ltr'}
      className={`relative min-h-screen ${palette.pageBg} text-[#1C1917] flex flex-col items-center py-6 sm:py-10 px-4 overflow-hidden transition-colors duration-300`}
    >   
          <style jsx>{`
        @keyframes flowDown {
          0% {
            transform: translateY(-8vh) translateX(0px) rotate(0deg);
            opacity: 0;
          }
          15% {
            opacity: 0.85;
          }
          35% {
            transform: translateY(32vh) translateX(28px) rotate(95deg);
          }
          70% {
            transform: translateY(72vh) translateX(-24px) rotate(220deg);
          }
          88% {
            opacity: 0.8;
          }
          100% {
            transform: translateY(108vh) translateX(14px) rotate(340deg);
            opacity: 0;
          }
        }
        @keyframes flowUp {
          0% {
            transform: translateY(0vh) translateX(0px) scale(0.95);
            opacity: 0;
          }
          15% {
            opacity: 0.9;
          }
          45% {
            transform: translateY(-45vh) translateX(-22px) scale(1);
          }
          75% {
            transform: translateY(-80vh) translateX(22px) scale(1.04);
          }
          90% {
            opacity: 0.85;
          }
          100% {
            transform: translateY(-115vh) translateX(-10px) scale(1);
            opacity: 0;
          }
        }
        .particle-down {
          position: absolute;
          top: -32px;
          animation-name: flowDown;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .particle-up {
          position: absolute;
          bottom: -36px;
          animation-name: flowUp;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
      `}</style>
















      {/* Editorial Kuwaiti Background Layer (Silk Waves, Corner Florals, & Subtle Drift) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        {/* Photo 1 Style: Draped Champagne Silk Curves (for 'gold' & 'kuwaiti') */}
        {(theme === 'gold' || theme === 'kuwaiti') && (
          <svg
            className="absolute inset-0 w-full h-full opacity-55"
            viewBox="0 0 800 1200"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient id="silkFold1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#E6D9C5" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.8" />
              </linearGradient>
              <linearGradient id="silkFold2" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#DFCFAE" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#E4D6C0" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path
              d="M-100,0 C220,260 580,180 900,460 L900,0 Z"
              fill="url(#silkFold1)"
            />
            <path
              d="M-100,340 C260,560 540,420 900,740 L900,1200 L-100,1200 Z"
              fill="url(#silkFold2)"
            />
            <path
              d="M-50,220 C240,420 560,310 850,580"
              stroke="#C9B391"
              strokeWidth="1.2"
              strokeOpacity="0.35"
            />
            <path
              d="M-50,680 C260,860 540,760 850,1020"
              stroke="#C9B391"
              strokeWidth="1.2"
              strokeOpacity="0.35"
            />
          </svg>
        )}

        {/* Photo 3 Style: Translucent Corner Pearl-Flower Watermarks (for 'petals' & 'leaves') */}
        {(theme === 'petals' || theme === 'leaves') && (
          <>
            {/* Top-Right Corner Floral Watermark */}
            <svg
              className="absolute -top-6 -right-6 w-56 h-56 opacity-25"
              viewBox="0 0 200 200"
              fill="none"
            >
              <circle cx="145" cy="55" r="26" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="172" cy="82" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="118" cy="82" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="145" cy="108" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="145" cy="82" r="10" fill="#D5CEC4" />
              <path
                d="M110,45 C80,35 55,55 45,80 C70,85 95,70 110,45 Z"
                fill="#E5E0D8"
                stroke="#B8AFA4"
                strokeWidth="1.2"
              />
            </svg>

            {/* Bottom-Left Corner Floral Watermark */}
            <svg
              className="absolute -bottom-6 -left-6 w-56 h-56 opacity-25"
              viewBox="0 0 200 200"
              fill="none"
            >
              <circle cx="55" cy="145" r="26" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="82" cy="118" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="28" cy="118" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="55" cy="92" r="24" fill="#FFFFFF" stroke="#B8AFA4" strokeWidth="1.5" />
              <circle cx="55" cy="118" r="10" fill="#D5CEC4" />
              <path
                d="M90,155 C120,165 145,145 155,120 C130,115 105,130 90,155 Z"
                fill="#E5E0D8"
                stroke="#B8AFA4"
                strokeWidth="1.2"
              />
            </svg>
          </>
        )}

        {/* Gentle Floating Pearl & Botanical Motifs */}
        {PARTICLES.map((p, idx) => (
          <div
            key={idx}
            className="particle-down"
            style={{
              left: p.left,
              animationDelay: `-${(idx * 1.4).toFixed(1)}s`,
              animationDuration: p.duration,
            }}
          >
            {theme === 'kuwaiti' && (
              /* Antique Gold 8-Point Filigree Star */
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <rect
                  x="6"
                  y="6"
                  width="12"
                  height="12"
                  stroke="#B89F78"
                  strokeWidth="1.2"
                  strokeOpacity="0.55"
                />
                <rect
                  x="6"
                  y="6"
                  width="12"
                  height="12"
                  transform="rotate(45 12 12)"
                  stroke="#B89F78"
                  strokeWidth="1.2"
                  strokeOpacity="0.55"
                />
                <circle cx="12" cy="12" r="1.8" fill="#B89F78" fillOpacity="0.6" />
              </svg>
            )}

            {theme === 'gold' && (
              /* Luminous Champagne Pearl Orb */
              <span
                className="block rounded-full border border-[#C9B391]/50"
                style={{
                  width: '11px',
                  height: '11px',
                  background:
                    'radial-gradient(circle at 30% 30%, #FFFFFF 0%, #EFE6D8 65%, #D5C3A8 100%)',
                  boxShadow: '0 2px 8px rgba(184, 159, 120, 0.25)',
                }}
              />
            )}

            {theme === 'petals' && (
              /* Translucent Pearl-White Blossom (Photo 1 & 3) */
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="7" r="4" fill="#FFFFFF" stroke="#C8C1B8" strokeWidth="1" />
                <circle cx="20.5" cy="12" r="4" fill="#FFFFFF" stroke="#C8C1B8" strokeWidth="1" />
                <circle cx="18" cy="19.5" r="4" fill="#FFFFFF" stroke="#C8C1B8" strokeWidth="1" />
                <circle cx="10" cy="19.5" r="4" fill="#FFFFFF" stroke="#C8C1B8" strokeWidth="1" />
                <circle cx="7.5" cy="12" r="4" fill="#FFFFFF" stroke="#C8C1B8" strokeWidth="1" />
                <circle cx="14" cy="14" r="2.2" fill="#D5CEC4" />
              </svg>
            )}

            {theme === 'leaves' && (
              /* Muted Sage Botanical Leaf (Photo 2) */
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <path
                  d="M19 3C11 3 5 9 5 17C5 19 6 20 8 20C16 20 21 14 21 6C21 4 20 3 19 3Z"
                  fill="#8CA38E"
                  fillOpacity="0.45"
                />
              </svg>
            )}
          </div>
        ))}
      </div>










      <div className="relative z-10 w-full max-w-md space-y-3">
        {/* Top Bar with Language Pill */}
        <div className="flex items-center justify-between px-1">
          <span className={`text-[11px] font-semibold tracking-wider ${palette.accentText}`}>
            {theme === 'kuwaiti'
              ? isAr
                ? 'دعوة زفاف خاصة'
                : 'PRIVATE WEDDING INVITATION'
              : isAr
              ? 'دعوة خاصة'
              : 'SPECIAL INVITATION'}
          </span>
          <button
            type="button"
            onClick={() => setLang(isAr ? 'en' : 'ar')}
            className={`inline-flex items-center gap-1.5 ${palette.cardBg} border ${palette.border} px-3 py-1 rounded-full text-xs font-semibold ${palette.accentText} shadow-2xs transition`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t.switchLang}</span>
          </button>
        </div>






          {/* Unified Single Luxury Card */}
        <div
          className={`${palette.cardBg} rounded-[32px] shadow-[0_14px_40px_-12px_rgba(122,99,66,0.14)] border ${palette.border} overflow-hidden`}
        >
          {event.invitation_image_url && (
            <div className={`relative border-b ${palette.border}`}>
              <img
                src={event.invitation_image_url}
                alt={event.title}
                className="w-full h-auto object-contain block"
              />
            </div>
          )}

          <div className="p-3.5 sm:p-5">
            {/* Double-Lined Ornate Kuwaiti Frame */}
            <div
              className={`relative border ${palette.border} rounded-[26px] p-1.5 bg-gradient-to-b ${palette.innerBg}`}
            >
              <div
                className={`border ${palette.border} rounded-[21px] px-4 py-6 sm:px-6 sm:py-7 text-center space-y-4`}
              >
                {/* Top Arabesque Filigree Crest */}
                <div className={`flex flex-col items-center gap-1 ${palette.accentText}`}>
                  <svg width="72" height="18" viewBox="0 0 72 18" fill="none">
                    <path
                      d="M4 9H26M46 9H68"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeOpacity="0.4"
                    />
                    <path
                      d="M36 2L41 9L36 16L31 9L36 2Z"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      fill="currentColor"
                      fillOpacity="0.12"
                    />
                    <circle cx="26" cy="9" r="1.5" fill="currentColor" fillOpacity="0.6" />
                    <circle cx="46" cy="9" r="1.5" fill="currentColor" fillOpacity="0.6" />
                  </svg>
                </div>

                {event.host_name && (
                  <div
                    className={`inline-block text-xs font-bold border px-4 py-1 rounded-full ${palette.pillBg}`}
                  >
                    {t.hostedBy(event.host_name)}
                  </div>
                )}

                <p className={`text-xs font-semibold ${palette.accentText}`}>
                  {theme === 'kuwaiti' && isAr
                    ? 'بكل الحب والود نتشرف بدعوتكم لحضور'
                    : t.cordiallyInvited}
                </p>

                <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#2B241B]">
                  {event.title}
                </h1>






              {/* Guest Name Plaque */}
              <div className={`rounded-2xl py-3.5 px-4 border ${palette.plaqueBg}`}>
                <p className={`text-[11px] font-medium ${palette.accentText}`}>
                  {t.personalInviteFor}
                </p>
                <p className="text-lg font-bold text-[#1C1917] mt-0.5">
                  {initialGuest.full_name}
                </p>
                {!canChooseCount && initialGuest.extra_guests > 0 && (
                  <span className={`inline-flex items-center gap-1 mt-1.5 text-xs font-semibold border px-3 py-0.5 rounded-full ${palette.pillBg}`}>
                    <Users className="w-3 h-3" /> {t.plusGuests(initialGuest.extra_guests)}
                  </span>
                )}
              </div>

                      {/* Date & Location */}
              <div className={`pt-2 space-y-2.5 text-sm text-stone-700 border-t ${palette.border}`}>
                <div className="flex items-center justify-center gap-2 font-medium">
                  <Calendar className={`w-4 h-4 shrink-0 ${palette.accentText}`} />
                  <span>
                    {new Date(event.event_date).toLocaleDateString(isAr ? 'ar-KW' : 'en-KW', {
                      timeZone: 'Asia/Kuwait',
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>


                {event.location_name && (
                  <div className="flex items-center justify-center gap-2 font-medium">
                    <MapPin className={`w-4 h-4 shrink-0 ${palette.accentText}`} />
                    <span>{event.location_name}</span>
                  </div>
                )}

                {(event.maps_url || event.map_url) && (
                  <div className="pt-1.5">
                    <a
                      href={event.maps_url || event.map_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-xs font-bold transition ${palette.pillBg}`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{t.openMaps}</span>
                    </a>
                  </div>
                )}
              </div>
              <div className={`flex items-center justify-center gap-2 ${palette.accentText} pt-1`}>
                <span className="h-[1px] w-12 bg-current opacity-30" />
                <span className="text-[10px]">✦</span>
                <span className="h-[1px] w-12 bg-current opacity-30" />
              </div>

              {/* Unified RSVP Form */}
              {!isLocked ? (
                <div className="space-y-3.5 pt-1 text-start">
                  {canChooseCount && maxTotalPeople > 1 && (
                    <div className={`rounded-2xl p-3.5 border space-y-2 ${palette.plaqueBg}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-stone-700">
                          {t.chooseGuestsLabel}
                        </span>
                        <span className={`text-[11px] font-semibold border px-2.5 py-0.5 rounded-full ${palette.pillBg}`}>
                          {t.maxAllowed(maxTotalPeople)}
                        </span>
                      </div>
                      <div className="flex items-center justify-center gap-5 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedTotalPeople((n) => Math.max(1, n - 1))}
                          disabled={selectedTotalPeople <= 1}
                          className={`w-9 h-9 rounded-xl bg-white border ${palette.border} flex items-center justify-center text-stone-700 disabled:opacity-40`}
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="text-lg font-bold text-stone-900 min-w-[2rem] text-center">
                          {selectedTotalPeople}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTotalPeople((n) => Math.min(maxTotalPeople, n + 1))
                          }
                          disabled={selectedTotalPeople >= maxTotalPeople}
                          className={`w-9 h-9 rounded-xl bg-white border ${palette.border} flex items-center justify-center text-stone-700 disabled:opacity-40`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className={`w-full rounded-2xl border ${palette.plaqueBg} px-3.5 py-2.5 text-sm placeholder:text-stone-400 focus:outline-none`}
                  />

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleResponse('accepted')}
                      className={`flex items-center justify-center gap-2 rounded-2xl ${palette.btnBg} text-white font-bold py-3.5 text-sm shadow-sm active:scale-[0.99] transition disabled:opacity-50`}
                    >
                      <Check className="w-4 h-4" />
                      {loading ? t.saving : t.acceptBtn}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleResponse('declined')}
                      className={`flex items-center justify-center gap-2 rounded-2xl border ${palette.plaqueBg} text-stone-700 font-semibold py-3.5 text-sm active:scale-[0.99] transition disabled:opacity-50`}
                    >
                      <X className="w-4 h-4" />
                      {loading ? t.saving : t.declineBtn}
                    </button>
                  </div>
                </div>
              ) : status === 'accepted' ? (
                <div className="pt-2 text-center space-y-4">
                  <div className="space-y-1">
                    <h2 className={`text-lg font-bold ${palette.accentText}`}>{t.thanksTitle}</h2>
                    <p className="text-xs text-stone-600">{t.acceptedSub}</p>
                  </div>

                  <div className={`inline-flex items-center gap-1.5 text-xs font-bold border px-3.5 py-1 rounded-full ${palette.pillBg}`}>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.passTitle}</span>
                  </div>

                  <div className="flex justify-center py-1">
                    <div className={`p-3.5 bg-white rounded-2xl border-2 ${palette.border} shadow-xs`}>
                      <QRCodeSVG value={initialGuest.invite_token} size={170} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-bold text-stone-800">
                      {t.admits(selectedTotalPeople)}
                    </p>
                    <p className="text-xs text-stone-500">{t.scanHint}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadCalendar}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold border px-4 py-2 rounded-full transition ${palette.pillBg}`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{t.addToCalendar}</span>
                  </button>
                </div>
                          ) : (
                <div className="pt-2 text-center space-y-2">
                  <h2 className="text-lg font-bold text-stone-800">{t.thanksTitle}</h2>
                  <p className="text-sm text-stone-600">{t.declinedSub}</p>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
