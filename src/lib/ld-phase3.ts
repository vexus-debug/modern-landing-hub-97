// Pure helpers for Phase 3: catalogue pricing, material lots, outsourcing KPIs and pickups.

export const PRICE_TIERS = ["standard", "tier_a", "tier_b", "tier_c", "dso"] as const;
export type PriceTier = (typeof PRICE_TIERS)[number];
export const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  standard: "Standard",
  tier_a: "Tier A",
  tier_b: "Tier B",
  tier_c: "Tier C",
  dso: "DSO",
};

export const CLINICAL_DOMAINS = [
  { value: "fixed", label: "Fixed" },
  { value: "removables", label: "Removables" },
  { value: "implants", label: "Implants" },
  { value: "ortho", label: "Ortho" },
] as const;

export const MATERIAL_KINDS = [
  { value: "disc", label: "Milling Discs" },
  { value: "resin", label: "3D Resins" },
  { value: "implant", label: "Implant Hardware" },
  { value: "consumable", label: "Consumables" },
] as const;

const DAY = 86_400_000;
const toDay = (d: string | Date) => {
  const x = typeof d === "string" ? new Date(d.length <= 10 ? d + "T00:00:00" : d) : new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

/** Price for a tier; falls back to base price when the tier has no price set. */
export function resolveTierPrice(basePrice: number, tierPrices: unknown, tier: PriceTier): number {
  if (tier === "standard") return Number(basePrice) || 0;
  const map = (tierPrices && typeof tierPrices === "object" ? tierPrices : {}) as Record<string, unknown>;
  const v = Number(map[tier]);
  return Number.isFinite(v) && v > 0 ? v : Number(basePrice) || 0;
}

/** Bill amount honoring minimum units for per-unit work. */
export function billableUnits(units: number, minUnits: number, perUnit: boolean): number {
  if (!perUnit) return 1;
  return Math.max(Math.max(0, units), Math.max(1, minUnits || 1));
}

export function daysUntil(date: string | null | undefined, today: Date = new Date()): number | null {
  if (!date) return null;
  return Math.round((toDay(date) - toDay(today)) / DAY);
}

/** Lot expires within `days` days (inclusive) or is already expired. */
export function isExpiringSoon(expiry: string | null | undefined, today: Date = new Date(), days = 30): boolean {
  const d = daysUntil(expiry, today);
  return d !== null && d <= days;
}

export function isLowStock(quantity: number, minStock: number): boolean {
  return Number(quantity) <= Number(minStock);
}

/** Resin wavelength must match the printer (385 or 405 nm). */
export function resinWavelengthOk(resinNm: unknown, printerNm: 385 | 405): boolean {
  return Number(resinNm) === printerNm;
}

export interface OutsourcedLike {
  external_lab_id: string | null;
  status: string;
  sent_date: string | null;
  expected_return_date: string | null;
  actual_return_date: string | null;
  resend_count: number;
}

/** On-time % of cases returned in the last `windowDays` days for a partner. Null when none returned. */
export function partnerOnTimePct(rows: OutsourcedLike[], labId: string, today: Date = new Date(), windowDays = 90): number | null {
  const since = toDay(today) - windowDays * DAY;
  const returned = rows.filter(
    (r) => r.external_lab_id === labId && r.actual_return_date && toDay(r.actual_return_date) >= since,
  );
  if (!returned.length) return null;
  const onTime = returned.filter(
    (r) => !r.expected_return_date || toDay(r.actual_return_date!) <= toDay(r.expected_return_date),
  ).length;
  return Math.round((onTime / returned.length) * 100);
}

/** Share of a partner's cases that had to be re-sent at least once. */
export function partnerRemakeRate(rows: OutsourcedLike[], labId: string): number | null {
  const mine = rows.filter((r) => r.external_lab_id === labId);
  if (!mine.length) return null;
  return Math.round((mine.filter((r) => (r.resend_count || 0) > 0).length / mine.length) * 100);
}

export function partnerActiveCount(rows: OutsourcedLike[], labId: string): number {
  return rows.filter((r) => r.external_lab_id === labId && r.status !== "returned").length;
}

/** What the lab still owes a vendor: bills minus payments. */
export function vendorBalance(
  bills: { external_lab_id: string; amount: number }[],
  payments: { external_lab_id: string; amount: number }[],
  labId: string,
): number {
  const b = bills.filter((x) => x.external_lab_id === labId).reduce((s, x) => s + Number(x.amount || 0), 0);
  const p = payments.filter((x) => x.external_lab_id === labId).reduce((s, x) => s + Number(x.amount || 0), 0);
  return b - p;
}

export const PICKUP_STATUSES = ["requested", "assigned", "en_route", "collected", "cancelled"] as const;
export function nextPickupStatus(status: string): string | null {
  const flow = ["requested", "assigned", "en_route", "collected"];
  const i = flow.indexOf(status);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

export const formatNaira = (n: number) => `₦${Math.round(Number(n) || 0).toLocaleString()}`;
