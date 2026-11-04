/**
 * Phase 2 workstation rules: bench labor, CAD/CAM runs, QC inspection, remake metrics.
 * Pure helpers only — never touches fees, salary or allocation logic.
 */
import { StageKey } from "./ld-production";

export const QC_CHECKLIST = [
  { key: "margins", label: "Margins sealed & smooth" },
  { key: "contacts", label: "Proximal contacts correct" },
  { key: "occlusion", label: "Occlusion / bite checked" },
  { key: "shade", label: "Shade matches prescription" },
  { key: "finish", label: "Surface finish & polish" },
] as const;

export const REWORK_STAGES: { key: StageKey; label: string }[] = [
  { key: "design", label: "Design / CAD" },
  { key: "milling", label: "Milling & Printing" },
  { key: "ceramics", label: "Ceramics & Finishing" },
];

/** A case passes QC only when every one of the 5 points is ticked. */
export function qcPassed(checks: Record<string, boolean>): boolean {
  return QC_CHECKLIST.every((c) => checks[c.key] === true);
}

export const SCAN_VERDICTS = ["Verified", "Margin question", "Missing bite", "Rescan"] as const;
export type ScanVerdict = (typeof SCAN_VERDICTS)[number];
/** Only a verified scan may move on to design. */
export function verdictAdvances(v: string): boolean { return v === "Verified"; }

export const FIRING_PROFILES = [
  { key: "speed", label: "Speed (HT, 2h)", translucency: "HT" },
  { key: "standard", label: "Standard (HT, 8h)", translucency: "HT" },
  { key: "high_trans", label: "High translucency (ST/UT, 10h)", translucency: "UT" },
  { key: "multilayer", label: "Multilayer gradient (ML, 9h)", translucency: "ML" },
] as const;

/** Detects zirconia translucency in a material text, e.g. "Zirconia UT A2". */
export function materialTranslucency(material: string | null | undefined): string | null {
  const m = (material ?? "").toUpperCase();
  for (const t of ["UT", "ST", "HT", "ML"]) if (new RegExp(`\\b${t}\\b`).test(m)) return t;
  return null;
}

/** Warns when a case's material translucency does not match the furnace profile. */
export function thermalWarnings(profileKey: string, materials: (string | null | undefined)[]): string[] {
  const p = FIRING_PROFILES.find((f) => f.key === profileKey);
  if (!p) return [];
  const out: string[] = [];
  materials.forEach((m, i) => {
    const t = materialTranslucency(m);
    if (!t) return;
    const ok = p.translucency === "UT" ? t === "UT" || t === "ST" : t === p.translucency;
    if (!ok) out.push(`Unit ${i + 1}: ${t} material on a ${p.translucency} profile`);
  });
  return out;
}

export const RESIN_WAVELENGTHS = [385, 405] as const;
/** Resin must match the printer wavelength and not be expired. */
export function validateResin(printerNm: number, resinNm: number, expiry: string | null, today = new Date()): string[] {
  const errs: string[] = [];
  if (printerNm !== resinNm) errs.push(`Resin is ${resinNm}nm but printer is ${printerNm}nm`);
  if (!expiry) errs.push("Resin expiry date missing");
  else if (new Date(expiry + "T23:59:59") < today) errs.push("Resin is expired");
  return errs;
}

/** Fill percentage of a disc / platform, capped at 100. */
export function capacityPct(used: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((used / capacity) * 100));
}

export function minutesBetween(start: string | number | Date, end: string | number | Date): number {
  return Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000));
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

export interface RemakeCaseLike { id: string; created_at: string; repeat_of_case_id?: string | null; lab_fee?: number | null; remake_fault?: string | null; client_id?: string | null; work_type_id?: string | null; original_technician_id?: string | null }

/** 90-day remake rate (%) and number of free (₦0) remakes, with the value of work given away. */
export function remakeMetrics(cases: RemakeCaseLike[], days = 90, now = new Date()) {
  const since = now.getTime() - days * 86400000;
  const recent = cases.filter((c) => new Date(c.created_at).getTime() >= since);
  const remakes = recent.filter((c) => !!c.repeat_of_case_id);
  const byId = new Map(cases.map((c) => [c.id, c]));
  const free = remakes.filter((r) => Number(r.lab_fee ?? 0) === 0);
  const freeValue = free.reduce((s, r) => s + Number(byId.get(r.repeat_of_case_id!)?.lab_fee ?? 0), 0);
  const rate = recent.length ? Math.round((remakes.length / recent.length) * 1000) / 10 : 0;
  return { total: recent.length, remakes, rate, freeCount: free.length, freeValue };
}

export function rankBy<T>(items: T[], key: (t: T) => string | null | undefined, top = 5) {
  const m = new Map<string, number>();
  items.forEach((i) => { const k = key(i) || "Unknown"; m.set(k, (m.get(k) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, top);
}
