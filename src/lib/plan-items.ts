// Clinical note "Plan (P)" items, each with the dentist/staff handling it.
// Stored as plain text lines so old notes keep working: "• Scaling — by Dr. Ada"
export interface PlanItem { text: string; staff: string }

const SEP = " — by ";

export function serializePlanItems(items: PlanItem[]): string {
  return items
    .filter((i) => i.text.trim())
    .map((i) => `• ${i.text.trim()}${i.staff.trim() ? `${SEP}${i.staff.trim()}` : ""}`)
    .join("\n");
}

export function parsePlanItems(plan: string): PlanItem[] {
  return plan
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const line = l.replace(/^•\s*/, "");
      const at = line.lastIndexOf(SEP);
      return at >= 0 ? { text: line.slice(0, at), staff: line.slice(at + SEP.length) } : { text: line, staff: "" };
    });
}
