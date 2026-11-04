import { describe, it, expect } from "vitest";
import {
  teethFor, isValidFdiTooth, dentitionOf, toggleSurface, surfaceLabel,
  lineTotals, planTotals, groupByPhase, normalizePlanStatus, fillMergeTags,
} from "@/lib/clinical";

describe("FDI dentition", () => {
  it("adult chart has 32 teeth, pediatric has 20", () => {
    expect(teethFor("adult")).toHaveLength(32);
    expect(teethFor("pediatric")).toHaveLength(20);
  });
  it("pediatric teeth are 51–85", () => {
    expect(isValidFdiTooth(51)).toBe(true);
    expect(isValidFdiTooth(85)).toBe(true);
    expect(isValidFdiTooth(56)).toBe(false);
    expect(dentitionOf(64)).toBe("pediatric");
    expect(dentitionOf(36)).toBe("adult");
  });
});

describe("tooth surfaces", () => {
  it("multi-select keeps M-O-D-B-L-I order", () => {
    let s: string[] = [];
    s = toggleSurface(s, "D");
    s = toggleSurface(s, "M");
    s = toggleSurface(s, "O");
    expect(surfaceLabel(s)).toBe("MOD");
    expect(toggleSurface(s, "O")).toEqual(["M", "D"]);
  });
});

describe("plan totals", () => {
  it("copay = cost − discount − insurance", () => {
    expect(lineTotals({ estimated_cost: 100000, discount: 10000, insurance_coverage: 50000 }).copay).toBe(40000);
  });
  it("insurance cannot exceed the discounted price", () => {
    const t = lineTotals({ estimated_cost: 20000, discount: 5000, insurance_coverage: 30000 });
    expect(t.insurance).toBe(15000);
    expect(t.copay).toBe(0);
  });
  it("sums lines and groups phases", () => {
    const lines = [{ estimated_cost: 1000, phase: 2 }, { estimated_cost: 500, phase: 1 }, { estimated_cost: 250, phase: 2 }];
    expect(planTotals(lines).net).toBe(1750);
    expect(groupByPhase(lines).map(([p, l]) => [p, l.length])).toEqual([[1, 1], [2, 2]]);
  });
});

describe("plan status pipeline", () => {
  it("maps old statuses into the pipeline", () => {
    expect(normalizePlanStatus("planned")).toBe("draft");
    expect(normalizePlanStatus("active")).toBe("in_progress");
    expect(normalizePlanStatus("accepted")).toBe("accepted");
  });
});

describe("consent merge tags", () => {
  it("fills known tags and leaves unknown ones", () => {
    expect(fillMergeTags("{patient_name} - {procedure} at {clinic_name} on {date}", {
      patient_name: "Ada Obi", procedure: "Extraction", clinic_name: "Smile Co", date: "2026-11-01",
    })).toBe("Ada Obi - Extraction at Smile Co on 2026-11-01");
    expect(fillMergeTags("Hi {patient_name}", {})).toBe("Hi {patient_name}");
  });
});
