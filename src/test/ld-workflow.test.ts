import { describe, it, expect } from "vitest";
import { qcPassed, verdictAdvances, thermalWarnings, validateResin, capacityPct, remakeMetrics } from "@/lib/ld-workflow";

describe("phase 2 workflow rules", () => {
  it("QC passes only when all 5 points are ticked", () => {
    expect(qcPassed({ margins: true, contacts: true, occlusion: true, shade: true, finish: true })).toBe(true);
    expect(qcPassed({ margins: true, contacts: true, occlusion: true, shade: true, finish: false })).toBe(false);
  });
  it("only a Verified scan advances to design", () => {
    expect(verdictAdvances("Verified")).toBe(true);
    expect(verdictAdvances("Rescan")).toBe(false);
  });
  it("warns on translucency mismatch", () => {
    expect(thermalWarnings("speed", ["Zirconia UT"])).toHaveLength(1);
    expect(thermalWarnings("speed", ["Zirconia HT"])).toHaveLength(0);
  });
  it("rejects wrong wavelength or expired resin", () => {
    const today = new Date("2026-06-01");
    expect(validateResin(405, 385, "2027-01-01", today)).toHaveLength(1);
    expect(validateResin(405, 405, "2026-01-01", today)).toEqual(["Resin is expired"]);
    expect(validateResin(405, 405, "2027-01-01", today)).toEqual([]);
  });
  it("caps capacity at 100%", () => {
    expect(capacityPct(30, 20)).toBe(100);
    expect(capacityPct(5, 20)).toBe(25);
  });
  it("computes 90-day remake rate and free remake value", () => {
    const now = new Date("2026-06-01");
    const m = remakeMetrics([
      { id: "a", created_at: "2026-05-01", lab_fee: 50000 },
      { id: "b", created_at: "2026-05-10", lab_fee: 0, repeat_of_case_id: "a" },
      { id: "c", created_at: "2025-01-01", lab_fee: 10000 },
    ], 90, now);
    expect(m.rate).toBe(50);
    expect(m.freeCount).toBe(1);
    expect(m.freeValue).toBe(50000);
  });
});
