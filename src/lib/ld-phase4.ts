import { addMonths, addWeeks, differenceInCalendarDays, parseISO } from "date-fns";

export type AgingBucket = "not_due" | "1_30" | "31_60" | "61_90" | "90_plus";
export const AGING_BUCKETS: { key: AgingBucket; label: string }[] = [
  { key: "not_due", label: "Not yet due (<30d)" },
  { key: "1_30", label: "1–30 days late" },
  { key: "31_60", label: "31–60 days late" },
  { key: "61_90", label: "61–90 days late" },
  { key: "90_plus", label: "90+ days late" },
];

const d = (v: string | Date) => (typeof v === "string" ? parseISO(v) : v);

/** Bucket by days past due; falls back to invoice date + terms when no due date. */
export function agingBucket(dueDate: string | null | undefined, invoiceDate: string, today: Date, termsDays = 30): AgingBucket {
  const due = dueDate ? d(dueDate) : new Date(d(invoiceDate).getTime() + termsDays * 86400000);
  const late = differenceInCalendarDays(today, due);
  if (late <= 0) return "not_due";
  if (late <= 30) return "1_30";
  if (late <= 60) return "31_60";
  if (late <= 90) return "61_90";
  return "90_plus";
}

export const balanceDue = (inv: { total_amount: number; amount_paid: number }) =>
  Math.max(0, Number(inv.total_amount || 0) - Number(inv.amount_paid || 0));

/** Apply a credit to open invoices, oldest first. */
export function allocateOldestFirst(
  amount: number,
  invoices: { id: string; invoice_date: string; total_amount: number; amount_paid: number }[],
) {
  const open = invoices.filter((i) => balanceDue(i) > 0).sort((a, b) => a.invoice_date.localeCompare(b.invoice_date));
  let left = amount;
  const applied: { invoiceId: string; amount: number }[] = [];
  for (const inv of open) {
    if (left <= 0) break;
    const take = Math.min(left, balanceDue(inv));
    applied.push({ invoiceId: inv.id, amount: take });
    left -= take;
  }
  return { applied, remaining: left };
}

export function nextRecurringDate(date: string, frequency: string): Date {
  const base = d(date);
  switch (frequency) {
    case "weekly": return addWeeks(base, 1);
    case "bi-weekly": return addWeeks(base, 2);
    case "quarterly": return addMonths(base, 3);
    default: return addMonths(base, 1);
  }
}

export const isRecurringDue = (o: { is_active: boolean; next_due_date: string | null }, today: Date) =>
  o.is_active && !!o.next_due_date && differenceInCalendarDays(d(o.next_due_date), today) <= 0;

export type CalibrationStatus = "none" | "ok" | "due_soon" | "overdue";
export function calibrationStatus(last: string | null, intervalDays: number | null, today: Date): { status: CalibrationStatus; daysLeft: number | null } {
  if (!intervalDays) return { status: "none", daysLeft: null };
  if (!last) return { status: "overdue", daysLeft: 0 };
  const left = intervalDays - differenceInCalendarDays(today, d(last));
  return { status: left < 0 ? "overdue" : left <= 14 ? "due_soon" : "ok", daysLeft: left };
}

/** Over limit when a limit is set and outstanding exceeds it, or the clinic is on hold. */
export const isCreditStopped = (outstanding: number, limit: number, hold: boolean) => hold || (limit > 0 && outstanding > limit);

/** Per doctor: share of scan reviews that were not "Verified". */
export function impressionScorecard(rows: { doctor: string; verdict: string }[]) {
  const map = new Map<string, { doctor: string; total: number; issues: number; margin: number; bite: number; rescan: number }>();
  for (const r of rows) {
    const k = r.doctor || "Unknown";
    const m = map.get(k) ?? { doctor: k, total: 0, issues: 0, margin: 0, bite: 0, rescan: 0 };
    m.total++;
    if (r.verdict !== "Verified") m.issues++;
    if (r.verdict === "Margin question") m.margin++;
    if (r.verdict === "Missing bite") m.bite++;
    if (r.verdict === "Rescan") m.rescan++;
    map.set(k, m);
  }
  return [...map.values()].map((m) => ({ ...m, errorRate: m.total ? Math.round((m.issues / m.total) * 100) : 0 }))
    .sort((a, b) => b.errorRate - a.errorRate);
}
