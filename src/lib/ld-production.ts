/**
 * Dental lab production pipeline rules (stages, guardrails, KPIs).
 * Never touches fees or accounting: `status` is only synced to the same
 * 4 values the lab already used (pending / in-progress / ready / delivered).
 */
export const ACTIVE_STAGES = [
  { key: "received", label: "Received" },
  { key: "design", label: "Design / CAD" },
  { key: "milling", label: "Milling & Printing" },
  { key: "ceramics", label: "Ceramics & Finishing" },
  { key: "qc", label: "Quality Check" },
  { key: "ready_to_ship", label: "Ready to Ship" },
] as const;

export const ALL_STAGES = [
  { key: "on_hold", label: "On Hold" },
  ...ACTIVE_STAGES,
  { key: "delivered", label: "Delivered" },
  { key: "remake_spawned", label: "Remake Spawned" },
] as const;

export type StageKey = (typeof ALL_STAGES)[number]["key"];

export const STAGE_ORDER: StageKey[] = ["received", "design", "milling", "ceramics", "qc", "ready_to_ship", "delivered"];

export function stageLabel(key: string | null | undefined): string {
  return ALL_STAGES.find((s) => s.key === key)?.label ?? "Received";
}

export function getStage(c: { production_stage?: string | null; status?: string | null }): StageKey {
  const s = c.production_stage as StageKey | undefined;
  if (s && ALL_STAGES.some((x) => x.key === s)) return s;
  if (c.status === "delivered") return "delivered";
  if (c.status === "ready") return "ready_to_ship";
  if (c.status === "in-progress") return "design";
  return "received";
}

/** Maps a stage to the lab's existing status values (unchanged semantics). */
export function statusForStage(stage: StageKey, currentStatus: string): string {
  if (stage === "delivered") return "delivered";
  if (stage === "ready_to_ship") return "ready";
  if (stage === "received") return "pending";
  if (stage === "on_hold" || stage === "remake_spawned") return currentStatus;
  return "in-progress";
}

export function nextStage(stage: StageKey): StageKey | null {
  const i = STAGE_ORDER.indexOf(stage);
  return i >= 0 && i < STAGE_ORDER.length - 1 ? STAGE_ORDER[i + 1] : null;
}
export function prevStage(stage: StageKey): StageKey | null {
  const i = STAGE_ORDER.indexOf(stage);
  return i > 0 ? STAGE_ORDER[i - 1] : null;
}

export type MoveCheck = { ok: true } | { ok: false; reason: string; overridable: boolean };

/** Guardrail: cannot ship/deliver before QC passes; held/archived cases can't be advanced. */
export function canMove(c: { qc_passed?: boolean | null; production_stage?: string | null; status?: string | null }, to: StageKey): MoveCheck {
  const from = getStage(c);
  if (from === "remake_spawned") return { ok: false, reason: "This case was replaced by a remake.", overridable: false };
  if (from === "on_hold" && to !== "on_hold") {
    // Releasing a hold is allowed only via "Release hold".
    return { ok: false, reason: "Case is on hold. Release the hold first.", overridable: false };
  }
  if ((to === "ready_to_ship" || to === "delivered") && !c.qc_passed) {
    return { ok: false, reason: "Quality check has not been passed.", overridable: true };
  }
  return { ok: true };
}

export const MIN_OVERRIDE_REASON = 5;
export function isValidOverrideReason(r: string): boolean {
  return r.trim().length >= MIN_OVERRIDE_REASON;
}
export function canOverride(roles: string[]): boolean {
  return roles.includes("admin") || roles.includes("lab_manager");
}

export const HOLD_REASONS = [
  "Shade clarification",
  "Insufficient margin / prep",
  "Opposing scan missing",
  "Bite registration missing",
  "Prescription question",
  "Account on hold / credit limit",
  "Clinic requested hold",
  "Other",
];

export const REMAKE_FAULTS = [
  { key: "lab", label: "Lab error (no charge, internal remake)", free: true },
  { key: "clinic", label: "Clinic error / new impression (chargeable)", free: false },
  { key: "material", label: "Material failure (manufacturer warranty)", free: true },
  { key: "courier", label: "Courier damage", free: true },
  { key: "patient", label: "Patient change of mind", free: false },
];

export const TOOTH_ROLES = ["Crown", "Abutment", "Pontic", "Veneer", "Inlay", "Onlay"] as const;
export const STUMP_SHADES = ["ND1", "ND2", "ND3", "ND4", "ND5", "ND6", "ND7", "ND8", "ND9"];
export const MATERIALS = ["Zirconia HT", "Zirconia ST", "Zirconia UT", "E.max", "PFM", "PMMA", "Titanium", "Co-Cr", "Acrylic", "Flexible"];

// ─── Date helpers ───
const DAY = 86400000;
function toDay(d: string | Date): number {
  const x = new Date(d);
  return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
}

