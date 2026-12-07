import { createClient } from '@supabase/supabase-js';
import PrintReportButton from './PrintReportButton';

type Props = {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ lang?: string }>;
};

export default async function EventReportPage({ params, searchParams }: Props) {
  const { eventId } = await params;
  const { lang } = await searchParams;
  const isAr = lang !== 'en';

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [{ data: event }, { data: guests }, { data: collections }] = await Promise.all([
    supabase.from('events').select('*').eq('id', eventId).single(),
    supabase.from('guests').select('*').eq('event_id', eventId).order('created_at', { ascending: true }),
    supabase.from('collections').select('*').eq('event_id', eventId),
  ]);

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <p className="text-stone-600 font-semibold">Report not found.</p>
      </div>
    );
  }

  const activeGuests = (guests || []).filter((g: any) => g.status !== 'replaced');
  const collectionMap = Object.fromEntries((collections || []).map((c: any) => [c.id, c.name]));

  const attendedGuests = activeGuests.filter((g: any) => (g.arrived_count || 0) > 0);
  const declinedGuests = activeGuests.filter((g: any) => g.status === 'declined');
  const acceptedGuests = activeGuests.filter((g: any) => g.status === 'accepted');
  const pendingGuests = activeGuests.filter((g: any) => g.status === 'pending' || g.status === 'draft');

  const confirmedHeadcount = acceptedGuests.reduce(
    (sum: number, g: any) => sum + 1 + Number(g.extra_guests || 0),
    0
  );
  const arrivedHeadcount = attendedGuests.reduce(
    (sum: number, g: any) => sum + Number(g.arrived_count || 0),
    0
  );
  const attendancePct =
    confirmedHeadcount > 0 ? Math.round((arrivedHeadcount / confirmedHeadcount) * 100) : 0;

  // Sort: Attended -> Accepted -> Pending -> Declined
  const sortedGuests = [...activeGuests].sort((a: any, b: any) => {
    const rank = (g: any) => {
      if ((g.arrived_count || 0) > 0) return 1;
      if (g.status === 'accepted') return 2;
      if (g.status === 'pending' || g.status === 'draft') return 3;
      return 4;
    };
    return rank(a) - rank(b);
  });

  const formatTime = (g: any) => {
    const raw =
      g.last_checked_in_at || g.checked_in_at || g.arrived_at || g.updated_at;
    if (!raw) return '';
    return new Date(raw).toLocaleTimeString(isAr ? 'ar-KW' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderStatusBadge = (status: string) => {
    if (status === 'accepted') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
          {isAr ? 'مؤكد' : 'Accepted'}
        </span>
      );
    }
    if (status === 'declined') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 shadow-2xs">
          {isAr ? 'معتذر' : 'Declined'}
        </span>
      );
    }
    if (status === 'draft') {
      return (
        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200 shadow-2xs">
          {isAr ? 'غير مرسل' : 'Draft'}
        </span>
      );
    }
    return (
      <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs">
        {isAr ? 'بانتظار الرد' : 'Pending'}
      </span>
    );
  };
  return (
    <main
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-stone-100 print:bg-white text-[#1C1917] py-5 px-4 print:p-0"
    >
      <div className="max-w-3xl mx-auto bg-white border border-stone-200 print:border-none rounded-2xl print:rounded-none p-5 sm:p-6 print:p-0 shadow-sm print:shadow-none">
        <div className="bg-[#FAF8F5] border border-stone-200 border-t-4 border-t-[#2E5A44] rounded-xl p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#B48A5A]">
              {isAr ? 'تقرير تحليل الحضور والضيوف' : 'Event Attendance & Guest Analytics'}
            </p>
            <h1 className="text-base sm:text-lg font-bold mt-0.5">{event.title}</h1>
            <p className="text-[11px] text-stone-600 mt-0.5">
              {event.host_name ? `${isAr ? 'المضيف:' : 'Host:'} ${event.host_name} • ` : ''}
              {new Date(event.event_date).toLocaleDateString(isAr ? 'ar-KW' : 'en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
              {event.location_name ? ` • ${event.location_name}` : ''}
            </p>
          </div>
          <PrintReportButton label={isAr ? 'حفظ كـ PDF / طباعة' : 'Save as PDF / Print'} />
        </div>

        {/* KPI Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
          <div className="border border-stone-200 rounded-xl p-2.5">
            <p className="text-[10px] text-stone-500 font-semibold">{isAr ? 'إجمالي المدعوين' : 'Total Invited'}</p>
            <p className="text-lg font-extrabold mt-0.5">{activeGuests.length}</p>
          </div>
          <div className="border border-stone-200 rounded-xl p-2.5">
            <p className="text-[10px] text-stone-500 font-semibold">{isAr ? 'المؤكدون للحضور' : 'Confirmed'}</p>
            <p className="text-lg font-extrabold text-[#2E5A44] mt-0.5">{confirmedHeadcount}</p>
          </div>
          <div className="border border-stone-200 rounded-xl p-2.5">
            <p className="text-[10px] text-stone-500 font-semibold">{isAr ? 'الحضور الفعلي' : 'Attended'}</p>
            <p className="text-lg font-extrabold text-[#B48A5A] mt-0.5">
              {arrivedHeadcount}{' '}
              <span className="text-[10px] font-semibold text-stone-500">({attendancePct}%)</span>
            </p>
          </div>
          <div className="border border-stone-200 rounded-xl p-2.5">
            <p className="text-[10px] text-stone-500 font-semibold">{isAr ? 'المعتذرون / الانتظار' : 'Declined / Pending'}</p>
            <p className="text-lg font-extrabold text-red-700 mt-0.5">
              {declinedGuests.length}{' '}
              <span className="text-[10px] font-semibold text-stone-500">/ {pendingGuests.length}</span>
            </p>
          </div>
        </div>

        {/* Single Master Guest & Attendance Log */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs sm:text-sm font-bold text-stone-900">
              {isAr ? 'سجل المدعوين والحضور' : 'Guest & Attendance Log'}
            </h2>
            <span className="bg-[#FAF8F5] border border-stone-200 text-stone-700 text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full">
              {sortedGuests.length} {isAr ? 'مدعو' : 'guests'}
            </span>
          </div>

          {sortedGuests.length === 0 ? (
            <p className="text-xs text-stone-400">{isAr ? 'لا يوجد مدعوون.' : 'No invited guests.'}</p>
          ) : (
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-[11px]">
                <thead className="bg-[#FAF8F5] text-stone-600 border-b border-stone-200">
                  <tr>
                    <th className="p-2 text-start">#</th>
                    <th className="p-2 text-start">{isAr ? 'اسم الضيف' : 'Guest Name'}</th>
                    <th className="p-2 text-start">{isAr ? 'المجموعة' : 'Group'}</th>
                    <th className="p-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="p-2 text-start">{isAr ? 'الدخول / الوقت' : 'Door Check-In'}</th>
                    <th className="p-2 text-start">{isAr ? 'ملاحظة الضيف' : 'Guest Note'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {sortedGuests.map((g: any, i: number) => {
                    const totalParty = 1 + Number(g.extra_guests || 0);
                    const arrived = Number(g.arrived_count || 0);
                    const timeStr = formatTime(g);

                    return (
                      <tr key={g.id} className="break-inside-avoid">
                        <td className="p-2 text-stone-500">{i + 1}</td>
                        <td className="p-2 font-bold text-stone-900">{g.full_name}</td>
                        <td className="p-2 text-stone-600">
                          {collectionMap[g.collection_id] || (isAr ? 'عام' : 'General')}
                        </td>
                        <td className="p-2">{renderStatusBadge(g.status)}</td>
                        <td className="p-2">
                          {arrived > 0 ? (
                            <span className="text-emerald-700 font-bold">
                              {isAr ? 'حضر' : 'Arrived'} ({arrived}/{totalParty})
                              {timeStr ? ` • ${timeStr}` : ''}
                            </span>
                          ) : totalParty > 1 ? (
                            <span className="text-stone-500">
                              {totalParty} {isAr ? 'أشخاص' : 'guests'}
                            </span>
                          ) : (
                            <span className="text-stone-400">—</span>
                          )}
                        </td>
                        <td className="p-2 italic text-stone-600 max-w-[200px]">
                          {g.guest_note || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-4 pt-2.5 border-t border-stone-200 text-[10px] text-stone-400 flex justify-between">
          <span>{isAr ? 'تم إنشاء التقرير تلقائياً' : 'Generated automatically'}</span>
          <span>{new Date().toLocaleDateString(isAr ? 'ar-KW' : 'en-US')}</span>
        </div>
      </div>
    </main>
  );
}
