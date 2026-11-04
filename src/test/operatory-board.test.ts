import { describe, it, expect } from "vitest";
import { buildChairBoard } from "@/lib/operatory-board";

const v = (id: string, chair: string, status: string, extra: Record<string, string> = {}) => ({
  id, patient_id: id, chair, status, appointment_time: "09:00 AM", ...extra,
});

describe("buildChairBoard", () => {
  it("shows the in-chair patient as current", () => {
    const [c] = buildChairBoard(["Chair 1"], [v("a", "Chair 1", "in-progress")]);
    expect(c.current?.id).toBe("a");
  });

  it("puts an urgent waiting patient next, ahead of earlier normal ones", () => {
    const [c] = buildChairBoard(["Chair 1"], [
      v("n", "Chair 1", "arrived", { priority: "normal", checked_in_at: "2026-01-01T08:00:00Z" }),
      v("u", "Chair 1", "arrived", { priority: "urgent", checked_in_at: "2026-01-01T09:00:00Z" }),
    ]);
    expect(c.next?.id).toBe("u");
  });

  it("falls back to the earliest booked appointment when nobody is waiting", () => {
    const [c] = buildChairBoard(["Chair 1"], [
      v("late", "Chair 1", "scheduled", { appointment_time: "02:00 PM" }),
      v("early", "Chair 1", "confirmed", { appointment_time: "10:00 AM" }),
    ]);
    expect(c.next?.id).toBe("early");
  });

  it("ignores visits in other chairs and finished visits", () => {
    const [c] = buildChairBoard(["Chair 1"], [v("x", "Chair 2", "in-progress"), v("y", "Chair 1", "completed")]);
    expect(c.current).toBeNull();
    expect(c.next).toBeNull();
  });
});
