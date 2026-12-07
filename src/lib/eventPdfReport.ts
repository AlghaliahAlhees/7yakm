export function openEventAnalyticsReport({
  event,
  guests,
  collections,
  isAr,
}: {
  event: any;
  guests: any[];
  collections: any[];
  isAr: boolean;
}) {
  const activeGuests = guests.filter((g) => g.status !== "replaced");
  const collectionMap = Object.fromEntries(
    collections.map((c) => [c.id, c.name])
  );

  const attendedGuests = activeGuests.filter((g) => (g.arrived_count || 0) > 0);
  const declinedGuests = activeGuests.filter((g) => g.status === "declined");
  const acceptedGuests = activeGuests.filter((g) => g.status === "accepted");
  const pendingGuests = activeGuests.filter(
    (g) => g.status === "pending" || g.status === "draft"
  );

  const confirmedHeadcount = acceptedGuests.reduce(
    (sum, g) => sum + 1 + Number(g.extra_guests || 0),
    0
  );
  const arrivedHeadcount = attendedGuests.reduce(
    (sum, g) => sum + Number(g.arrived_count || 0),
    0
  );
  const attendancePct =
    confirmedHeadcount > 0
      ? Math.round((arrivedHeadcount / confirmedHeadcount) * 100)
      : 0;

  // Sort: Attended -> Accepted -> Pending -> Declined
  const sortedGuests = [...activeGuests].sort((a, b) => {
    const rank = (g: any) => {
      if ((g.arrived_count || 0) > 0) return 1;
      if (g.status === "accepted") return 2;
      if (g.status === "pending" || g.status === "draft") return 3;
      return 4;
    };
    return rank(a) - rank(b);
  });

  const formatTime = (g: any) => {
    const raw =
      g.last_checked_in_at || g.checked_in_at || g.arrived_at || g.updated_at;
    if (!raw) return "";
    try {
      return new Date(raw).toLocaleTimeString(isAr ? "ar-KW" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const formatEventDate = (raw: string) => {
    if (!raw) return "";
    return new Date(raw).toLocaleDateString(isAr ? "ar-KW" : "en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const escapeHtml = (str: any) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const getStatusBadge = (status: string) => {
    if (status === "accepted") {
      return `<span class="status-pill status-green">${isAr ? "مؤكد" : "Accepted"}</span>`;
    }
    if (status === "declined") {
      return `<span class="status-pill status-red">${isAr ? "معتذر" : "Declined"}</span>`;
    }
    if (status === "draft") {
      return `<span class="status-pill status-gray">${isAr ? "غير مرسل" : "Draft"}</span>`;
    }
    return `<span class="status-pill status-amber">${isAr ? "بانتظار الرد" : "Pending"}</span>`;
  };

  const dir = isAr ? "rtl" : "ltr";

  const html = `<!DOCTYPE html>
<html lang="${isAr ? "ar" : "en"}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(event?.title || "Event Report")} — Analytics</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, Arial, sans-serif;
      color: #1C1917;
      background: #F5F5F4;
      margin: 0;
      padding: 16px;
      line-height: 1.4;
      font-size: 11.5px;
    }
    .page-wrap {
      max-width: 780px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #E7E5E4;
      border-radius: 16px;
      padding: 20px 22px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .page-wrap { max-width: 100%; border: none; border-radius: 0; padding: 0; box-shadow: none; }
      .print-btn { display: none; }
      tr { page-break-inside: avoid; }
    }
    .header {
      background: #FAF8F5;
      border: 1px solid #E7E5E4;
      border-top: 4px solid #2E5A44;
      border-radius: 12px;
      padding: 12px 16px;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      color: #B48A5A;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }
    h1 { margin: 0 0 3px 0; font-size: 17px; color: #1C1917; }
    .meta { font-size: 11px; color: #57534E; }
    .print-btn {
      background: #2E5A44;
      color: #FFFFFF;
      border: none;
      border-radius: 9px;
      padding: 8px 14px;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 9px;
      margin-bottom: 16px;
    }
    .kpi {
      border: 1px solid #E7E5E4;
      border-radius: 10px;
      padding: 9px 11px;
      background: #FFFFFF;
    }
    .kpi-label { font-size: 10px; color: #78716C; font-weight: 600; }
    .kpi-val { font-size: 19px; font-weight: 800; margin-top: 1px; color: #1C1917; }
    .kpi-val.green { color: #2E5A44; }
    .kpi-val.gold { color: #B48A5A; }
    .kpi-val.red { color: #B91C1C; }
    .kpi-sub { font-size: 10px; color: #78716C; }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      color: #1C1917;
      margin: 0 0 8px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .count-pill {
      background: #FAF8F5;
      border: 1px solid #E7E5E4;
      color: #44403C;
      font-size: 10.5px;
      padding: 2px 9px;
      border-radius: 999px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #E7E5E4;
      border-radius: 9px;
      overflow: hidden;
    }
    th {
      background: #FAF8F5;
      text-align: ${isAr ? "right" : "left"};
      font-size: 10.5px;
      font-weight: 700;
      color: #57534E;
      padding: 7px 9px;
      border-bottom: 1px solid #E7E5E4;
    }
    td {
      padding: 6px 9px;
      border-bottom: 1px solid #F5F5F4;
      font-size: 11px;
      vertical-align: middle;
    }
    tr:last-child td { border-bottom: none; }
    .status-pill {
      display: inline-block;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }
    .status-green { background: #ECFDF5; color: #15803D; border: 1px solid #BBF7D0; }
    .status-red { background: #FEF2F2; color: #B91C1C; border: 1px solid #FECACA; }
    .status-amber { background: #FFFBEB; color: #B45309; border: 1px solid #FDE68A; }
    .status-gray { background: #F5F5F4; color: #57534E; border: 1px solid #E7E5E4; }
    .door-attended { color: #15803D; font-weight: 700; }
    .note-text { color: #44403C; font-style: italic; max-width: 200px; }
    .footer {
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #E7E5E4;
      font-size: 10px;
      color: #A8A29E;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="page-wrap">
    <div class="header">
      <div>
        <div class="badge">${isAr ? "تقرير تحليل الحضور والضيوف" : "Event Attendance & Guest Analytics"}</div>
        <h1>${escapeHtml(event?.title || "")}</h1>
        <div class="meta">
          ${event?.host_name ? `<strong>${isAr ? "المضيف:" : "Host:"}</strong> ${escapeHtml(event.host_name)} &nbsp;•&nbsp; ` : ""}
          <strong>${isAr ? "التاريخ:" : "Date:"}</strong> ${escapeHtml(formatEventDate(event?.event_date))}
          ${event?.location_name ? ` &nbsp;•&nbsp; <strong>${isAr ? "الموقع:" : "Location:"}</strong> ${escapeHtml(event.location_name)}` : ""}
        </div>
      </div>
      <button class="print-btn" onclick="window.print()">
        ${isAr ? "حفظ كـ PDF / طباعة" : "Save as PDF / Print"}
      </button>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="kpi-label">${isAr ? "إجمالي المدعوين" : "Total Invited"}</div>
        <div class="kpi-val">${activeGuests.length}</div>
        <div class="kpi-sub">${isAr ? "دعوة" : "invites"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${isAr ? "المؤكدون للحضور" : "Confirmed"}</div>
        <div class="kpi-val green">${confirmedHeadcount}</div>
        <div class="kpi-sub">${acceptedGuests.length} ${isAr ? "مؤكد" : "accepted"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${isAr ? "الحضور الفعلي" : "Attended"}</div>
        <div class="kpi-val gold">${arrivedHeadcount}</div>
        <div class="kpi-sub">${attendancePct}% ${isAr ? "نسبة الحضور" : "rate"}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">${isAr ? "المعتذرون" : "Declined"}</div>
        <div class="kpi-val red">${declinedGuests.length}</div>
        <div class="kpi-sub">${pendingGuests.length} ${isAr ? "بانتظار الرد" : "pending"}</div>
      </div>
    </div>

    <h2 class="section-title">
      <span>${isAr ? "سجل المدعوين والحضور" : "Guest & Attendance Log"}</span>
      <span class="count-pill">${sortedGuests.length} ${isAr ? "مدعو" : "guests"}</span>
    </h2>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>${isAr ? "اسم الضيف" : "Guest Name"}</th>
          <th>${isAr ? "المجموعة" : "Group"}</th>
          <th>${isAr ? "الحالة" : "Status"}</th>
          <th>${isAr ? "الدخول / الوقت" : "Door Check-In"}</th>
          <th>${isAr ? "ملاحظة الضيف" : "Guest Note"}</th>
        </tr>
      </thead>
      <tbody>
        ${sortedGuests
          .map((g, i) => {
            const totalParty = 1 + Number(g.extra_guests || 0);
            const arrived = Number(g.arrived_count || 0);
            const timeStr = formatTime(g);
            const doorCell =
              arrived > 0
                ? `<span class="door-attended">${isAr ? "حضر" : "Arrived"} (${arrived}/${totalParty})</span>${timeStr ? ` • ${escapeHtml(timeStr)}` : ""}`
                : totalParty > 1
                ? `<span style="color:#78716C">${totalParty} ${isAr ? "أشخاص" : "guests"}</span>`
                : "—";

            return `<tr>
              <td>${i + 1}</td>
              <td><strong>${escapeHtml(g.full_name)}</strong></td>
              <td>${escapeHtml(collectionMap[g.collection_id] || (isAr ? "عام" : "General"))}</td>
              <td>${getStatusBadge(g.status)}</td>
              <td>${doorCell}</td>
              <td class="note-text">${g.guest_note ? escapeHtml(g.guest_note) : "—"}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="footer">
      <span>${isAr ? "تم إنشاء التقرير تلقائياً" : "Generated automatically"}</span>
      <span>${new Date().toLocaleString(isAr ? "ar-KW" : "en-US")}</span>
    </div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 350);
    };
  </script>
</body>
</html>`;

  const reportWin = window.open("", "_blank");
  if (!reportWin) {
    alert(
      isAr
        ? "يرجى السماح بالنوافذ المنبثقة (Pop-ups) لفتح تقرير الـ PDF."
        : "Please allow pop-ups in your browser to open the PDF report."
    );
    return;
  }
  reportWin.document.open();
  reportWin.document.write(html);
  reportWin.document.close();
}
