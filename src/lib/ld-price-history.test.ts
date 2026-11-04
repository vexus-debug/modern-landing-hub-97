import { describe, it, expect } from "vitest";
import { priceOnDate, priceStatus, dayBefore } from "./ld-price-history";

const rows = [
  { work_type_id: "a", base_price: 50000, effective_from: "2020-01-01", effective_to: "2026-12-31" },
  { work_type_id: "a", base_price: 65000, effective_from: "2027-01-01", effective_to: null },
];

describe("standard price effective dates", () => {
  it("old cases keep the old price", () => {
    expect(priceOnDate(rows, "a", "2026-11-04")?.base_price).toBe(50000);
  });
  it("cases on/after the effective date get the new price", () => {
    expect(priceOnDate(rows, "a", "2027-01-01")?.base_price).toBe(65000);
  });
  it("future price shows as scheduled", () => {
    expect(priceStatus(rows[1], "2026-11-04")).toBe("scheduled");
  });
  it("closes previous price the day before", () => {
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
  });
});
