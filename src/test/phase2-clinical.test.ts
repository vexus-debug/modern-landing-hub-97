import { describe, it, expect } from "vitest";
import {
  teethFor, surfacesFor, formatSurfaces, planTotals, lineCopay, normalizePlanStatus, fillMergeTags, groupByPhase,
} from "@/lib/phase2-clinical";

describe("FDI dentition", () => {
  it("adult chart has 32 teeth", () => {
    const t = teethFor("adult");
    expect(t.upper.length + t.lower.length).toBe(32);
  });
  it("pediatric chart has 20 primary teeth (51-85)", () => {
    const t = teethFor("pediatric");
    const all = [...t.upper, ...t.lower];
    expect(all.length).toBe(20);
    expect(all.every((x) => x >= 51 && x <= 85)).toBe(true);
  });
});

describe("surfaces", () => {
  it("anterior teeth use Incisal, not Occlusal", () => {
    const codes = surfacesFor(11).map((s) => s.code);
    expect(codes).toContain("I");
    expect(codes).not.toContain("O");
  });
  it("posterior teeth use Occlusal, not Incisal", () => {
    const codes = surfacesFor(36).map((s) => s.code);
    expect(codes).toContain("O");
    expect(codes).not.toContain("I");
  });
  it("formats surfaces in MODBLI order", () => {
    expect(formatSurfaces(["D", "O", "M"])).toBe("MOD");
  });
});

describe("treatment plan totals", () => {
  it("copay = fee - discount - insurance", () => {
    expect(lineCopay({ estimated_cost: 50000, discount: 5000, insurance_coverage: 20000 })).toBe(25000);
  });
  it("copay never goes below zero", () => {
    expect(lineCopay({ estimated_cost: 10000, discount: 5000, insurance_coverage: 9000 })).toBe(0);
  });
  it("sums across lines", () => {
    const t = planTotals([
      { estimated_cost: 10000, discount: 1000 },
      { estimated_cost: 20000, insurance_coverage: 5000 },
    ]);
    expect(t).toEqual({ fees: 30000, discount: 1000, insurance: 5000, copay: 24000 });
  });
  it("groups lines by phase with default phase 1", () => {
    const g = groupByPhase([{ estimated_cost: 1, phase: 2 }, { estimated_cost: 1 }]);
    expect(g.map(([p]) => p)).toEqual([1, 2]);
  });
  it("maps legacy statuses onto the pipeline", () => {
    expect(normalizePlanStatus("planned")).toBe("draft");
    expect(normalizePlanStatus("active")).toBe("in_progress");
  });
});

describe("consent merge tags", () => {
  it("fills all four tags", () => {
    expect(
      fillMergeTags("{patient_name}|{date}|{procedure}|{clinic_name}", {
        patient_name: "Ada", date: "2026-11-01", procedure: "Extraction", clinic_name: "Smile",
      }),
    ).toBe("Ada|2026-11-01|Extraction|Smile");
  });
  it("leaves unknown tags untouched when no value", () => {
    expect(fillMergeTags("Hi {patient_name}", {})).toBe("Hi {patient_name}");
  });
});

import { labStage, statementRows } from "@/lib/phase2-clinical";

describe("patient lab lifecycle", () => {
  it("maps lab statuses to Ordered / In Production / Received / Fitted", () => {
    expect(labStage("pending")).toBe("ordered");
    expect(labStage("in-progress")).toBe("in_production");
    expect(labStage("ready")).toBe("received");
    expect(labStage("delivered")).toBe("fitted");
    expect(labStage("cancelled")).toBe("cancelled");
  });
});

describe("account statement", () => {
  it("keeps a running balance oldest first", () => {
    const rows = statementRows([
      { invoice_date: "2026-02-01", total_amount: 5000, amount_paid: 0 },
      { invoice_date: "2026-01-01", total_amount: 10000, amount_paid: 4000 },
    ]);
    expect(rows.map((r) => r.balance)).toEqual([6000, 11000]);
  });
});

import { nextVisitDate, labProductionStep, maxPayable } from "@/lib/phase2-clinical";

describe("next visit recommendation", () => {
  it("2 weeks adds 14 days", () => {
    expect(nextVisitDate("2w", new Date(2026, 0, 10)).getDate()).toBe(24);
  });
  it("6 months moves the month forward by 6", () => {
    const d = nextVisitDate("6m", new Date(2026, 0, 10));
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 6, 10]);
  });
});

describe("lab production stepper", () => {
  it("maps statuses onto Impression → Delivered", () => {
    expect(labProductionStep("pending")).toBe(0);
    expect(labProductionStep("in-progress")).toBe(2);
    expect(labProductionStep("ready")).toBe(4);
    expect(labProductionStep("delivered")).toBe(5);
    expect(labProductionStep("cancelled")).toBe(-1);
  });
});

describe("record payment", () => {
  it("cannot pay more than the unpaid balance", () => {
    expect(maxPayable(50000, 20000)).toBe(30000);
    expect(maxPayable(10000, 12000)).toBe(0);
  });
});
