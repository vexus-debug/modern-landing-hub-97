export type OverviewRole = "admin" | "dentist" | "receptionist" | "assistant" | "accountant";

export const OVERVIEW_ROLE_LABELS: Record<OverviewRole, string> = {
  admin: "Practice owner",
  dentist: "Dentist",
  receptionist: "Front desk",
  assistant: "Assistant / Hygienist",
  accountant: "Accounts",
};

/** Picks which overview a user sees. Order matters: the most senior role wins. */
export function resolveOverviewRole(roles: string[]): OverviewRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("dentist") || roles.includes("associate_dentist")) return "dentist";
  if (roles.includes("receptionist")) return "receptionist";
  if (roles.includes("hygienist") || roles.includes("assistant")) return "assistant";
  if (roles.includes("accountant")) return "accountant";
  return "receptionist";
}

/** Roles whose overview shows clinic-wide money and long-term charts. */
export function showsClinicFinances(role: OverviewRole): boolean {
  return role === "admin" || role === "accountant";
}
