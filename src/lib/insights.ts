/** Pure calculations for the Insights and Material Costs pages (tested in src/test/insights.test.ts). */

export type Appt = { appointment_date: string; appointment_time: string; chair: string | null; status: string; staff_id: string | null; treatment_id: string | null };
export type Inv = { invoice_date: string; total_amount: number; amount_paid: number };
export type Exp = { expense_date: string; amount: number; category: string };
export type Log = { inventory_id: string; change_type: string; quantity_change: number; created_at: string };

export const HOURS = Array.from({ length: 11 }, (_, i) => 8 + i); // 08:00–18:00

/** Count of booked (not cancelled) appointments per chair per hour. */
export function chairHeatmap(appts: Appt[], chairs: string[]) {
  const grid: Record<string, Record<number, number>> = {};
  chairs.forEach((c) => (grid[c] = Object.fromEntries(HOURS.map((h) => [h, 0]))));
  appts.forEach((a) => {
    if (a.status === "cancelled" || !a.chair || !grid[a.chair]) return;
    const h = parseInt(a.appointment_time?.slice(0, 2) ?? "", 10);
    if (h in grid[a.chair]) grid[a.chair][h] += 1;
  });
  return grid;
}

export const monthKey = (d: string) => d.slice(0, 7);

/** Per month: total booked, no-shows, cancellations, and rate (%). */
export function noShowTrend(appts: Appt[]) {
  const m = new Map<string, { month: string; total: number; noShow: number; cancelled: number }>();
  appts.forEach((a) => {
    const k = monthKey(a.appointment_date);
    const r = m.get(k) ?? { month: k, total: 0, noShow: 0, cancelled: 0 };
    r.total += 1;
    if (a.status === "no-show" || a.status === "no_show") r.noShow += 1;
    if (a.status === "cancelled") r.cancelled += 1;
    m.set(k, r);
  });
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month)).map((r) => ({
    ...r, rate: r.total ? Math.round(((r.noShow + r.cancelled) / r.total) * 100) : 0,
  }));
}

export function referralBreakdown(patients: { referral_source: string | null }[]) {
  const m = new Map<string, number>();
  patients.forEach((p) => {
    const k = p.referral_source?.trim() || "Unknown";
    m.set(k, (m.get(k) ?? 0) + 1);
  });
  return [...m.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

/** Material spend = stock used or wasted (negative log changes) × unit cost. */
export function materialSpend(logs: Log[], costById: Record<string, number>) {
  return logs
    .filter((l) => (l.change_type === "use" || l.change_type === "waste") && l.quantity_change < 0)
    .reduce((s, l) => s + Math.abs(l.quantity_change) * (costById[l.inventory_id] ?? 0), 0);
}

/** Monthly revenue (amount billed) vs expenses vs material spend. */
export function monthlyPnL(invoices: Inv[], expenses: Exp[], logs: Log[], costById: Record<string, number>) {
  const m = new Map<string, { month: string; revenue: number; expenses: number; materials: number }>();
  const row = (k: string) => m.get(k) ?? { month: k, revenue: 0, expenses: 0, materials: 0 };
  invoices.forEach((i) => { const r = row(monthKey(i.invoice_date)); r.revenue += Number(i.total_amount); m.set(r.month, r); });
  expenses.forEach((e) => { const r = row(monthKey(e.expense_date)); r.expenses += Number(e.amount); m.set(r.month, r); });
  logs.forEach((l) => {
    const r = row(monthKey(l.created_at));
    r.materials += materialSpend([l], costById);
    m.set(r.month, r);
  });
  return [...m.values()].sort((a, b) => a.month.localeCompare(b.month)).map((r) => ({ ...r, profit: r.revenue - r.expenses - r.materials }));
}

export function profitMargin(revenue: number, costs: number) {
  return revenue > 0 ? Math.round(((revenue - costs) / revenue) * 1000) / 10 : 0;
}

/** Gross margin per treatment: price minus recipe material cost. */
export function procedureMargins(treatments: { name: string; price: number }[], recipeCostByName: Record<string, number>) {
  return treatments.map((t) => {
    const cost = recipeCostByName[t.name] ?? 0;
    const price = Number(t.price);
    return { name: t.name, price, cost, profit: price - cost, margin: profitMargin(price, cost) };
  }).sort((a, b) => b.profit - a.profit);
}

/** Lines to deduct when a treatment's recipe is used once. */
export function recipeDeductions(recipes: { treatment_name: string; inventory_id: string; quantity_required: number }[], treatmentName: string) {
  return recipes.filter((r) => r.treatment_name === treatmentName).map((r) => ({ inventoryId: r.inventory_id, qty: Number(r.quantity_required) }));
}

export type DatePreset = "this_month" | "last_30" | "ytd";
export function presetRange(p: DatePreset, today = new Date()): { from: Date; to: Date } {
  const to = new Date(today);
  if (p === "this_month") return { from: new Date(today.getFullYear(), today.getMonth(), 1), to };
  if (p === "ytd") return { from: new Date(today.getFullYear(), 0, 1), to };
  const from = new Date(today); from.setDate(from.getDate() - 30);
  return { from, to };
}
