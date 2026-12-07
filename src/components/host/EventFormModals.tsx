'use client';

import { useState, useEffect } from 'react';
import { X, ImagePlus } from 'lucide-react';
import { createClient } from '@/lib/supabase';
import ThemePicker, { RsvpTheme } from './ThemePicker';

interface EventFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  userId: string;
  initialEvent?: any;
  isAr: boolean;
  onClose: () => void;
  onSaved: (savedEvent: any) => void;
  notify: (msg: string) => void;
}

const MESSAGE_PRESETS = {
  ar: [
    'بحضوركم تكتمل فرحتنا ويزدان مجلسنا، نتشرف بتواجدكم معنا.',
    'يسرّنا دعوتكم لمشاركتنا هذه المناسبة السعيدة، أهلاً وسهلاً بالجميع.',
  ],
  en: [
    'Your presence will make our celebration complete. We look forward to welcoming you.',
    'We are honored to invite you to share this special occasion with us.',
  ],
};

export default function EventFormModal({
  open,
  mode,
  userId,
  initialEvent,
  isAr,
  onClose,
  onSaved,
  notify,
}: EventFormModalProps) {
  const supabase = createClient();

  const [title, setTitle] = useState('');
  const [hostName, setHostName] = useState('');
  const [hostPhone, setHostPhone] = useState('');
  const [theme, setTheme] = useState<RsvpTheme>('petals');
  const [eventDate, setEventDate] = useState('');
  const [locationName, setLocationName] = useState('');
  const [mapsUrl, setMapsUrl] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [guestLimit, setGuestLimit] = useState(100);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
   useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialEvent) {
      setTitle(initialEvent.title || '');
      setHostName(initialEvent.host_name || '');
      setHostPhone(initialEvent.host_phone || '');
      setTheme((initialEvent.theme as RsvpTheme) || 'petals');
      if (initialEvent.event_date) {
        const d = new Date(initialEvent.event_date);
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kuwait',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).formatToParts(d);
        const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
        const hr = get('hour') === '24' ? '00' : get('hour');
        setEventDate(`${get('year')}-${get('month')}-${get('day')}T${hr}:${get('minute')}`);
      } else {
        setEventDate('');
      }
      setLocationName(initialEvent.location_name || '');
      setMapsUrl(initialEvent.maps_url || '');
      setCustomMessage(initialEvent.custom_message || '');
      setGuestLimit(initialEvent.guest_limit || 100);
      setImageFile(null);
    } else {
      setTitle('');
      setHostName('');
      setHostPhone('');
      setTheme('petals');
      setEventDate('');
      setLocationName('');
      setMapsUrl('');
      setCustomMessage('');
      setGuestLimit(100);
      setImageFile(null);

      supabase.auth.getUser().then(({ data }) => {
        const savedPhone =
          data?.user?.user_metadata?.phone ||
          data?.user?.user_metadata?.phone_number ||
          data?.user?.phone ||
          '';
        if (savedPhone) setHostPhone(String(savedPhone));
      });
    }
  }, [open, mode, initialEvent]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !locationName.trim()) return;

        const { data: authData } = await supabase.auth.getUser();
    const currentUser = authData?.user;
    const isAdmin =
      currentUser?.email?.toLowerCase() ===
      process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase();
    const limit = Number(currentUser?.user_metadata?.guest_limit || 0);

    if (!isAdmin && limit <= 0) {
      setSaving(false);
      alert(
        isAr
          ? 'حسابك غير مفعّل بعد. يرجى التواصل مع الإدارة لتفعيل الباقة.'
          : 'Your account is not activated yet. Please contact admin.'
      );
      return;
    }

    if (mode === 'create' && !eventDate) return;

    setSaving(true);
    let imageUrl = mode === 'edit' ? initialEvent?.invitation_image_url || null : null;

    if (imageFile) {
      const ext = imageFile.name.split('.').pop();
      const filePath = `${userId}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('invitations')
        .upload(filePath, imageFile, { upsert: true });

      if (uploadErr) {
        setSaving(false);
        alert(uploadErr.message);
        return;
      }

      const { data: pubData } = supabase.storage
        .from('invitations')
        .getPublicUrl(filePath);
      imageUrl = pubData.publicUrl;
    }

    if (mode === 'edit' && initialEvent) {
      const payload: any = {
        title: title.trim(),
        host_name: hostName.trim() || null,
        host_phone: hostPhone.trim() || null,
        theme,
        location_name: locationName.trim(),
        maps_url: mapsUrl.trim() || null,
        custom_message: customMessage.trim() || null,
        invitation_image_url: imageUrl,
      };
       if (eventDate) {
        payload.event_date = `${eventDate}:00+03:00`;
      }


      const { data: updated, error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', initialEvent.id)
        .select()
        .single();

      setSaving(false);
      if (error) {
        alert(error.message);
        return;
      }

      notify(isAr ? 'تم تحديث تفاصيل المناسبة بنجاح' : 'Event updated successfully');
      onSaved(updated);
      onClose();
      return;
    }

    const randomPin = Math.floor(1000 + Math.random() * 9000).toString();
    const { data: created, error } = await supabase
      .from('events')
      .insert({
        host_id: userId,
        title: title.trim(),
        host_name: hostName.trim() || null,
        host_phone: hostPhone.trim() || null,
        theme,
        event_date: `${eventDate}:00+03:00`,
        location_name: locationName.trim(),
        maps_url: mapsUrl.trim() || null,
        custom_message: customMessage.trim() || null,
        invitation_image_url: imageUrl,
        guest_limit: 0,
        scanner_pin: randomPin,
      })
      .select()
      .single();

    setSaving(false);
    if (error) {
      alert(error.message);
      return;
    }

    notify(isAr ? 'تم إنشاء المناسبة بنجاح' : 'Event created successfully');
    onSaved(created);
    onClose();
  }
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-stone-900">
            {mode === 'edit'
              ? isAr
                ? 'تعديل تفاصيل المناسبة'
                : 'Edit Event Details'
              : isAr
              ? 'إنشاء مناسبة جديدة'
              : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isAr ? 'عنوان المناسبة *' : 'Event Title *'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isAr ? 'مثال: حفل زفاف خالد' : 'e.g. Khaled Wedding'}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isAr ? 'اسم الداعي (يظهر في الرسالة)' : 'Host Name (Shown in Invite)'}
              </label>
              <input
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder={isAr ? 'مثال: عائلة الفهد / أم خالد' : 'e.g. Al-Fahad Family'}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {isAr
                ? 'رقم واتساب المضيف (لإرسال تقرير الحضور PDF تلقائياً بعد المناسبة)'
                : 'Host WhatsApp Number (Receives automatic PDF report after event)'}
            </label>
            <input
              type="tel"
              dir="ltr"
              value={hostPhone}
              onChange={(e) => setHostPhone(e.target.value)}
              placeholder="+965 9999 9999"
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
            />
          </div>

          {/* Live Animated RSVP Design Picker */}
          <ThemePicker value={theme} onChange={setTheme} isAr={isAr} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isAr ? 'التاريخ والوقت *' : 'Date & Time *'}
              </label>
              <input
                type="datetime-local"
                required={mode === 'create'}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isAr ? 'اسم القاعة أو الموقع *' : 'Venue / Location Name *'}
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder={isAr ? 'فندق الفورسيزونز - الكويت' : 'Four Seasons Kuwait'}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {isAr ? 'رابط خرائط جوجل (اختياري)' : 'Google Maps Link (Optional)'}
            </label>
            <input
              type="url"
              dir="ltr"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://google.com..."
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {isAr ? 'صورة الدعوة (تُرسل بالواتساب وتظهر بالصفحة)' : 'Invitation Image'}
              </label>
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-3 py-2.5 text-xs font-semibold text-stone-700 cursor-pointer hover:border-[#2E5A44]">
                <ImagePlus className="w-4 h-4 text-[#2E5A44]" />
                <span className="truncate">
                  {imageFile
                    ? imageFile.name
                    : isAr
                    ? 'اختر صورة الدعوة'
                    : 'Choose Image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>





          </div>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#2E5A44] text-white text-xs font-bold shadow-xs disabled:opacity-50"
            >
              {saving
                ? isAr
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : mode === 'edit'
                ? isAr
                  ? 'حفظ التعديلات'
                  : 'Save Changes'
                : isAr
                ? 'إنشاء المناسبة'
                : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
