// Pure money rules for claims, estimates and payment plans.

export interface EstimateItem { description: string; unit_price: number; quantity: number }

export const money = (n: number) => `₦${(Number(n) || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

export function estimateSubtotal(items: EstimateItem[]) {
  return items.reduce((s, i) => s + (Number(i.unit_price) || 0) * (Number(i.quantity) || 0), 0);
}

export function estimateTotal(items: EstimateItem[], type: "percent" | "fixed", value: number) {
  const sub = estimateSubtotal(items);
  const disc = type === "percent" ? (sub * Math.min(Math.max(value, 0), 100)) / 100 : Math.min(Math.max(value, 0), sub);
  return Math.round((sub - disc) * 100) / 100;
}

/** Discount expressed as percent, for invoice conversion (invoices store percent only). */
export function discountAsPercent(items: EstimateItem[], type: "percent" | "fixed", value: number) {
  const sub = estimateSubtotal(items);
  if (sub <= 0) return 0;
  return type === "percent" ? Math.min(Math.max(value, 0), 100) : (Math.min(Math.max(value, 0), sub) / sub) * 100;
}

export type Frequency = "weekly" | "biweekly" | "monthly";
const DAYS: Record<Frequency, number> = { weekly: 7, biweekly: 14, monthly: 0 };

export function installmentAmount(total: number, deposit: number, count: number) {
  if (count <= 0) return 0;
  return Math.round((Math.max(total - deposit, 0) / count) * 100) / 100;
}

export function planSchedule(start: string, freq: Frequency, count: number): string[] {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date(start + "T00:00:00");
    if (freq === "monthly") d.setMonth(d.getMonth() + i);
    else d.setDate(d.getDate() + DAYS[freq] * i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export interface PlanLike { total_amount: number; deposit: number; installments: number; frequency: Frequency; paid_amount: number; start_date: string }

export function planProgress(p: PlanLike) {
  const paid = Number(p.deposit) + Number(p.paid_amount);
  const remaining = Math.max(Number(p.total_amount) - paid, 0);
  const each = installmentAmount(p.total_amount, p.deposit, p.installments);
  const paidCount = each > 0 ? Math.floor((Number(p.paid_amount) + 0.001) / each) : p.installments;
  const schedule = planSchedule(p.start_date, p.frequency, p.installments);
  const nextDue = paidCount < p.installments ? schedule[paidCount] : null;
  const pct = p.total_amount > 0 ? Math.min(100, Math.round((paid / p.total_amount) * 100)) : 100;
  return { paid, remaining, each, paidCount, nextDue, pct };
}

export type ClaimStatus = "submitted" | "approved" | "rejected" | "settled";
export const CLAIM_NEXT: Record<ClaimStatus, ClaimStatus[]> = {
  submitted: ["approved", "rejected"],
  approved: ["settled", "rejected"],
  rejected: ["submitted"],
  settled: [],
};

export function claimStats(claims: { status: string; claimed_amount: number; approved_amount: number }[]) {
  const total = claims.reduce((s, c) => s + Number(c.claimed_amount), 0);
  const settled = claims.filter((c) => c.status === "settled").reduce((s, c) => s + Number(c.approved_amount || c.claimed_amount), 0);
  const pending = claims.filter((c) => c.status === "submitted" || c.status === "approved").reduce((s, c) => s + Number(c.claimed_amount), 0);
  const decided = claims.filter((c) => c.status !== "submitted").length;
  const rejected = claims.filter((c) => c.status === "rejected").length;
  return { total, settled, pending, rejectionRate: decided ? Math.round((rejected / decided) * 100) : 0 };
}
