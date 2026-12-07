'use client';

export default function PrintReportButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden bg-[#2E5A44] text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-[#244736]"
    >
      {label}
    </button>
  );
}
