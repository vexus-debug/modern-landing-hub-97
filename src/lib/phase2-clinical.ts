// Shared clinical rules for Patient 360, dental charts, treatment plans and consent templates.

/** FDI notation — adult permanent teeth (32). Rows are rendered patient-right → patient-left. */
export const ADULT_UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const ADULT_LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
/** FDI notation — primary (pediatric) teeth (20). */
export const PEDIATRIC_UPPER = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const PEDIATRIC_LOWER = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export type Dentition = "adult" | "pediatric";
export function teethFor(d: Dentition) {
  return d === "adult"
    ? { upper: ADULT_UPPER, lower: ADULT_LOWER }
    : { upper: PEDIATRIC_UPPER, lower: PEDIATRIC_LOWER };
}

/** Anterior teeth (incisors/canines) use Incisal; posterior teeth use Occlusal. */
export function isAnterior(tooth: number) {
  const pos = tooth % 10;
  return pos >= 1 && pos <= 3;
}

export const SURFACES = [
  { code: "M", label: "Mesial" },
  { code: "O", label: "Occlusal" },
  { code: "D", label: "Distal" },
  { code: "B", label: "Buccal" },
  { code: "L", label: "Lingual" },
  { code: "I", label: "Incisal" },
] as const;

/** Surfaces relevant to a tooth: anterior teeth show I instead of O. */
export function surfacesFor(tooth: number) {
  return SURFACES.filter((s) => (isAnterior(tooth) ? s.code !== "O" : s.code !== "I"));
}

/** Ordered surface string, e.g. ["D","M","O"] -> "MOD". */
export function formatSurfaces(surfaces: string[] | null | undefined) {
  if (!surfaces?.length) return "";
  const order = "MODBLI";
  return [...new Set(surfaces)].sort((a, b) => order.indexOf(a) - order.indexOf(b)).join("");
}

