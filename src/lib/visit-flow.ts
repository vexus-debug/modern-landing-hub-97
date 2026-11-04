/**
 * Single source of truth for how a patient visit moves through the clinic:
 * booked -> confirmed -> arrived (checked in) -> called -> in chair -> done.
 * Used by Appointments, the Waiting List and the dashboard chair board.
 */
export const APPOINTMENT_STATUSES = [
  "scheduled",
  "confirmed",
  "arrived",
  "called",
  "in-progress",
  "completed",
  "cancelled",
  "no-show",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Scheduled",
  confirmed: "Confirmed",
  arrived: "Waiting",
  called: "Called",
  "in-progress": "In chair",
  completed: "Completed",
  cancelled: "Cancelled",
  "no-show": "No-show",
};

/** Semantic-token badge styles (no hard-coded colours). */
export const STATUS_STYLES: Record<AppointmentStatus, string> = {
  scheduled: "bg-muted text-muted-foreground border-border",
  confirmed: "bg-primary/10 text-primary border-primary/30",
  arrived: "bg-accent text-accent-foreground border-accent-foreground/20",
  called: "bg-secondary/15 text-secondary border-secondary/40",
  "in-progress": "bg-secondary text-secondary-foreground border-secondary",
  completed: "bg-primary/5 text-primary/70 border-primary/20",
  cancelled: "bg-destructive/10 text-destructive border-destructive/30 line-through",
  "no-show": "bg-destructive/15 text-destructive border-destructive/40",
};

export const PRIORITIES = ["low", "normal", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

export function normalizeStatus(s: string | null | undefined): AppointmentStatus {
  const v = (s ?? "").toLowerCase().replace("_", "-");
  return (APPOINTMENT_STATUSES as readonly string[]).includes(v) ? (v as AppointmentStatus) : "scheduled";
}

export type VisitAction = "confirm" | "check_in" | "call" | "start" | "complete" | "no_show" | "cancel";

/** Which buttons staff may press for an appointment in a given status. */
export function allowedActions(status: string): VisitAction[] {
  switch (normalizeStatus(status)) {
    case "scheduled":
      return ["confirm", "check_in", "no_show", "cancel"];
    case "confirmed":
      return ["check_in", "no_show", "cancel"];
    case "arrived":
      return ["call", "start", "cancel"];
    case "called":
      return ["start", "cancel"];
    case "in-progress":
      return ["complete"];
    default:
      return [];
  }
}

/** The status and timestamp field written when an action is taken. */
export function applyAction(action: VisitAction, now: Date = new Date()): Record<string, string> {
  const iso = now.toISOString();
  switch (action) {
    case "confirm":
      return { status: "confirmed" };
    case "check_in":
      return { status: "arrived", checked_in_at: iso };
    case "call":
      return { status: "called", called_at: iso };
    case "start":
      return { status: "in-progress", started_at: iso };
    case "complete":
      return { status: "completed", completed_at: iso };
    case "no_show":
      return { status: "no-show" };
    case "cancel":
      return { status: "cancelled" };
  }
}

export type QueueStage = "waiting" | "called" | "in_progress" | "completed";

export function queueStage(status: string): QueueStage | null {
  switch (normalizeStatus(status)) {
    case "arrived":
      return "waiting";
    case "called":
      return "called";
    case "in-progress":
      return "in_progress";
    case "completed":
      return "completed";
    default:
      return null;
  }
}

/** Urgent patients first, then whoever has waited longest. */
export function sortQueue<T extends { priority?: string | null; checked_in_at?: string | null }>(rows: T[]): T[] {
  const rank = (p?: string | null) => (p === "urgent" ? 0 : p === "low" ? 2 : 1);
  return [...rows].sort((a, b) => {
    const r = rank(a.priority) - rank(b.priority);
    if (r !== 0) return r;
    return (a.checked_in_at ?? "").localeCompare(b.checked_in_at ?? "");
  });
}

/** "09:30 AM" or "14:15" -> minutes since midnight. Returns null when unparseable. */
export function timeToMinutes(t: string | null | undefined): number | null {
  if (!t) return null;
  const m = t.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const ap = m[3]?.toUpperCase();
  if (ap === "PM" && h !== 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return h * 60 + min;
}

export function minutesToLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ap}`;
}

/** Slot labels between two times (minutes) at a given step. */
export function buildSlots(startMin: number, endMin: number, step: 15 | 30): string[] {
  const out: string[] = [];
  for (let t = startMin; t < endMin; t += step) out.push(minutesToLabel(t));
  return out;
}

/** Which slot row an appointment belongs to (rounds down to the step). */
export function slotFor(time: string, step: 15 | 30): string | null {
  const m = timeToMinutes(time);
  if (m == null) return null;
  return minutesToLabel(m - (m % step));
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
/** Monday-first display order of day_of_week values (0 = Sunday). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
