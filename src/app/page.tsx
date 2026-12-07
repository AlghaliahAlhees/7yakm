"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  Search,
  ExternalLink,
  RefreshCw,
  UserPlus,
  CheckCircle2,
  LogOut,
  QrCode,
  ArrowUp,
  ArrowDown,
  KeyRound,
  GripVertical,
  Globe,
  Copy,
  Send,
  Bell,
  FileText,
  Lock,
} from "lucide-react";

import { createClient } from "@/lib/supabase";
import { openEventAnalyticsReport } from "@/lib/eventPdfReport";
import AuthForm from "../components/AuthForm";
import {
  ReplaceGuestModal,
  CopyFromEventModal,
} from "../components/HostModals";
import EventFormModal from "@/components/host/EventFormModals";
import FastGuestModal from "@/components/host/FastGuestModal";

export default function HostDashboardPage() {
  const supabase = createClient();
  const [user, setUser] = useState<any>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [collections, setCollections] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [newCollectionName, setNewCollectionName] = useState("");
  const [showNewEventModal, setShowNewEventModal] = useState(false);
  const [showEditEventModal, setShowEditEventModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [replacingGuest, setReplacingGuest] = useState<any>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [editingPin, setEditingPin] = useState(false);
  const [pinDraft, setPinDraft] = useState("");
  const [draggedColIndex, setDraggedColIndex] = useState<number | null>(null);
  const [lang, setLang] = useState<"en" | "ar">("ar");
  const isAr = lang === "ar";
  const [events, setEvents] = useState<any[]>([]);
  const [showCopyModal, setShowCopyModal] = useState(false);

  function notify(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        loadEvents(data.user.id);
      }
    });
  }, []);

  async function loadEvents(userId: string) {
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("host_id", userId)
      .order("created_at", { ascending: false });

    const list = data || [];
    setEvents(list);
    if (list.length > 0) {
      selectEvent(list[0]);
    } else {
      setSelectedEvent(null);
      setCollections([]);
      setGuests([]);
    }
  }

  async function selectEvent(evInput: any) {
    const ev = Array.isArray(evInput) ? evInput[0] : evInput;
    if (!ev?.id) return;
    setSelectedEvent(ev);
    const [{ data: cols }, { data: gst }] = await Promise.all([
      supabase
        .from("collections")
        .select("*")
        .eq("event_id", ev.id)
        .order("sort_order"),
      supabase
        .from("guests")
        .select("*")
        .eq("event_id", ev.id)
        .order("created_at", { ascending: false }),
    ]);
    setCollections(cols || []);
    setGuests(gst || []);
  }
  async function handleAddCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    const ev = Array.isArray(selectedEvent) ? selectedEvent[0] : selectedEvent;
    if (!ev?.id) {
      alert("No active event selected. Please refresh the page.");
      return;
    }

    const { data, error } = await supabase
      .from("collections")
      .insert({ event_id: ev.id, name: newCollectionName.trim() })
      .select()
      .single();

    if (error) {
      alert(`Error adding group: ${error.message}`);
      return;
    }
    if (data) {
      setCollections([...collections, data]);
      setNewCollectionName("");
    }
  }

  async function handleDeleteCollection(
    collectionId: string,
    collectionName: string,
  ) {
    if (
      !confirm(
        `Delete "${collectionName}"? Guests inside will move to General / Unassigned.`,
      )
    )
      return;

    const { error } = await supabase
      .from("collections")
      .delete()
      .eq("id", collectionId);
    if (error) {
      alert(`Error deleting group: ${error.message}`);
      return;
    }
    setCollections((prev) => prev.filter((c) => c.id !== collectionId));
    setGuests((prev) =>
      prev.map((g) =>
        g.collection_id === collectionId ? { ...g, collection_id: null } : g,
      ),
    );
  }

  async function handleMoveCollection(index: number, direction: "up" | "down") {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= collections.length) return;

    const updated = [...collections];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);

    const reindexed = updated.map((c, idx) => ({ ...c, sort_order: idx }));
    setCollections(reindexed);
    notify(`Moved "${moved.name}" ${direction}`);

    await Promise.all(
      reindexed.map((c) =>
        supabase
          .from("collections")
          .update({ sort_order: c.sort_order })
          .eq("id", c.id),
      ),
    );
  }

  async function handleDropCollection(targetIndex: number) {
    if (
      draggedColIndex === null ||
      draggedColIndex === targetIndex ||
      targetIndex < 0
    )
      return;

    const updated = [...collections];
    const [moved] = updated.splice(draggedColIndex, 1);
    updated.splice(targetIndex, 0, moved);

    const reindexed = updated.map((c, idx) => ({ ...c, sort_order: idx }));
    setCollections(reindexed);
    setDraggedColIndex(null);
    notify(`Reordered "${moved.name}"`);

    await Promise.all(
      reindexed.map((c) =>
        supabase
          .from("collections")
          .update({ sort_order: c.sort_order })
          .eq("id", c.id),
      ),
    );
  }

  async function handleMoveGuestGroup(
    guestId: string,
    newCollectionId: string,
  ) {
    const targetId = newCollectionId || null;
    const { error } = await supabase
      .from("guests")
      .update({ collection_id: targetId })
      .eq("id", guestId);

    if (error) {
      alert(`Error moving guest: ${error.message}`);
      return;
    }
    setGuests((prev) =>
      prev.map((g) =>
        g.id === guestId ? { ...g, collection_id: targetId } : g,
      ),
    );
  }

  async function handleUpdateMaxCompanions(guestId: string, nextMax: number) {
    const cleanMax = Math.max(0, Math.min(20, nextMax));
    const { error } = await supabase
      .from("guests")
      .update({ max_companions: cleanMax })
      .eq("id", guestId);

    if (error) {
      alert(error.message);
      return;
    }

    setGuests((prev) =>
      prev.map((g) =>
        g.id === guestId ? { ...g, max_companions: cleanMax } : g,
      ),
    );
    notify(
      isAr
        ? `تم تحديث الحد الأقصى للمرافقين (${cleanMax})`
        : `Updated max companions (${cleanMax})`,
    );
  }

  async function handleDeleteGuest(guestId: string, guestName: string) {
    if (!confirm(`Remove ${guestName} from this event?`)) return;
    const { error } = await supabase.from("guests").delete().eq("id", guestId);
    if (error) {
      alert(`Error deleting guest: ${error.message}`);
      return;
    }
    setGuests((prev) => prev.filter((g) => g.id !== guestId));
  }
  async function dispatchPlatformWhatsApp(
    targetGuests: any[],
    isReminder: boolean,
  ) {
    const isAdmin =
      user?.email?.toLowerCase() ===
      process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase();
const guestLimit = Number(selectedEvent?.guest_limit || 0);

    if (!isAdmin && guestLimit <= 0) {
      alert(
        isAr
          ? "لا توجد باقة مفعّلة في حسابك حالياً. يرجى التواصل مع الإدارة لتفعيل باقة الدعوات."
          : "You do not have an active invitation package. Please contact support to activate your quota.",
      );
      return false;
    }

    const alreadySentCount = guests.filter((g) => g.status !== "draft").length;
    if (
      !isAdmin &&
      !isReminder &&
      alreadySentCount + targetGuests.length > guestLimit
    ) {
      const remaining = Math.max(0, guestLimit - alreadySentCount);
      alert(
        isAr
          ? `رصيد باقتك المتبقي هو ${remaining} دعوة فقط (الحد الأقصى ${guestLimit}). يرجى ترقية باقتك لإرسال المزيد.`
          : `You only have ${remaining} invites left in your ${guestLimit}-guest package. Upgrade your package to send more.`,
      );
      return false;
    }

    const ev = Array.isArray(selectedEvent) ? selectedEvent[0] : selectedEvent;
    if (!ev || targetGuests.length === 0) return false;

    setBusyAction("sending");
    const res = await fetch("/api/send-whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guests: targetGuests,
        event: ev,
        isReminder,
        lang,
      }),
    });

    const result = await res.json();
    setBusyAction(null);

    if (!res.ok) {
      alert(`WhatsApp send failed: ${result.error}`);
      return false;
    }

    if (result.simulated) {
      notify(
        isAr
          ? `تمت جدولة ${result.sent} رسالة عبر رقم المنصة (وضع التجربة)`
          : `Queued ${result.sent} message(s) via platform number (Test Mode)`,
      );
    } else {
      notify(
        isAr
          ? `تم إرسال ${result.sent} رسالة عبر واتساب المنصة`
          : `Sent ${result.sent} message(s) via platform WhatsApp`,
      );
    }
    return true;
  }

  async function handleSendAllDraftInvites() {
    const draftGuests = activeGuests.filter((g) => g.status === "draft");
    if (draftGuests.length === 0) return;

    const confirmText = isAr
      ? `إرسال الدعوات الآن إلى ${draftGuests.length} ضيوف عبر رقم المنصة الرسمي؟`
      : `Send invitations to ${draftGuests.length} guests via your platform's official WhatsApp number?`;

    if (!confirm(confirmText)) return;

    const ok = await dispatchPlatformWhatsApp(draftGuests, false);
    if (!ok) return;

    const draftIds = draftGuests.map((g) => g.id);
    const { error } = await supabase
      .from("guests")
      .update({ status: "pending" })
      .in("id", draftIds);

    if (!error) {
      setGuests((prev) =>
        prev.map((g) =>
          draftIds.includes(g.id) ? { ...g, status: "pending" } : g,
        ),
      );
    }
  }

  async function handleRemindAllPending() {
    const pendingGuests = guests.filter((g) => g.status === "pending");
    if (pendingGuests.length === 0) return;

    const confirmText = isAr
      ? `هل تريد إرسال تذكير واتساب إلى جميع الضيوف الذين لم يردوا (${pendingGuests.length} ضيف)؟`
      : `Send a WhatsApp reminder to all ${pendingGuests.length} guests who haven't responded yet?`;

    if (!confirm(confirmText)) return;

    const ok = await dispatchPlatformWhatsApp(pendingGuests, true);
    if (ok) {
      notify(
        isAr
          ? `تم إرسال التذكير إلى ${pendingGuests.length} ضيف`
          : `Sent reminder to ${pendingGuests.length} pending guests`,
      );
    }
  }

  async function handleEditGuest(guest: any) {
    const newName = prompt(
      isAr ? "تعديل اسم الضيف:" : "Edit guest name:",
      guest.full_name,
    );
    if (newName === null) return;
    const trimmedName = newName.trim();
    if (!trimmedName) return;

    const newPhone = prompt(
      isAr
        ? "تعديل رقم الهاتف (مع رمز الدولة مثل +965):"
        : "Edit phone number (with country code e.g. +965):",
      guest.phone_number,
    );
    if (newPhone === null) return;
    const trimmedPhone = newPhone.trim();
    if (!trimmedPhone) return;

    const { error } = await supabase
      .from("guests")
      .update({
        full_name: trimmedName,
        phone_number: trimmedPhone,
      })
      .eq("id", guest.id);

    if (error) {
      alert(
        isAr
          ? `تعذر التحديث: ${error.message}`
          : `Failed to update: ${error.message}`,
      );
      return;
    }

    setGuests((prev) =>
      prev.map((g) =>
        g.id === guest.id
          ? { ...g, full_name: trimmedName, phone_number: trimmedPhone }
          : g,
      ),
    );
    notify(isAr ? "تم تحديث بيانات الضيف بنجاح" : "Guest details updated");
  }

  async function handleSendOrRemindGuest(
    guest: any,
    mode: "invite" | "reminder" = "invite",
  ) {
    const isReminder = mode === "reminder";
    const ok = await dispatchPlatformWhatsApp([guest], isReminder);
    if (!ok) return;

    if (guest.status === "draft") {
      const { error } = await supabase
        .from("guests")
        .update({ status: "pending" })
        .eq("id", guest.id);

      if (!error) {
        setGuests((prev) =>
          prev.map((g) =>
            g.id === guest.id ? { ...g, status: "pending" } : g,
          ),
        );
      }
    }
  }

  async function handleUpdatePin(e: React.FormEvent) {
    e.preventDefault();
    const ev = Array.isArray(selectedEvent) ? selectedEvent[0] : selectedEvent;
    if (!ev?.id || !pinDraft.trim()) return;

    setBusyAction("pin");
    const { data, error } = await supabase
      .from("events")
      .update({ gatekeeper_pin: pinDraft.trim() })
      .eq("id", ev.id)
      .select()
      .single();

    setBusyAction(null);
    if (error) {
      alert(`Could not save PIN: ${error.message}`);
      return;
    }
    if (data) {
      setSelectedEvent(data);
      setEditingPin(false);
      notify(`Door PIN updated to ${data.gatekeeper_pin}`);
    }
  }

  async function handleDeleteEvent() {
    const ev = Array.isArray(selectedEvent) ? selectedEvent[0] : selectedEvent;
    if (!ev?.id) return;

    const confirmMsg = isAr
      ? `هل أنت متأكد من حذف "${ev.title}"؟ سيتم حذف جميع المجموعات والضيوف المرتبطين بها.`
      : `Delete "${ev.title}"? This will permanently remove all its groups and guest invites.`;

    if (!confirm(confirmMsg)) return;

    setBusyAction("delete-event");
    const { error } = await supabase.from("events").delete().eq("id", ev.id);
    setBusyAction(null);

    if (error) {
      alert(`Error deleting event: ${error.message}`);
      return;
    }

    const remaining = events.filter((item) => item.id !== ev.id);
    setEvents(remaining);
    notify(isAr ? "تم حذف المناسبة" : "Event deleted");

    if (remaining.length > 0) {
      selectEvent(remaining[0]);
    } else {
      setSelectedEvent(null);
      setCollections([]);
      setGuests([]);
    }
  }

  if (!user) {
    return (
      <AuthForm
        onAuthenticated={(u) => {
          setUser(u);
          loadEvents(u.id);
        }}
      />
    );
  }
  const isEventPassed = Boolean(
    selectedEvent?.event_date &&
      Date.now() >
        new Date(selectedEvent.event_date).getTime() + 6 * 60 * 60 * 1000
  );

  const activeGuests = guests.filter((g) => g.status !== "replaced");
  const acceptedHeadcount = activeGuests
    .filter((g) => g.status === "accepted")
    .reduce((sum, g) => sum + 1 + (g.extra_guests || 0), 0);
  const arrivedTotal = activeGuests.reduce(
    (sum, g) => sum + (g.arrived_count || 0),
    0,
  );
  const pendingCount = activeGuests.filter(
    (g) => g.status === "pending",
  ).length;
  const draftCount = activeGuests.filter((g) => g.status === "draft").length;

  const collectionMap = Object.fromEntries(
    collections.map((c) => [c.id, c.name]),
  );

  const filteredGuests = activeGuests.filter((g) => {
    const familyName = collectionMap[g.collection_id] || "Unassigned";
    const matchesSearch =
      g.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      familyName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "attended"
        ? g.arrived_count > 0
        : g.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const groupedSections = [
    ...collections.map((col) => ({
      id: col.id,
      name: col.name,
      items: filteredGuests.filter((g) => g.collection_id === col.id),
    })),
    {
      id: "unassigned",
      name: "General / Unassigned",
      items: filteredGuests.filter((g) => !g.collection_id),
    },
  ].filter(
    (sec) =>
      sec.items.length > 0 || (searchQuery === "" && sec.id !== "unassigned"),
  );

  const statusLabels: Record<string, string> = {
    all: isAr ? "الكل" : "All",
    draft: isAr ? "غير مرسل" : "Draft",
    accepted: isAr ? "مؤكد" : "Accepted",
    pending: isAr ? "بانتظار الرد" : "Pending",
    declined: isAr ? "معتذر" : "Declined",
    attended: isAr ? "حضر" : "Attended",
  };

  async function enforceGuestQuota(newlyAdded: any[]) {
    const guestLimit = Number(user?.user_metadata?.guest_limit || 0);
    if (!guestLimit) {
      setGuests((prev) => [...newlyAdded, ...prev]);
      return true;
    }

    const remaining = Math.max(0, guestLimit - guests.length);
    if (newlyAdded.length <= remaining) {
      setGuests((prev) => [...newlyAdded, ...prev]);
      return true;
    }

    const allowed = newlyAdded.slice(0, remaining);
    const excessIds = newlyAdded.slice(remaining).map((g) => g.id);

    if (excessIds.length > 0) {
      await supabase.from("guests").delete().in("id", excessIds);
    }

    if (allowed.length > 0) {
      setGuests((prev) => [...allowed, ...prev]);
    }

    alert(
      isAr
        ? `لقد وصلت إلى الحد الأقصى لباقتك (${guestLimit} ضيف). تم حفظ ${allowed.length} ضيف فقط.`
        : `You reached your package quota (${guestLimit} guests). Only ${allowed.length} guests were saved.`,
    );
    return false;
  }

  const existingPhoneSet = new Set(
    activeGuests.map((g) => String(g.phone_number || "").replace(/\D/g, "")),
  );
 
 
  const isAdminUser =
    user?.email?.toLowerCase() ===
    process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase();

  const effectiveGuestLimit = isAdminUser
    ? 999999
    : Number(selectedEvent?.guest_limit || 0);
 
  const approvedMaxEvents = Number(user?.user_metadata?.max_events || 0);
  const isAccountApproved = isAdminUser || approvedMaxEvents > 0;
  const canCreateNewEvent =
    isAdminUser || (isAccountApproved && events.length < approvedMaxEvents);

  function handleRequestNewEvent() {
    if (!isAccountApproved) {
      alert(
        isAr
          ? 'حسابك بانتظار التفعيل. يرجى التواصل مع الإدارة لاختيار الباقة وتفعيل حسابك.'
          : 'Your account is pending activation. Please contact us to activate a package.'
      );
      return;
    }
    if (!canCreateNewEvent) {
      alert(
        isAr
          ? `لقد وصلت للحد الأقصى للمناسبات المسموح بها في باقتك (${approvedMaxEvents}). تواصل معنا لإضافة مناسبة جديدة.`
          : `You reached your package event limit (${approvedMaxEvents}). Contact us to add another event.`
      );
      return;
    }
    setShowNewEventModal(true);
  }

  return (
    <main
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-[#FAF8F5] text-[#1C1917] pb-20"
    >
      {toastMsg && (
        <div className="fixed bottom-5 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="bg-[#1C1917] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">
            {toastMsg}
          </div>
        </div>
      )}

      <header className="bg-white border-b border-stone-200 px-5 py-4 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-[#B48A5A] font-semibold">
              {isAr ? "لوحة المضيف" : "Host Dashboard"}
            </p>
            {events.length > 0 && selectedEvent ? (
              <div className="flex items-center gap-2 mt-0.5">
                <select
                  value={selectedEvent.id}
                  onChange={(e) => {
                    const found = events.find((ev) => ev.id === e.target.value);
                    if (found) selectEvent(found);
                  }}
                  className="text-base font-bold bg-[#FAF8F5] border border-stone-200 rounded-xl px-2.5 py-1 text-[#1C1917] max-w-[200px] sm:max-w-xs truncate focus:outline-none focus:border-[#2E5A44]"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>

                {!isEventPassed && (
                  <button
                    type="button"
                    onClick={() => setShowEditEventModal(true)}
                    className="text-[11px] font-semibold text-[#2E5A44] hover:bg-[#2E5A44]/10 border border-[#2E5A44]/30 px-2.5 py-1 rounded-lg shrink-0"
                  >
                    {isAr ? "تعديل" : "Edit"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyAction === "delete-event"}
                  onClick={handleDeleteEvent}
                  className="text-[11px] font-semibold text-red-600 hover:bg-red-50 border border-red-200/80 px-2.5 py-1 rounded-lg shrink-0"
                  title={isAr ? "حذف هذه المناسبة" : "Delete this event"}
                >
                  {busyAction === "delete-event"
                    ? isAr
                      ? "جاري الحذف..."
                      : "Deleting..."
                    : isAr
                      ? "حذف"
                      : "Delete"}
                </button>
              </div>
            ) : (
              <h1 className="text-lg font-bold truncate">
                {isAr ? "مناسباتي" : "My Gatherings"}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(isAr ? "en" : "ar")}
              className="inline-flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-200 text-stone-700 text-xs font-semibold px-3 py-2 rounded-xl hover:border-[#B48A5A]"
            >
              <Globe className="w-3.5 h-3.5 text-[#B48A5A]" />
              <span>{isAr ? "EN" : "عربي"}</span>
            </button>
                      <button
              onClick={handleRequestNewEvent}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl ${
                canCreateNewEvent
                  ? 'bg-[#2E5A44] text-white'
                  : 'bg-stone-200 text-stone-500 cursor-not-allowed'
              }`}
            >
              <Plus className="w-4 h-4" /> {isAr ? 'مناسبة جديدة' : 'New Event'}
            </button>

            <button
              onClick={() => {
                supabase.auth.signOut();
                setUser(null);
              }}
              className="p-2 text-stone-400 hover:text-stone-700"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
            {user?.email?.toLowerCase() ===
              process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim().toLowerCase() && (
              <a
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-[#2E5A44] text-white px-3 py-1.5 rounded-xl hover:bg-[#244736]"
              >
                {isAr ? "لوحة الإدارة" : "Admin"}
              </a>
            )}
          </div>
        </div>
      </header>

            {!isAccountApproved && (
        <div className="bg-amber-50 border-b border-amber-200 px-5 py-3">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="font-semibold">
              {isAr
                ? 'حسابك غير مفعّل حالياً — تواصل معنا لتفعيل باقة الدعوات والبدء بإنشاء مناسبتك.'
                : 'Account pending activation — contact us to activate your invite package.'}
            </span>
            <a
              href="https://wa.me"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#2E5A44] text-white font-bold px-3 py-1.5 rounded-lg"
            >
              {isAr ? 'تواصل للتفعيل عبر واتساب' : 'Activate via WhatsApp'}
            </a>
          </div>
        </div>
      )}

      {/* Per-Event Paid Package Quota Counter */}
      {(() => {
      if (!selectedEvent) return null;
const eventGuestLimit = Number(selectedEvent.guest_limit || 0);

        const usedCount = guests
          .filter((g) => g.status !== 'replaced')
          .reduce(
            (sum, g) => sum + 1 + Number(g.max_companions || g.extra_guests || 0),
            0
          );
        const remainingCount = Math.max(0, eventGuestLimit - usedCount);
        const pct =
          eventGuestLimit > 0
            ? Math.min(100, Math.round((usedCount / eventGuestLimit) * 100))
            : 0;

        return (
          <div className="bg-white border-b border-stone-200/80 px-5 py-2.5">
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-stone-600">
                  {isAr ? 'رصيد دعوات هذه المناسبة:' : 'Event Invite Quota:'}
                </span>
                {eventGuestLimit <= 0 ? (
                  <span className="font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                    {isAr
                      ? 'بانتظار تحديد عدد الضيوف من الإدارة'
                      : 'Pending admin guest quota'}
                  </span>
                ) : (
                  <span
                    className={`font-bold px-2.5 py-0.5 rounded-full ${
                      remainingCount === 0
                        ? 'bg-red-50 text-red-700'
                        : remainingCount <= 10
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-[#2E5A44]/10 text-[#2E5A44]'
                    }`}
                  >
                    {isAr
                      ? `${remainingCount} من ${eventGuestLimit} دعوة`
                      : `${remainingCount} / ${eventGuestLimit} left`}
                  </span>
                )}
              </div>

              {eventGuestLimit > 0 && (
                <div className="flex items-center gap-3 flex-1 max-w-xs">
                  <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        remainingCount === 0 ? 'bg-red-500' : 'bg-[#2E5A44]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-stone-400 shrink-0">{pct}%</span>
                </div>
              )}
            </div>
          </div>
        );
      })()}


      <div className="max-w-3xl mx-auto px-5 pt-6 space-y-6">
        {!selectedEvent ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-stone-200 space-y-3">
            <p className="font-semibold">
              {isAr ? "لا توجد مناسبات بعد" : "No events created yet"}
            </p>
            <button
              onClick={() => setShowNewEventModal(true)}
              className="bg-[#2E5A44] text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
            >
              {isAr ? "أنشئ مناسبتك الأولى" : "Create Your First Gathering"}
            </button>
          </div>
        ) : (
          <>
            {/* PDF Analytics Report & Past-Event Lock Banner */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
              {isEventPassed ? (
                <div className="flex items-center gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="font-semibold">
                    {isAr
                      ? "انتهت هذه المناسبة — القائمة للقراءة فقط ولا يمكن التعديل أو الإضافة."
                      : "This event has passed — locked in read-only mode."}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-stone-500">
                  {isAr
                    ? "صدّر تقرير PDF مفصّل بالحضور وأوقات الدخول والمعتذرين والملاحظات."
                    : "Export a clean PDF report of attendance, check-in times, declines & guest notes."}
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  openEventAnalyticsReport({
                    event: selectedEvent,
                    guests,
                    collections,
                    isAr,
                  })
                }
                className="inline-flex items-center gap-1.5 bg-[#1C1917] text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:bg-stone-800 shrink-0"
              >
                <FileText className="w-4 h-4 text-[#B48A5A]" />
                <span>
                  {isAr ? "تقرير تحليل الحضور (PDF)" : "Download PDF Report"}
                </span>
              </button>
            </div>

            {/* 3 Live Stats Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
                <p className="text-xs text-stone-500">
                  {isAr ? "الضيوف المؤكدون" : "Confirmed Guests"}
                </p>
                <p className="text-2xl font-bold text-[#2E5A44] mt-1">
                  {acceptedHeadcount}
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
                <p className="text-xs text-stone-500">
                  {isAr ? "الحضور عند البوابة" : "Arrived at Door"}
                </p>
                <p className="text-2xl font-bold text-[#1C1917] mt-1">
                  {arrivedTotal}
                </p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-stone-200/80">
                <p className="text-xs text-stone-500">
                  {isAr ? "بانتظار الرد" : "Pending RSVP"}
                </p>
                <p className="text-2xl font-bold text-[#B48A5A] mt-1">
                  {pendingCount}
                </p>
              </div>
            </div>

            {/* Door Scanner PIN Bar (Hidden after event passes) */}
            {!isEventPassed && (
              <div className="bg-white px-4 py-3 rounded-2xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <KeyRound className="w-4 h-4 text-[#B48A5A]" />
                  <span className="text-stone-500">
                    {isAr ? "رمز البوابة:" : "Door Scanner PIN:"}
                  </span>
                  {editingPin ? (
                    <form
                      onSubmit={handleUpdatePin}
                      className="inline-flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        maxLength={6}
                        value={pinDraft}
                        onChange={(e) => setPinDraft(e.target.value)}
                        className="w-20 border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold"
                      />
                      <button
                        type="submit"
                        disabled={busyAction === "pin"}
                        className="bg-[#2E5A44] text-white px-2.5 py-1 rounded-lg text-xs font-semibold"
                      >
                        {busyAction === "pin"
                          ? isAr
                            ? "حفظ..."
                            : "Saving..."
                          : isAr
                            ? "حفظ"
                            : "Save"}
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="font-mono font-bold text-sm text-[#1C1917] bg-[#FAF8F5] px-2.5 py-0.5 rounded-md border border-stone-200">
                        {selectedEvent.gatekeeper_pin || "1234"}
                      </span>
                      <button
                        onClick={() => {
                          setPinDraft(selectedEvent.gatekeeper_pin || "1234");
                          setEditingPin(true);
                        }}
                        className="text-[#2E5A44] font-semibold underline ms-1"
                      >
                        {isAr ? "تغيير" : "Change"}
                      </button>
                    </>
                  )}
                </div>
                <a
                  href={`/door/${selectedEvent.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-300 text-xs font-semibold px-3 py-1.5 rounded-xl"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#B48A5A]" />{" "}
                  {isAr ? "ماسح البوابة" : "Open Door Scanner"}
                </a>
              </div>
            )}
            {/* Action Bar (Hidden after event passes) */}

            {!isEventPassed && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80">
                <form
                  onSubmit={handleAddCollection}
                  className="flex items-center gap-2 w-full sm:flex-1 min-w-0"
                >
                  <input
                    type="text"
                    placeholder={
                      isAr
                        ? "مجموعة جديدة (مثال: عائلة الفلان)"
                        : "New family group (e.g. A Family)"
                    }
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    className="flex-1 min-w-0 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="shrink-0 whitespace-nowrap bg-stone-800 text-white text-xs font-semibold px-3 py-2 rounded-xl"
                  >
                    {isAr ? "إضافة مجموعة" : "Add Group"}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    className="flex-1 sm:flex-initial justify-center shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 bg-[#2E5A44] text-white text-xs font-semibold px-3.5 py-2.5 sm:py-2 rounded-xl"
                  >
                    <UserPlus className="w-4 h-4" />{" "}
                    {isAr ? "إضافة ضيوف" : "Import / Add Guests"}
                  </button>
                  {events.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setShowCopyModal(true)}
                      className="flex-1 sm:flex-initial justify-center shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 bg-[#FAF8F5] border border-stone-300 text-stone-800 text-xs font-semibold px-3.5 py-2.5 sm:py-2 rounded-xl hover:border-[#2E5A44]"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#2E5A44]" />
                      {isAr ? "نسخ من مناسبة" : "Copy from Event"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Send Invitations Banner */}
            {!isEventPassed && draftCount > 0 && (
              <div className="bg-[#2E5A44] text-white p-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm">
                <div>
                  <p className="font-bold text-sm">
                    {isAr
                      ? `${draftCount} ضيوف جاهزون لإرسال الدعوة`
                      : `${draftCount} ${draftCount === 1 ? "guest is" : "guests are"} ready to invite`}
                  </p>
                  <p className="text-xs opacity-85">
                    {isAr
                      ? "راجع الأسماء والمجموعات ثم أرسل الدعوات."
                      : "Review names & family groups, then send when ready."}
                  </p>
                </div>
                <button
                  onClick={handleSendAllDraftInvites}
                  className="bg-white text-[#2E5A44] font-bold text-xs px-4 py-2.5 rounded-xl shrink-0 hover:bg-stone-100"
                >
                  {isAr
                    ? `إرسال ${draftCount} دعوة`
                    : `Send ${draftCount} Invitations`}
                </button>
              </div>
            )}

            {/* Remind All Pending Guests Banner */}
            {!isEventPassed && pendingCount > 0 && (
              <div className="bg-amber-50 border border-amber-200/80 text-amber-950 p-4 rounded-2xl flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm">
                    {isAr
                      ? `${pendingCount} ضيوف بانتظار الرد`
                      : `${pendingCount} guests haven't responded yet`}
                  </p>
                  <p className="text-xs text-amber-800">
                    {isAr
                      ? "أرسل تذكيراً لطيفاً عبر واتساب لجميع غير المؤكدين دفعة واحدة."
                      : "Send a gentle WhatsApp reminder to all pending guests at once."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRemindAllPending}
                  className="bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shrink-0 hover:bg-amber-700"
                >
                  {isAr
                    ? `تذكير الجميع (${pendingCount})`
                    : `Remind All (${pendingCount})`}
                </button>
              </div>
            )}

            {/* Search & Filter Pills */}
            <div className="space-y-3">
              <div className="relative">
                <Search
                  className={`w-4 h-4 text-stone-400 absolute ${isAr ? "right-3.5" : "left-3.5"} top-3`}
                />
                <input
                  type="text"
                  placeholder={
                    isAr
                      ? "ابحث باسم الضيف أو المجموعة..."
                      : "Search by guest name or family group (e.g. A Family)..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full rounded-xl border border-stone-200 bg-white ${isAr ? "pr-10 pl-4" : "pl-10 pr-4"} py-2.5 text-sm`}
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {[
                  "all",
                  "draft",
                  "accepted",
                  "pending",
                  "declined",
                  "attended",
                ].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      statusFilter === st
                        ? "bg-[#1C1917] text-white"
                        : "bg-white text-stone-600 border border-stone-200"
                    }`}
                  >
                    {statusLabels[st]}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {groupedSections.map((group) => {
                const colIndex = collections.findIndex(
                  (c) => c.id === group.id,
                );
                return (
                  <div
                    key={group.id}
                    draggable={!isEventPassed && group.id !== "unassigned"}
                    onDragStart={() =>
                      !isEventPassed && setDraggedColIndex(colIndex)
                    }
                    onDragOver={(e) => {
                      if (!isEventPassed && group.id !== "unassigned")
                        e.preventDefault();
                    }}
                    onDrop={() => {
                      if (!isEventPassed && group.id !== "unassigned")
                        handleDropCollection(colIndex);
                    }}
                    onDragEnd={() => setDraggedColIndex(null)}
                    className={`bg-white rounded-2xl border overflow-hidden transition ${
                      draggedColIndex === colIndex
                        ? "opacity-50 border-[#2E5A44] scale-[0.99]"
                        : "border-stone-200/80"
                    }`}
                  >
                    <div
                      className={`bg-[#FAF8F5] px-4 py-3 border-b border-stone-200/70 flex items-center justify-between ${
                        !isEventPassed && group.id !== "unassigned"
                          ? "cursor-grab active:cursor-grabbing"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {!isEventPassed && group.id !== "unassigned" && (
                          <GripVertical className="w-4 h-4 text-stone-400 shrink-0" />
                        )}
                        <Users className="w-4 h-4 text-[#B48A5A]" />
                        <h2 className="font-bold text-sm">
                          {group.id === "unassigned"
                            ? isAr
                              ? "عام / غير مصنف"
                              : "General / Unassigned"
                            : group.name}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-stone-500 font-medium">
                          {group.items.length} {isAr ? "دعوات" : "invites"}
                        </span>
                        {!isEventPassed && group.id !== "unassigned" && (
                          <div className="flex items-center gap-1">
                            <button
                              disabled={colIndex <= 0}
                              onClick={() =>
                                handleMoveCollection(colIndex, "up")
                              }
                              className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                              title={isAr ? "تحريك للأعلى" : "Move group up"}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={colIndex === collections.length - 1}
                              onClick={() =>
                                handleMoveCollection(colIndex, "down")
                              }
                              className="p-1 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                              title={isAr ? "تحريك للأسفل" : "Move group down"}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                handleDeleteCollection(group.id, group.name)
                              }
                              className="text-[11px] font-semibold text-red-600 hover:text-red-800 px-2 py-0.5 rounded-md hover:bg-red-50"
                            >
                              {isAr ? "حذف المجموعة" : "Delete Group"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-stone-100">
                      {group.items.length === 0 ? (
                        <p className="p-4 text-xs text-stone-400">
                          {isAr
                            ? "لا يوجد ضيوف في هذه المجموعة بعد."
                            : "No guests in this group yet."}
                        </p>
                      ) : (
                        group.items.map((g) => (
                          <div
                            key={g.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm">
                                  {g.full_name}
                                </span>
                                {g.extra_guests > 0 && (
                                  <span className="text-[11px] font-bold bg-[#FAF8F5] text-[#2E5A44] border border-[#2E5A44]/20 px-2 py-0.5 rounded-full">
                                    +{g.extra_guests}
                                  </span>
                                )}
                                {g.arrived_count > 0 && (
                                  <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                    {isAr ? "حضر" : "Attended"} (
                                    {g.arrived_count}/{1 + g.extra_guests})
                                  </span>
                                )}
                                {g.status === "declined" && (
                                  <span className="text-[11px] font-bold bg-red-50 text-red-700 px-2 py-0.5 rounded-full">
                                    {isAr ? "معتذر" : "Declined"}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-stone-500" dir="ltr">
                                {g.phone_number}
                              </p>

                              {!isEventPassed && (
                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  <span className="text-[11px] text-stone-400">
                                    {isAr ? "المجموعة:" : "Group:"}
                                  </span>
                                  <select
                                    value={g.collection_id || ""}
                                    onChange={(e) =>
                                      handleMoveGuestGroup(g.id, e.target.value)
                                    }
                                    className="text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-lg px-2 py-0.5 text-stone-700 font-medium"
                                  >
                                    <option value="">
                                      {isAr
                                        ? "عام / غير مصنف"
                                        : "General / Unassigned"}
                                    </option>
                                    {collections.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.name}
                                      </option>
                                    ))}
                                  </select>

                                  <label className="inline-flex items-center gap-1 text-[11px] bg-[#FAF8F5] border border-stone-200 rounded-lg px-2 py-0.5 text-stone-600">
                                    <span>{isAr ? "مرافقين:" : "Max +:"}</span>
                                    <input
                                      type="number"
                                      min={0}
                                      max={20}
                                      value={g.max_companions ?? 0}
                                      onChange={(e) =>
                                        handleUpdateMaxCompanions(
                                          g.id,
                                          Number(e.target.value || 0),
                                        )
                                      }
                                      className="w-9 bg-white border border-stone-200 rounded text-center font-bold text-stone-800"
                                    />
                                  </label>
                                </div>
                              )}

                              {g.guest_note && (
                                <p className="text-xs italic text-stone-600 bg-[#FAF8F5] px-2.5 py-1 rounded-lg">
                                  &ldquo;{g.guest_note}&rdquo;
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isEventPassed && (
                                <>
                                  {g.status === "draft" ? (
                                    <button
                                      disabled={busyAction === "sending"}
                                      onClick={() =>
                                        handleSendOrRemindGuest(g, "invite")
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-semibold bg-[#2E5A44] text-white px-2.5 py-1.5 rounded-lg hover:bg-[#244736] disabled:opacity-50"
                                      title={
                                        isAr ? "إرسال الدعوة" : "Send Invitation"
                                      }
                                    >
                                      <Send className="w-3 h-3" />
                                      {isAr ? "إرسال" : "Send"}
                                    </button>
                                  ) : (
                                    <button
                                      disabled={busyAction === "sending"}
                                      onClick={() =>
                                        handleSendOrRemindGuest(g, "invite")
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200 px-2.5 py-1.5 rounded-lg hover:bg-stone-200/70 disabled:opacity-50"
                                      title={
                                        isAr
                                          ? "إعادة إرسال الدعوة"
                                          : "Resend Invitation"
                                      }
                                    >
                                      <Send className="w-3 h-3" />
                                      {isAr ? "إعادة إرسال" : "Resend"}
                                    </button>
                                  )}

                                  {g.status === "pending" && (
                                    <button
                                      disabled={busyAction === "sending"}
                                      onClick={() =>
                                        handleSendOrRemindGuest(g, "reminder")
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1.5 rounded-lg hover:bg-amber-100 disabled:opacity-50"
                                      title={
                                        isAr ? "إرسال تذكير" : "Send Reminder"
                                      }
                                    >
                                      <Bell className="w-3 h-3" />
                                      {isAr ? "تذكير" : "Remind"}
                                    </button>
                                  )}

                                  {g.status === "declined" && (
                                    <button
                                      onClick={() => setReplacingGuest(g)}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-lg"
                                    >
                                      <RefreshCw className="w-3 h-3" />{" "}
                                      {isAr ? "استبدال" : "Replace"}
                                    </button>
                                  )}
                                </>
                              )}

                              {g.status === "accepted" && (
                                <CheckCircle2 className="w-4 h-4 text-[#2E5A44]" />
                              )}

                              <a
                                href={`/i/${g.invite_token}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E5A44] bg-[#2E5A44]/10 px-2.5 py-1.5 rounded-lg"
                              >
                                {isAr ? "الدعوة" : "Invite"}{" "}
                                <ExternalLink className="w-3 h-3" />
                              </a>

                              {!isEventPassed && (
                                <>
                                  <button
                                    onClick={() =>
                                      handleDeleteGuest(g.id, g.full_name)
                                    }
                                    className="text-xs font-semibold text-red-600 hover:bg-red-50 px-2 py-1.5 rounded-lg"
                                    title={isAr ? "حذف الضيف" : "Remove guest"}
                                  >
                                    {isAr ? "حذف" : "Delete"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEditGuest(g)}
                                    className="text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 px-2.5 py-1.5 rounded-lg"
                                  >
                                    {isAr ? "تعديل" : "Edit"}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Create Event Modal */}
      <EventFormModal
        open={showNewEventModal}
        mode="create"
        userId={user.id}
        isAr={isAr}
        onClose={() => setShowNewEventModal(false)}
        onSaved={(created) => {
          setEvents((prev) => [created, ...prev]);
          selectEvent(created);
        }}
        notify={notify}
      />

      {/* Edit Event Modal */}
      <EventFormModal
        open={!isEventPassed && showEditEventModal && Boolean(selectedEvent)}
        mode="edit"
        userId={user.id}
        initialEvent={selectedEvent}
        isAr={isAr}
        onClose={() => setShowEditEventModal(false)}
        onSaved={(updated) => {
          setSelectedEvent(updated);
          setEvents((prev) =>
            prev.map((ev) => (ev.id === updated.id ? updated : ev)),
          );
        }}
        notify={notify}
      />

      {/* Fast Guest Entry Modal */}
      {!isEventPassed && selectedEvent && (
          <FastGuestModal
          open={showImportModal}
          onClose={() => setShowImportModal(false)}
          eventId={selectedEvent.id}
          collections={collections}
          existingPhones={existingPhoneSet}
          guestLimit={isAdminUser ? 999999 : Number(selectedEvent?.guest_limit || 0)}
          currentGuestCount={activeGuests.length}
          isAr={isAr}
          onGuestsAdded={() => selectEvent(selectedEvent)}
          notify={notify}
        />

      )}

      {!isEventPassed && showCopyModal && selectedEvent && (
        <CopyFromEventModal
          currentEventId={selectedEvent.id}
          events={events}
          targetCollections={collections}
          isAr={isAr}
          onClose={() => setShowCopyModal(false)}
          onCopied={async (copied) => {
            const allFit = await enforceGuestQuota(copied);
            if (allFit) {
              notify(
                isAr
                  ? `تم نسخ ${copied.length} ضيوف`
                  : `Copied ${copied.length} guests`,
              );
            }
          }}
        />
      )}

      {!isEventPassed && replacingGuest && selectedEvent && (
        <ReplaceGuestModal
          guest={replacingGuest}
          eventId={selectedEvent.id}
          onClose={() => setReplacingGuest(null)}
          onReplaced={() => selectEvent(selectedEvent)}
        />
      )}
    </main>
  );
}
