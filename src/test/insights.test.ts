import { describe, it, expect } from "vitest";
import { chairHeatmap, noShowTrend, materialSpend, profitMargin, procedureMargins, recipeDeductions, presetRange } from "@/lib/insights";

describe("insights", () => {
  it("heatmap counts non-cancelled bookings per chair hour", () => {
    const g = chairHeatmap([
      { appointment_date: "2026-11-01", appointment_time: "09:30", chair: "Chair 1", status: "completed", staff_id: null, treatment_id: null },
      { appointment_date: "2026-11-01", appointment_time: "09:00", chair: "Chair 1", status: "cancelled", staff_id: null, treatment_id: null },
    ], ["Chair 1"]);
    expect(g["Chair 1"][9]).toBe(1);
  });
  it("no-show rate includes cancellations", () => {
    const base = { appointment_time: "10:00", chair: "Chair 1", staff_id: null, treatment_id: null };
    const t = noShowTrend([
      { ...base, appointment_date: "2026-10-02", status: "completed" },
      { ...base, appointment_date: "2026-10-03", status: "no-show" },
      { ...base, appointment_date: "2026-10-04", status: "cancelled" },
      { ...base, appointment_date: "2026-10-05", status: "completed" },
    ]);
    expect(t[0].rate).toBe(50);
  });
  it("material spend counts only use and waste", () => {
    expect(materialSpend([
      { inventory_id: "a", change_type: "use", quantity_change: -2, created_at: "2026-11-01" },
      { inventory_id: "a", change_type: "restock", quantity_change: 10, created_at: "2026-11-01" },
      { inventory_id: "a", change_type: "waste", quantity_change: -1, created_at: "2026-11-01" },
    ], { a: 500 })).toBe(1500);
  });
  it("procedure margin is fee minus material cost", () => {
    const [m] = procedureMargins([{ name: "Filling", price: 20000 }], { Filling: 5000 });
    expect(m.profit).toBe(15000);
    expect(m.margin).toBe(75);
    expect(profitMargin(0, 100)).toBe(0);
  });
  it("recipe deductions use the recipe quantities", () => {
    expect(recipeDeductions([{ treatment_name: "Scaling", inventory_id: "x", quantity_required: 3 }], "Scaling")).toEqual([{ inventoryId: "x", qty: 3 }]);
  });
  it("year to date starts on 1 January", () => {
    expect(presetRange("ytd", new Date(2026, 10, 2)).from).toEqual(new Date(2026, 0, 1));
  });
});
