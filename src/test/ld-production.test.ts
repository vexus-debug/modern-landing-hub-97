import { describe, it, expect } from "vitest";
import { canMove, isValidOverrideReason, statusForStage, computeKpis, casesWithLot, nextStage } from "@/lib/ld-production";

describe("lab production rules", () => {
  it("blocks Ready to Ship without passed QC (overridable)", () => {
    const r = canMove({ production_stage: "qc", qc_passed: false }, "ready_to_ship");
    expect(r).toEqual({ ok: false, reason: expect.any(String), overridable: true });
  });
  it("allows Ready to Ship when QC passed", () => {
    expect(canMove({ production_stage: "qc", qc_passed: true }, "ready_to_ship").ok).toBe(true);
  });
  it("blocks Delivered without QC", () => {
    expect(canMove({ production_stage: "ready_to_ship", qc_passed: false }, "delivered").ok).toBe(false);
  });
  it("cannot advance a held case", () => {
    expect(canMove({ production_stage: "on_hold", qc_passed: true }, "design").ok).toBe(false);
  });
  it("override reason needs at least 5 characters", () => {
    expect(isValidOverrideReason("abcd")).toBe(false);
    expect(isValidOverrideReason("abcde")).toBe(true);
  });
  it("keeps existing status values", () => {
    expect(statusForStage("ceramics", "pending")).toBe("in-progress");
    expect(statusForStage("ready_to_ship", "in-progress")).toBe("ready");
    expect(statusForStage("delivered", "ready")).toBe("delivered");
    expect(statusForStage("on_hold", "in-progress")).toBe("in-progress");
  });
  it("next stage after QC is Ready to Ship", () => {
    expect(nextStage("qc")).toBe("ready_to_ship");
  });
  it("counts late + rush without double counting", () => {
    const now = new Date("2026-11-02T12:00:00");
    const k = computeKpis([
      { id: "a", production_stage: "design", due_date: "2026-10-30", is_urgent: true },
      { id: "b", production_stage: "milling", due_date: "2026-11-10", is_urgent: true },
      { id: "c", production_stage: "on_hold", due_date: "2026-11-02" },
    ], now);
    expect(k.lateAndRush).toBe(2);
    expect(k.onHold).toBe(1);
    expect(k.dueToday).toBe(1);
    expect(k.inProduction).toBe(2);
  });
  it("finds cases by material lot", () => {
    expect(casesWithLot([{ id: "x", material_lots: ["LOT-77"] }, { id: "y", material_lots: [] }], "lot-77").length).toBe(1);
  });
});

import { addWorkingDays as _awd } from "@/lib/ld-production";
describe("addWorkingDays", () => {
  it("skips weekends: Fri + 1 working day = Mon", () => { expect(_awd("2026-10-30", 1)).toBe("2026-11-02"); });
  it("Mon + 5 working days = next Mon", () => { expect(_awd("2026-11-02", 5)).toBe("2026-11-09"); });
});
