export type UpdateCategory = "feature" | "bug_fix" | "improvement" | "ui_ux" | "security";

export interface DashboardUpdate {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  category: UpdateCategory;
  /** Plain-language bullet points of what changed */
  items: string[];
}

export const CATEGORY_LABELS: Record<UpdateCategory, string> = {
  feature: "New Feature",
  bug_fix: "Bug Fix",
  improvement: "Improvement",
  ui_ux: "Design",
  security: "Security",
};

/** Newest first */
export function sortUpdates(list: DashboardUpdate[]): DashboardUpdate[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}