export function isOpen(c: any): boolean {
  const s = getStage(c);
  return s !== "delivered" && s !== "remake_spawned";
}
export function isOverdue(c: any, now = new Date()): boolean {
  return isOpen(c) && getStage(c) !== "ready_to_ship" && !!c.due_date && toDay(c.due_date) < toDay(now);
}
export function isDueToday(c: any, now = new Date()): boolean {
  return isOpen(c) && !!c.due_date && toDay(c.due_date) === toDay(now);
}

export interface ProductionKpis {
  inProduction: number;
  wipValue: number;
  dueToday: number;
  dueTodayReady: number;
  late: number;
  rush: number;
  lateAndRush: number;
  onTimePct: number | null;
  avgTatDays: number | null;
  onHold: number;
  stageCounts: Record<string, number>;
  bottleneck: string | null;
}

export function computeKpis(cases: any[], now = new Date()): ProductionKpis {
  const open = cases.filter(isOpen);
  const active = open.filter((c) => getStage(c) !== "on_hold");
  const stageCounts: Record<string, number> = {};
  ACTIVE_STAGES.forEach((s) => (stageCounts[s.key] = 0));
  active.forEach((c) => (stageCounts[getStage(c)] = (stageCounts[getStage(c)] ?? 0) + 1));
  let bottleneck: string | null = null;
  let max = 0;
  for (const s of ACTIVE_STAGES) if (stageCounts[s.key] > max) { max = stageCounts[s.key]; bottleneck = s.key; }

  const dueTodayList = open.filter((c) => isDueToday(c, now));
  const lateList = open.filter((c) => isOverdue(c, now));
  const rushList = open.filter((c) => c.is_urgent);
  const lateAndRush = new Set([...lateList, ...rushList].map((c) => c.id)).size;

  const since = toDay(now) - 30 * DAY;
  const delivered = cases.filter((c) => getStage(c) === "delivered" && c.delivered_date && toDay(c.delivered_date) >= since);
  const withDue = delivered.filter((c) => c.due_date);
  const onTime = withDue.filter((c) => toDay(c.delivered_date) <= toDay(c.due_date)).length;
  const tats = delivered
    .map((c) => (toDay(c.delivered_date) - toDay(c.received_date || c.created_at)) / DAY)
    .filter((n) => n >= 0);

  return {
    inProduction: active.length,
    wipValue: active.reduce((s, c) => s + Number(c.net_amount ?? c.lab_fee ?? 0), 0),
    dueToday: dueTodayList.length,
    dueTodayReady: dueTodayList.filter((c) => getStage(c) === "ready_to_ship").length,
    late: lateList.length,
    rush: rushList.length,
    lateAndRush,
    onTimePct: withDue.length ? Math.round((onTime / withDue.length) * 100) : null,
    avgTatDays: tats.length ? Math.round((tats.reduce((a, b) => a + b, 0) / tats.length) * 10) / 10 : null,
    onHold: open.filter((c) => getStage(c) === "on_hold").length,
    stageCounts,
    bottleneck: max > 0 ? bottleneck : null,
  };
}

export type TriageFilter = "late_rush" | "due_today" | "on_hold" | "ready";
export function triage(cases: any[], filter: TriageFilter, stage?: string | null, now = new Date()): any[] {
  const open = cases.filter(isOpen);
  if (stage) return open.filter((c) => getStage(c) === stage);
  switch (filter) {
    case "late_rush": return open.filter((c) => isOverdue(c, now) || c.is_urgent);
    case "due_today": return open.filter((c) => isDueToday(c, now));
    case "on_hold": return open.filter((c) => getStage(c) === "on_hold");
    case "ready": return open.filter((c) => getStage(c) === "ready_to_ship");
  }
}

export function intakeVsCompleted(cases: any[], days = 14, now = new Date()) {
  const out: { day: string; received: number; completed: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = toDay(now) - i * DAY;
    const label = new Date(d).toISOString().slice(5, 10);
    out.push({
      day: label,
      received: cases.filter((c) => toDay(c.received_date || c.created_at) === d).length,
      completed: cases.filter((c) => c.delivered_date && toDay(c.delivered_date) === d).length,
    });
  }
  return out;
}

export function workMix(cases: any[], top = 4) {
  const counts = new Map<string, number>();
  cases.filter(isOpen).forEach((c) => {
    const k = c.work_type?.name || c.work_type_name || "Other";
    counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const head = sorted.slice(0, top).map(([name, value]) => ({ name, value }));
  const rest = sorted.slice(top).reduce((s, [, v]) => s + v, 0);
  if (rest) head.push({ name: "Other", value: rest });
  return head;
}

/** Cases that consumed a material lot (case-insensitive exact match). */
export function casesWithLot(cases: any[], lot: string): any[] {
  const q = lot.trim().toLowerCase();
  if (!q) return [];
  return cases.filter((c) => (c.material_lots ?? []).some((l: string) => l.toLowerCase() === q));
}

/** Adds working days (Mon–Fri) to a date; returns YYYY-MM-DD. */
export function addWorkingDays(start: string | Date, days: number): string {
  const d = new Date(typeof start === "string" ? `${start.slice(0, 10)}T00:00:00` : start);
  let left = Math.max(0, Math.floor(days));
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w !== 0 && w !== 6) left--;
  }
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