// ---------- Treatment plans ----------
export const PLAN_STATUSES = ["draft", "presented", "accepted", "in_progress", "completed", "declined"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export const PLAN_STATUS_LABEL: Record<PlanStatus, string> = {
  draft: "Draft",
  presented: "Presented",
  accepted: "Accepted",
  in_progress: "In Progress",
  completed: "Completed",
  declined: "Declined",
};

/** Legacy statuses ("planned", "active") map onto the pipeline. */
export function normalizePlanStatus(s: string | null | undefined): PlanStatus {
  if (s === "planned" || !s) return "draft";
  if (s === "active") return "in_progress";
  return (PLAN_STATUSES as readonly string[]).includes(s) ? (s as PlanStatus) : "draft";
}

export interface PlanLine {
  estimated_cost: number | string | null;
  discount?: number | string | null;
  insurance_coverage?: number | string | null;
  phase?: number | null;
}

const n = (v: unknown) => Math.max(0, Number(v) || 0);

/** Per-line copay = fee − discount − insurance, never below zero. */
export function lineCopay(l: PlanLine) {
  return Math.max(0, n(l.estimated_cost) - n(l.discount) - n(l.insurance_coverage));
}

export function planTotals(lines: PlanLine[]) {
  return lines.reduce(
    (t, l) => ({
      fees: t.fees + n(l.estimated_cost),
      discount: t.discount + n(l.discount),
      insurance: t.insurance + n(l.insurance_coverage),
      copay: t.copay + lineCopay(l),
    }),
    { fees: 0, discount: 0, insurance: 0, copay: 0 },
  );
}

export function groupByPhase<T extends PlanLine>(lines: T[]) {
  const map = new Map<number, T[]>();
  lines.forEach((l) => {
    const p = l.phase || 1;
    map.set(p, [...(map.get(p) || []), l]);
  });
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

// ---------- Consent templates ----------
export const MERGE_TAGS = ["{patient_name}", "{date}", "{procedure}", "{clinic_name}"] as const;

export function fillMergeTags(
  content: string,
  vars: { patient_name?: string; date?: string; procedure?: string; clinic_name?: string },
) {
  return content.replace(/\{(patient_name|date|procedure|clinic_name)\}/g, (m, key: keyof typeof vars) => vars[key] ?? m);
}

export const STANDARD_CONSENT_TEMPLATES = [
  {
    title: "General Dental Treatment Consent",
    category: "general",
    content:
      "I, {patient_name}, consent to the examination and treatment at {clinic_name}. The proposed procedure ({procedure}), its benefits, risks and alternatives have been explained to me, and I have had the chance to ask questions.\n\nDate: {date}",
  },
  {
    title: "Tooth Extraction Consent",
    category: "surgery",
    content:
      "I, {patient_name}, authorise {clinic_name} to perform: {procedure}. I understand possible risks include pain, swelling, bleeding, infection, dry socket, numbness and damage to nearby teeth. I will follow the aftercare instructions given.\n\nDate: {date}",
  },
  {
    title: "Root Canal Treatment Consent",
    category: "endodontics",
    content:
      "I, {patient_name}, consent to root canal treatment ({procedure}) at {clinic_name}. I understand the tooth may need a crown afterwards, that instruments can rarely separate, and that treatment may not always save the tooth.\n\nDate: {date}",
  },
  {
    title: "Local Anaesthesia Consent",
    category: "anaesthesia",
    content:
      "I, {patient_name}, consent to local anaesthesia for {procedure} at {clinic_name}. I understand temporary numbness, rare prolonged numbness, and allergic reactions are possible. I have disclosed my medical history and medications.\n\nDate: {date}",
  },
  {
    title: "Teeth Whitening Consent",
    category: "cosmetic",
    content:
      "I, {patient_name}, consent to teeth whitening ({procedure}) at {clinic_name}. I understand results vary, temporary sensitivity is common, and existing fillings or crowns will not change colour.\n\nDate: {date}",
  },
];

// ---------- Patient lab cases ----------
/** Patient-facing lab lifecycle: Ordered → In Production → Received → Fitted. */
export const LAB_STAGES = ["ordered", "in_production", "received", "fitted"] as const;
export type LabStage = (typeof LAB_STAGES)[number] | "cancelled";
export const LAB_STAGE_LABEL: Record<LabStage, string> = {
  ordered: "Ordered", in_production: "In Production", received: "Received", fitted: "Fitted", cancelled: "Cancelled",
};

/** Map a raw lab case status onto the patient lifecycle. */
export function labStage(status: string | null | undefined): LabStage {
  const s = (status || "").toLowerCase().replace(/[-\s]/g, "_");
  if (s === "cancelled") return "cancelled";
  if (["delivered", "fitted", "completed"].includes(s)) return "fitted";
  if (["ready", "received", "ready_for_fitting"].includes(s)) return "received";
  if (["in_progress", "in_production", "quality_check"].includes(s)) return "in_production";
  return "ordered";
}

// ---------- Account statement ----------
/** Running balance per invoice, oldest first. */
export function statementRows(invoices: { invoice_date: string; total_amount: number | string; amount_paid: number | string }[]) {
  let running = 0;
  return [...invoices]
    .sort((a, b) => a.invoice_date.localeCompare(b.invoice_date))
    .map((inv) => {
      const billed = Number(inv.total_amount) || 0;
      const paid = Number(inv.amount_paid) || 0;
      running += billed - paid;
      return { ...inv, billed, paid, balance: running };
    });
}

// ---------- Next visit recommendation ----------
export const NEXT_VISIT_OPTIONS = [
  { value: "1w", label: "1 week", days: 7 },
  { value: "2w", label: "2 weeks", days: 14 },
  { value: "1m", label: "1 month", months: 1 },
  { value: "3m", label: "3 months", months: 3 },
  { value: "6m", label: "6 months", months: 6 },
] as const;
export type NextVisitInterval = (typeof NEXT_VISIT_OPTIONS)[number]["value"];

/** Date of the recommended next visit, counted from `from`. */
export function nextVisitDate(interval: NextVisitInterval, from: Date = new Date()): Date {
  const opt = NEXT_VISIT_OPTIONS.find((o) => o.value === interval)!;
  const d = new Date(from);
  if ("days" in opt) d.setDate(d.getDate() + opt.days);
  else d.setMonth(d.getMonth() + opt.months);
  return d;
}

// ---------- Lab production stepper ----------
export const LAB_PRODUCTION_STEPS = ["Impression", "Model", "Wax-up", "Try-in", "Ready", "Delivered"] as const;

/** Index of the current production step (0-5) for a raw lab case status, or -1 if cancelled. */
export function labProductionStep(status: string | null | undefined): number {
  const s = (status || "").toLowerCase().replace(/[-\s]/g, "_");
  if (s === "cancelled") return -1;
  if (["delivered", "fitted", "completed"].includes(s)) return 5;
  if (["ready", "received", "ready_for_fitting"].includes(s)) return 4;
  if (["try_in", "tryin", "quality_check"].includes(s)) return 3;
  if (["wax_up", "waxup", "in_progress", "in_production"].includes(s)) return 2;
  if (["model", "received_at_lab"].includes(s)) return 1;
  return 0;
}

// ---------- Payments ----------
export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "pos", label: "POS Terminal" },
  { value: "transfer", label: "Bank Transfer" },
] as const;

/** Largest payment allowed against an invoice (its unpaid balance). */
export function maxPayable(total: number | string, paid: number | string) {
  return Math.max(0, (Number(total) || 0) - (Number(paid) || 0));
}
