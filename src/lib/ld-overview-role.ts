export type LabOverviewRole = "admin" | "lab_manager" | "lab_technician" | "lab_entry_clerk" | "dispatch_rider";

export const LAB_ROLE_LABELS: Record<LabOverviewRole, string> = {
  admin: "Owner / Admin",
  lab_manager: "Lab Manager",
  lab_technician: "Lab Technician",
  lab_entry_clerk: "Entry Clerk",
  dispatch_rider: "Dispatch Rider",
};

/** Picks which lab home a user sees. Most senior role wins. */
export function resolveLabRole(roles: string[]): LabOverviewRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("lab_manager")) return "lab_manager";
  if (roles.includes("lab_technician")) return "lab_technician";
  if (roles.includes("lab_entry_clerk")) return "lab_entry_clerk";
  if (roles.includes("dispatch_rider")) return "dispatch_rider";
  return "lab_technician";
}

/** Only the owner/admin sees lab money (revenue, collections, outstanding). */
export function showsLabFinances(role: LabOverviewRole): boolean {
  return role === "admin";
}

/** Rider without a senior role: sees the Case Board without money, edit or delete. */
export function isDispatchRiderOnly(roles: string[]): boolean {
  return roles.includes("dispatch_rider") && !["admin", "lab_manager", "lab_technician", "lab_entry_clerk"].some((r) => roles.includes(r));
}

const OPEN = (c: any) => c.status !== "delivered";

/** Open cases assigned to one technician, most urgent / soonest due first. */
export function benchQueue(cases: any[], staffId: string | undefined) {
  if (!staffId) return [];
  return cases
    .filter((c) => OPEN(c) && c.assigned_technician_id === staffId)
    .sort((a, b) => Number(b.is_urgent) - Number(a.is_urgent) || dueTime(a) - dueTime(b));
}

/** Open cases nobody has been assigned to yet. */
export function unassignedCases(cases: any[]) {
  return cases.filter((c) => OPEN(c) && !c.assigned_technician_id);
}

function dueTime(c: any) {
  return c.due_date ? new Date(c.due_date).getTime() : Number.MAX_SAFE_INTEGER;
}
