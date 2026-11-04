// Opens a clean, print-optimised window (statements, prescription slips) and triggers printing.

export const escapeHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export interface ClinicHeader {
  clinic_name?: string | null;
  address?: string | null;
  phone?: string | null;
}

export function clinicHeaderHtml(c?: ClinicHeader | null) {
  return `<header><h1>${escapeHtml(c?.clinic_name || "Dental Clinic")}</h1>
    <p>${escapeHtml(c?.address || "")}${c?.phone ? ` · ${escapeHtml(c.phone)}` : ""}</p></header>`;
}

/** Returns false if the browser blocked the popup. */
export function openPrintWindow(title: string, bodyHtml: string): boolean {
  const w = window.open("", "_blank", "width=820,height=960");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><title>${escapeHtml(title)}</title><style>
    *{box-sizing:border-box} body{font-family:Georgia,'Times New Roman',serif;color:#111;margin:32px;font-size:13px}
    header{border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:16px} header h1{margin:0;font-size:20px} header p{margin:4px 0 0;color:#444}
    h2{font-size:15px;margin:16px 0 8px} table{width:100%;border-collapse:collapse;margin-top:8px}
    th,td{border-bottom:1px solid #ccc;padding:6px 4px;text-align:left} th{font-size:11px;text-transform:uppercase;color:#555}
    td.num,th.num{text-align:right} .meta{display:flex;justify-content:space-between;gap:16px;margin-bottom:8px}
    .total{font-size:15px;font-weight:bold;text-align:right;margin-top:12px} .sign{margin-top:48px;border-top:1px solid #111;width:220px;padding-top:4px}
    footer{margin-top:32px;font-size:11px;color:#666}
    @media print{body{margin:12mm} @page{size:A4;margin:10mm}}
  </style></head><body>${bodyHtml}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
  return true;
}
