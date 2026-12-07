'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Users, ClipboardPaste, ContactRound, Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase';

interface FastGuestModalProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  collections: any[];
  existingPhones: Set<string>;
  guestLimit: number;
  currentGuestCount: number;
  isAr: boolean;
  onGuestsAdded: () => void;
  notify: (msg: string) => void;
}

interface DraftGuest {
  id: string;
  full_name: string;
  phone_number: string;
  max_companions: number;
}

function normalizeKuwaitPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 8) return `965${digits}`;
  if (digits.startsWith('00965')) return digits.slice(2);
  return digits;
}

export default function FastGuestModal({
  open,
  onClose,
  eventId,
  collections,
  existingPhones,
  guestLimit,
  currentGuestCount,
  isAr,
  onGuestsAdded,
  notify,
}: FastGuestModalProps) {
  const supabase = createClient();
  const vcfInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'quick' | 'paste'>('quick');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    collections[0]?.id || ''
  );

  const [quickName, setQuickName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickMaxCompanions, setQuickMaxCompanions] = useState<number>(0);

  const [pasteText, setPasteText] = useState('');
  const [drafts, setDrafts] = useState<DraftGuest[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedCollectionId && collections?.[0]?.id) {
      setSelectedCollectionId(collections[0].id);
    }
  }, [collections, selectedCollectionId]);

  if (!open) return null;

  const draftedHeads = drafts.reduce((sum, d) => sum + 1 + d.max_companions, 0);
  const remainingQuota = Math.max(0, guestLimit - currentGuestCount - draftedHeads);

  function addDraftRow(name: string, rawPhone: string, maxComp = 0) {
    const cleanPhone = normalizeKuwaitPhone(rawPhone);
    const cleanName = name.trim() || (isAr ? 'ضيف كريم' : 'Guest');
    if (cleanPhone.length < 8) return false;
    if (existingPhones.has(cleanPhone) || drafts.some((d) => d.phone_number === cleanPhone)) {
      return false;
    }
    setDrafts((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        full_name: cleanName,
        phone_number: cleanPhone,
        max_companions: Math.max(0, Math.min(20, maxComp)),
      },
      ...prev,
    ]);
    return true;
  }

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!quickPhone.trim()) return;
    const added = addDraftRow(quickName, quickPhone, quickMaxCompanions);
    if (!added) {
      alert(
        isAr
          ? 'رقم الهاتف غير صحيح أو مضاف مسبقاً'
          : 'Invalid phone number or already added'
      );
      return;
    }
    setQuickName('');
    setQuickPhone('');
    setQuickMaxCompanions(0);
  }

  async function handlePickFromPhoneContacts() {
    const nav = navigator as any;
    if (nav.contacts && typeof nav.contacts.select === 'function') {
      try {
        const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
        let addedCount = 0;
        for (const c of picked) {
          const name = Array.isArray(c.name) ? c.name[0] : c.name || '';
          const tel = Array.isArray(c.tel) ? c.tel[0] : c.tel || '';
          if (tel && addDraftRow(name, tel, 0)) {
            addedCount++;
          }
        }
        if (addedCount > 0) {
          notify(isAr ? `تمت إضافة ${addedCount} جهة اتصال` : `Added ${addedCount} contacts`);
        }
        return;
      } catch {
        // Fallback to .vcf picker if blocked or cancelled
      }
    }

    vcfInputRef.current?.click();
  }

  function handleVcfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const cards = text.split(/BEGIN:VCARD/i).slice(1);
      let addedCount = 0;

      for (const card of cards) {
        const fnMatch = card.match(/^FN(?:;[^:]*)?:(.+)$/im);
        const nMatch = card.match(/^N(?:;[^:]*)?:([^;\r\n]*);([^;\r\n]*)/im);
        const telMatches = [...card.matchAll(/^TEL(?:;[^:]*)?:(.+)$/gim)];
        const rawPhone = telMatches[0]?.[1]?.trim();

        if (rawPhone) {
          const name =
            fnMatch?.[1]?.trim() ||
            [nMatch?.[2], nMatch?.[1]].filter(Boolean).join(' ').trim();
          if (addDraftRow(name, rawPhone, 0)) {
            addedCount++;
          }
        }
      }

      if (addedCount > 0) {
        notify(isAr ? `تمت إضافة ${addedCount} جهة اتصال` : `Added ${addedCount} contacts`);
      } else {
        alert(
          isAr
            ? 'لم يتم العثور على أرقام جديدة في ملف جهات الاتصال (.vcf).'
            : 'No new phone numbers found in the contact card (.vcf).'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }
  function handleParsePaste() {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let addedCount = 0;
    for (const line of lines) {
      const phoneMatch = line.match(/(\+?\d[\d\s\-()]{6,}\d)/);
      if (!phoneMatch) continue;
      const rawPhone = phoneMatch[0];
      const namePart = line
        .replace(rawPhone, '')
        .replace(/[-–—:,|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (addDraftRow(namePart, rawPhone, 0)) {
        addedCount++;
      }
    }

    if (addedCount > 0) {
      setPasteText('');
      notify(isAr ? `تم استخراج ${addedCount} ضيف بنجاح` : `Extracted ${addedCount} guests`);
    } else {
      alert(
        isAr
          ? 'لم يتم العثور على أرقام جديدة. تأكد أن كل سطر يحتوي على الاسم ورقم الهاتف.'
          : 'No new valid phone numbers found. Make sure each line has a name and number.'
      );
    }
  }

  async function handleSaveAll() {
    if (drafts.length === 0) return;

    if (guestLimit <= 0) {
      alert(
        isAr
          ? 'هذه المناسبة غير مفعّلة لإضافة ضيوف. يرجى التواصل مع الإدارة لتفعيل الباقة.'
          : 'This event is not activated to add guests. Please contact admin.'
      );
      return;
    }

    if (currentGuestCount + draftedHeads > guestLimit) {
      alert(
        isAr
          ? `تجاوزت الحد الأقصى للباقة (${guestLimit} ضيف)`
          : `Exceeds your event quota (${guestLimit} guests)`
      );
      return;
    }

    setSaving(true);
    const targetCol = selectedCollectionId || collections[0]?.id || null;
    const rows = drafts.map((d) => ({
      event_id: eventId,
      collection_id: targetCol,
      full_name: d.full_name,
      phone_number: d.phone_number,
      max_companions: d.max_companions,
      extra_guests: 0,
      status: 'draft',
    }));

    const { error } = await supabase.from('guests').insert(rows);
    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    setDrafts([]);
    onGuestsAdded();
    onClose();
    notify(
      isAr
        ? `تم حفظ ${rows.length} ضيف في القائمة`
        : `Saved ${rows.length} guests to your event`
    );
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <input
        ref={vcfInputRef}
        type="file"
        accept=".vcf,text/vcard,text/x-vcard"
        onChange={handleVcfUpload}
        className="hidden"
      />

      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-xl border border-stone-200 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <div>
            <h2 className="text-base font-bold text-[#1C1917]">
              {isAr ? 'إضافة ضيوف بسرعة' : 'Quick Add Guests'}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {isAr
                ? `المتبقي في الباقة: ${remainingQuota} ضيف`
                : `Remaining in package: ${remainingQuota} guests`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {collections.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-600">
                {isAr ? 'القائمة / المجموعة' : 'Guest Group'}
              </label>
              <select
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-sm focus:outline-none"
              >
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('quick')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
                tab === 'quick'
                  ? 'bg-white text-[#1C1917] shadow-2xs'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة فردية / جهات اتصال' : 'Single / Contacts'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('paste')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
                tab === 'paste'
                  ? 'bg-white text-[#1C1917] shadow-2xs'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>{isAr ? 'لصق قائمة دفعة واحدة' : 'Smart Bulk Paste'}</span>
            </button>
          </div>
          {tab === 'quick' ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={handlePickFromPhoneContacts}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#2E5A44]/30 bg-[#2E5A44]/5 hover:bg-[#2E5A44]/10 text-[#2E5A44] text-xs font-bold transition"
                >
                  <ContactRound className="w-4 h-4" />
                  <span>
                    {isAr
                      ? 'اختر من جهات الاتصال (أو ملف .vcf)'
                      : 'Pick from Contacts (or .vcf card)'}
                  </span>
                </button>
                <p className="text-[11px] text-stone-500 px-1">
                  {isAr
                    ? 'على آيفون: افتح تطبيق جهات الاتصال ← مشاركة جهة الاتصال أو القائمة (.vcf) ← حفظ في الملفات ثم اخترها هنا.'
                    : 'On iPhone: open Contacts app → Share Contact or List (.vcf) → Save to Files, then select it here.'}
                </p>
              </div>

              <form onSubmit={handleQuickAdd} className="space-y-3 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder={isAr ? 'اسم الضيف (مثال: أم خالد)' : 'Guest name'}
                    className="rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:border-[#2E5A44]"
                  />
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={quickPhone}
                    onChange={(e) => setQuickPhone(e.target.value)}
                    placeholder="9XXXXXXX"
                    className="rounded-xl border border-stone-200 px-3 py-2.5 text-sm text-start focus:outline-none focus:border-[#2E5A44]"
                  />
                </div>

                <div className="flex items-center justify-between bg-[#FAF8F5] border border-stone-200 rounded-xl px-3.5 py-2">
                  <span className="text-xs font-medium text-stone-600">
                    {isAr
                      ? 'الحد الأقصى للمرافقين (0 = بدون مرافقين):'
                      : 'Max companions (0 = guest only):'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={quickMaxCompanions}
                    onChange={(e) => setQuickMaxCompanions(Number(e.target.value) || 0)}
                    className="w-16 rounded-lg border border-stone-200 bg-white px-2 py-1 text-center text-sm font-bold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-[#1C1917] hover:bg-stone-800 text-white font-bold py-2.5 rounded-xl text-xs transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'أضف للقائمة المؤقتة' : 'Add to Staging List'}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={
                  isAr
                    ? 'الصق الأسماء والأرقام هنا (كل ضيف في سطر):\nأم محمد 99123456\nنورة العتيبي 66123456'
                    : 'Paste names & numbers (one per line):\nSara 99123456\nNoura 66123456'
                }
                className="w-full rounded-xl border border-stone-200 p-3 text-sm focus:outline-none focus:border-[#2E5A44]"
              />
              <button
                type="button"
                onClick={handleParsePaste}
                className="w-full bg-[#1C1917] hover:bg-stone-800 text-white font-bold py-2.5 rounded-xl text-xs transition"
              >
                {isAr ? 'استخراج وإضافة للقائمة المؤقتة' : 'Extract to Staging List'}
              </button>
            </div>
          )}

          {drafts.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-stone-200">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span>
                  {isAr
                    ? `القائمة المؤقتة (${drafts.length})`
                    : `Staged Guests (${drafts.length})`}
                </span>
                <button
                  type="button"
                  onClick={() => setDrafts([])}
                  className="text-red-600 hover:underline font-medium"
                >
                  {isAr ? 'مسح الكل' : 'Clear all'}
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {drafts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between bg-[#FAF8F5] border border-stone-200/80 rounded-xl px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-stone-800">{d.full_name}</p>
                      <p className="text-stone-500 font-mono" dir="ltr">
                        +{d.phone_number}
                        {d.max_companions > 0 ? ` • +${d.max_companions}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrafts((prev) => prev.filter((item) => item.id !== d.id))}
                      className="p-1.5 text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-stone-200 bg-[#FAF8F5] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-600 hover:bg-stone-50"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={drafts.length === 0 || saving}
            onClick={handleSaveAll}
            className="flex-1 bg-[#2E5A44] hover:bg-[#234735] disabled:opacity-40 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition"
          >
            {saving
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isAr
              ? `حفظ ${drafts.length} ضيف`
              : `Save ${drafts.length} Guests`}
          </button>
        </div>
      </div>
    </div>
  );
}
