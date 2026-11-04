export interface DatedPrice {
  work_type_id: string;
  base_price: number;
  allocation_price?: number | null;
  effective_from: string;
  effective_to?: string | null;
}

export type PriceStatus = "active" | "scheduled" | "past";

/** yyyy-MM-dd comparisons are safe as plain strings. */
const day = (d: string | Date) => (typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10));

export function priceStatus(p: Pick<DatedPrice, "effective_from" | "effective_to">, on: string | Date = new Date()): PriceStatus {
  const d = day(on);
  if (p.effective_from > d) return "scheduled";
  if (p.effective_to && p.effective_to < d) return "past";
  return "active";
}

/** Standard price valid on a date for a service; latest start date wins. Null when no version covers that date. */
export function priceOnDate<T extends DatedPrice>(rows: T[], workTypeId: string, on: string | Date): T | null {
  const d = day(on);
  let best: T | null = null;
  for (const r of rows) {
    if (r.work_type_id !== workTypeId) continue;
    if (r.effective_from > d || (r.effective_to && r.effective_to < d)) continue;
    if (!best || r.effective_from > best.effective_from) best = r;
  }
  return best;
}

/** Day before a yyyy-MM-dd date, used to close the previous ongoing price. */
export function dayBefore(date: string): string {
  const dt = new Date(date + "T00:00:00Z");
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}
