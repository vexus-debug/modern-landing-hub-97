import { describe, it, expect } from "vitest";
import { allowedActions, applyAction, queueStage, sortQueue, timeToMinutes, slotFor, buildSlots } from "./visit-flow";

describe("visit flow", () => {
  it("only a checked-in patient can be called", () => {
    expect(allowedActions("scheduled")).not.toContain("call");
    expect(allowedActions("arrived")).toContain("call");
  });

  it("a visit in the chair can only be completed", () => {
    expect(allowedActions("in-progress")).toEqual(["complete"]);
  });

  it("finished, cancelled and no-show visits have no actions", () => {
    expect(allowedActions("completed")).toEqual([]);
    expect(allowedActions("cancelled")).toEqual([]);
    expect(allowedActions("no-show")).toEqual([]);
  });

  it("checking in records the arrival time", () => {
    const now = new Date("2026-11-01T09:05:00Z");
    expect(applyAction("check_in", now)).toEqual({ status: "arrived", checked_in_at: "2026-11-01T09:05:00.000Z" });
  });

  it("checked-in patients land in the Waiting column", () => {
    expect(queueStage("arrived")).toBe("waiting");
    expect(queueStage("scheduled")).toBeNull();
  });

  it("urgent patients are seen first, then longest waiting", () => {
    const q = sortQueue([
      { id: "a", priority: "normal", checked_in_at: "2026-11-01T09:00:00Z" },
      { id: "b", priority: "urgent", checked_in_at: "2026-11-01T09:30:00Z" },
      { id: "c", priority: "normal", checked_in_at: "2026-11-01T08:50:00Z" },
    ]);
    expect(q.map((r) => r.id)).toEqual(["b", "c", "a"]);
  });

  it("reads both 12-hour and 24-hour times", () => {
    expect(timeToMinutes("12:30 PM")).toBe(750);
    expect(timeToMinutes("12:00 AM")).toBe(0);
    expect(timeToMinutes("14:15")).toBe(855);
  });

  it("places a 10:45 visit in the 10:30 row on a 30-minute grid", () => {
    expect(slotFor("10:45 AM", 30)).toBe("10:30 AM");
    expect(slotFor("10:45 AM", 15)).toBe("10:45 AM");
  });

  it("builds 15-minute slots", () => {
    expect(buildSlots(540, 600, 15)).toEqual(["09:00 AM", "09:15 AM", "09:30 AM", "09:45 AM"]);
  });
});
