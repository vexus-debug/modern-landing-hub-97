// What the clinic owes outside labs and suppliers.
// Payments are recorded as clinic expenses with a fixed category, so no extra tables are needed.
export const LAB_PAYMENT_CATEGORY = "Lab Payment";
export const SUPPLIER_PAYMENT_CATEGORY = "Supplier Payment";

export interface LabOrderLite {
  lab_name: string | null;
  status: string;
  received_date?: string | null;
  lab_order_items?: { total_price: number | null }[] | null;
}
export interface PaymentLite { vendor: string; amount: number; category: string }

export const orderCost = (o: LabOrderLite) =>
  (o.lab_order_items || []).reduce((s, i) => s + Number(i.total_price || 0), 0);
export const isDelivered = (o: LabOrderLite) => o.status === "completed" || !!o.received_date;
const key = (s: string | null | undefined) => (s || "").trim().toLowerCase();

export interface LabBalance { lab: string; orders: number; delivered: number; billed: number; paid: number; outstanding: number }

export function labBalances(orders: LabOrderLite[], payments: PaymentLite[]): LabBalance[] {
  const map = new Map<string, LabBalance>();
  const get = (name: string) => {
    const k = key(name) || "unknown lab";
    if (!map.has(k)) map.set(k, { lab: name.trim() || "Unknown lab", orders: 0, delivered: 0, billed: 0, paid: 0, outstanding: 0 });
    return map.get(k)!;
  };
  for (const o of orders) {
    const b = get(o.lab_name || "");
    b.orders += 1;
    if (isDelivered(o)) b.delivered += 1;
    b.billed += orderCost(o);
  }
  for (const p of payments) if (p.category === LAB_PAYMENT_CATEGORY) get(p.vendor).paid += Number(p.amount || 0);
  return [...map.values()]
    .map((b) => ({ ...b, outstanding: Math.max(0, b.billed - b.paid) }))
    .sort((a, b) => b.outstanding - a.outstanding);
}

export function totals(rows: { billed: number; paid: number; outstanding: number }[]) {
  return rows.reduce((t, r) => ({ billed: t.billed + r.billed, paid: t.paid + r.paid, outstanding: t.outstanding + r.outstanding }), { billed: 0, paid: 0, outstanding: 0 });
}

export interface POLite { supplier_id: string | null; status: string; total_amount: number }
export interface SupplierLite { id: string; name: string }

/** Ordered or received purchase orders count as owed; drafts and cancelled ones do not. */
export function supplierBalances(suppliers: SupplierLite[], pos: POLite[], payments: PaymentLite[]) {
  return suppliers
    .map((s) => {
      const billed = pos.filter((p) => p.supplier_id === s.id && (p.status === "ordered" || p.status === "received"))
        .reduce((t, p) => t + Number(p.total_amount || 0), 0);
      const paid = payments.filter((p) => p.category === SUPPLIER_PAYMENT_CATEGORY && key(p.vendor) === key(s.name))
        .reduce((t, p) => t + Number(p.amount || 0), 0);
      return { id: s.id, name: s.name, billed, paid, outstanding: Math.max(0, billed - paid) };
    });
}

// Courier details live inside the lab order notes as one tagged line.
export interface CourierInfo { name: string; phone: string; ref: string; status: string; date: string }
const TAG = "[Courier] ";
export const COURIER_STATUSES = ["Awaiting pickup", "Picked up", "In transit", "Delivered to lab", "Returned to clinic"];

export function readCourier(notes: string | null | undefined): CourierInfo | null {
  const line = (notes || "").split("\n").find((l) => l.startsWith(TAG));
  if (!line) return null;
  const [name = "", phone = "", ref = "", status = "", date = ""] = line.slice(TAG.length).split(" | ");
  return { name, phone, ref, status, date };
}

export function writeCourier(notes: string | null | undefined, c: CourierInfo): string {
  const rest = (notes || "").split("\n").filter((l) => !l.startsWith(TAG) && l.trim() !== "");
  const clean = (v: string) => v.replace(/\|/g, "/").replace(/\n/g, " ").trim();
  return [...rest, `${TAG}${[c.name, c.phone, c.ref, c.status, c.date].map(clean).join(" | ")}`].join("\n");
}
