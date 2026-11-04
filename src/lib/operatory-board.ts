import { normalizeStatus, sortQueue, timeToMinutes } from "@/lib/visit-flow";

export interface BoardVisit {
  id: string;
  patient_id: string;
  chair: string | null;
  status: string;
  priority?: string | null;
  appointment_time: string;
  checked_in_at?: string | null;
  started_at?: string | null;
}

export interface ChairCard<V extends BoardVisit> {
  chair: string;
  current: V | null;
  next: V | null;
}

/**
 * One card per chair: who is in the chair now (in-progress) and who is up next.
 * "Next" prefers patients already waiting or called for that chair (urgent first),
 * then the earliest still-booked appointment.
 */
export function buildChairBoard<V extends BoardVisit>(chairs: string[], visits: V[]): ChairCard<V>[] {
  return chairs.map((chair) => {
    const here = visits.filter((v) => v.chair === chair);
    const current = here.find((v) => normalizeStatus(v.status) === "in-progress") ?? null;
    const queued = sortQueue(here.filter((v) => ["arrived", "called"].includes(normalizeStatus(v.status))));
    const booked = here
      .filter((v) => ["scheduled", "confirmed"].includes(normalizeStatus(v.status)))
      .sort((a, b) => (timeToMinutes(a.appointment_time) ?? 0) - (timeToMinutes(b.appointment_time) ?? 0));
    return { chair, current, next: queued[0] ?? booked[0] ?? null };
  });
}
