// Shared tooth status keys for dental_chart_entries.status.
// Both the Dental Charts page and the patient Dental Chart tab store and read these lowercase keys.
export const DENTAL_STATUSES = [
  { value: "healthy", label: "Healthy" },
  { value: "cavity", label: "Decayed" },
  { value: "filling", label: "Treated" },
  { value: "extraction", label: "Missing" },
  { value: "crown", label: "Crowned" },
  { value: "impacted", label: "Impacted" },
  { value: "rotated", label: "Rotated" },
  { value: "fractured", label: "Fractured" },
  { value: "sensitive", label: "Sensitive" },
  { value: "bridge", label: "Bridge" },
  { value: "veneer", label: "Veneer" },
  { value: "root_canal", label: "Root Canal" },
  { value: "implant", label: "Implant" },
  { value: "erupting", label: "Erupting" },
  { value: "other", label: "Other" },
] as const;

export type DentalStatus = (typeof DENTAL_STATUSES)[number]["value"];

const KNOWN = new Set<string>(DENTAL_STATUSES.map((s) => s.value));

// Legacy / alternate spellings saved by older versions of either view.
const ALIASES: Record<string, DentalStatus> = {
  decayed: "cavity",
  treated: "filling",
  missing: "extraction",
  crowned: "crown",
  bridged: "bridge",
  rootcanal: "root_canal",
  "root canal": "root_canal",
  "root-canal": "root_canal",
};

/** Maps any stored status to its shared key. Unknown values (custom labels) are returned trimmed, unchanged. */
export function normalizeDentalStatus(status: string | null | undefined): string {
  if (!status) return "healthy";
  const raw = status.trim();
  const key = raw.toLowerCase();
  if (KNOWN.has(key)) return key;
  if (ALIASES[key]) return ALIASES[key];
  return raw;
}

export function isKnownDentalStatus(status: string): status is DentalStatus {
  return KNOWN.has(status);
}

export function dentalStatusLabel(status: string | null | undefined): string {
  const n = normalizeDentalStatus(status);
  return DENTAL_STATUSES.find((s) => s.value === n)?.label ?? n;
}
