// Pure helpers for Phase 2 clinical features (charting, plans, consent templates).

// ---------- FDI notation ----------
export type Dentition = "adult" | "pediatric";

/** Quadrant rows in display order: [upper-right, upper-left, lower-right, lower-left]. */
export const FDI_QUADRANTS: Record<Dentition, { upperRight: number[]; upperLeft: number[]; lowerRight: number[]; lowerLeft: number[] }> = {
  adult: {
    upperRight: [18, 17, 16, 15, 14, 13, 12, 11],
    upperLeft: [21, 22, 23, 24, 25, 26, 27, 28],
    lowerRight: [48, 47, 46, 45, 44, 43, 42, 41],
    lowerLeft: [31, 32, 33, 34, 35, 36, 37, 38],
  },
  pediatric: {
    upperRight: [55, 54, 53, 52, 51],
    upperLeft: [61, 62, 63, 64, 65],
    lowerRight: [85, 84, 83, 82, 81],
    lowerLeft: [71, 72, 73, 74, 75],
  },
};

export function teethFor(d: Dentition): number[] {
  const q = FDI_QUADRANTS[d];
  return [...q.upperRight, ...q.upperLeft, ...q.lowerRight, ...q.lowerLeft];
}

export function isValidFdiTooth(n: number): boolean {
  return teethFor("adult").includes(n) || teethFor("pediatric").includes(n);
}

export function dentitionOf(n: number): Dentition {
  return Math.floor(n / 10) >= 5 ? "pediatric" : "adult";
}

// ---------- Surfaces ----------
export const SURFACES = [
  { code: "M", label: "Mesial" },
  { code: "O", label: "Occlusal" },
  { code: "D", label: "Distal" },
  { code: "B", label: "Buccal" },
  { code: "L", label: "Lingual" },
  { code: "I", label: "Incisal" },
] as const;
export type SurfaceCode = (typeof SURFACES)[number]["code"];
const SURFACE_ORDER = SURFACES.map((s) => s.code) as string[];

/** Toggle a surface in a selection and keep the canonical M-O-D-B-L-I order. */
export function toggleSurface(selected: string[], code: string): string[] {
  const next = selected.includes(code) ? selected.filter((s) => s !== code) : [...selected, code];
  return next.filter((s) => SURFACE_ORDER.includes(s)).sort((a, b) => SURFACE_ORDER.indexOf(a) - SURFACE_ORDER.indexOf(b));
}

/** "MOD" style compound label. */
export function surfaceLabel(surfaces: string[] | null | undefined): string {
  if (!surfaces?.length) return "";
  return [...new Set(surfaces)].filter((s) => SURFACE_ORDER.includes(s))
    .sort((a, b) => SURFACE_ORDER.indexOf(a) - SURFACE_ORDER.indexOf(b)).join("");
}

// ---------- Treatment plan money ----------
export interface PlanLine {
  estimated_cost: number;
  discount?: number;
  insurance_coverage?: number;
  phase?: number;
}

/** Line net = cost − discount (never below 0). Insurance can't exceed net. */
export function lineTotals(l: PlanLine) {
  const cost = Math.max(0, Number(l.estimated_cost) || 0);
  const discount = Math.min(cost, Math.max(0, Number(l.discount) || 0));
  const net = cost - discount;
  const insurance = Math.min(net, Math.max(0, Number(l.insurance_coverage) || 0));
  return { cost, discount, net, insurance, copay: net - insurance };
}

export function planTotals(lines: PlanLine[]) {
  return lines.reduce(
    (acc, l) => {
      const t = lineTotals(l);
      acc.cost += t.cost; acc.discount += t.discount; acc.net += t.net; acc.insurance += t.insurance; acc.copay += t.copay;
      return acc;
    },
    { cost: 0, discount: 0, net: 0, insurance: 0, copay: 0 },
  );
}

export function groupByPhase<T extends { phase?: number | null }>(lines: T[]): [number, T[]][] {
  const m = new Map<number, T[]>();
  lines.forEach((l) => {
    const p = l.phase || 1;
    m.set(p, [...(m.get(p) ?? []), l]);
  });
  return [...m.entries()].sort((a, b) => a[0] - b[0]);
}

// ---------- Plan pipeline ----------
export const PLAN_STATUSES = ["draft", "presented", "accepted", "in_progress", "completed", "declined"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export const PLAN_STATUS_LABEL: Record<PlanStatus, string> = {
  draft: "Draft", presented: "Presented", accepted: "Accepted", in_progress: "In Progress", completed: "Completed", declined: "Declined",
};

/** Maps legacy statuses ("planned", "active") into the pipeline. */
export function normalizePlanStatus(s: string | null | undefined): PlanStatus {
  const v = (s || "").toLowerCase();
  if (v === "planned" || v === "") return "draft";
  if (v === "active") return "in_progress";
  return (PLAN_STATUSES as readonly string[]).includes(v) ? (v as PlanStatus) : "draft";
}

// ---------- Consent merge tags ----------
export const MERGE_TAGS = ["{patient_name}", "{date}", "{procedure}", "{clinic_name}"] as const;

export function fillMergeTags(
  body: string,
  values: { patient_name?: string; date?: string; procedure?: string; clinic_name?: string },
): string {
  return body.replace(/\{(patient_name|date|procedure|clinic_name)\}/g, (match, key: keyof typeof values) => values[key] ?? match);
}

export const STANDARD_CONSENT_TEMPLATES: { title: string; category: string; content: string }[] = [
  {
    title: "Tooth Extraction Consent",
    category: "surgical",
    content:
      "I, {patient_name}, agree to have {procedure} carried out at {clinic_name} on {date}.\n\nThe dentist has explained the risks, which may include pain, swelling, bleeding, infection, dry socket, numbness of the lip, tongue or chin, and damage to nearby teeth. I have been told about other options, including leaving the tooth in place.\n\nI have been able to ask questions and I am satisfied with the answers.",
  },
  {
    title: "Dental Implant Consent",
    category: "surgical",
    content:
      "I, {patient_name}, agree to have {procedure} at {clinic_name} on {date}.\n\nI understand that an implant is placed into the jaw bone and needs time to heal before the final tooth is fitted. Risks include infection, implant failure, nerve injury, sinus problems and the need for further surgery. Success depends on good oral hygiene, not smoking and attending follow-up visits.",
  },
  {
    title: "Root Canal Treatment Consent",
    category: "endodontic",
    content:
      "I, {patient_name}, agree to {procedure} at {clinic_name} on {date}.\n\nI understand root canal treatment removes infected or inflamed nerve tissue from the tooth. Risks include instrument breakage, tooth fracture, ongoing pain, and the need for retreatment, surgery or extraction. A crown may be recommended afterwards to protect the tooth.",
  },
  {
    title: "General Anaesthesia / Sedation Consent",
    category: "anaesthesia",
    content:
      "I, {patient_name}, agree to receive sedation or general anaesthesia for {procedure} at {clinic_name} on {date}.\n\nI confirm I have followed the fasting instructions and have told the team about all medicines and health conditions. Risks include nausea, drowsiness, allergic reaction and, rarely, breathing or heart problems. I will have a responsible adult take me home.",
  },
];
