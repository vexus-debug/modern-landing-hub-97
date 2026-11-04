import { describe, it, expect } from "vitest";
import {
  resolveTierPrice, billableUnits, isExpiringSoon, isLowStock, resinWavelengthOk,
  partnerOnTimePct, partnerRemakeRate, vendorBalance, nextPickupStatus,
} from "@/lib/ld-phase3";

const today = new Date("2026-11-02T10:00:00");

describe("phase 3 rules", () => {
  it("tier price falls back to base when unset", () => {
    expect(resolveTierPrice(50000, { tier_a: 45000 }, "tier_a")).toBe(45000);
    expect(resolveTierPrice(50000, { tier_a: 45000 }, "dso")).toBe(50000);
  });
  it("minimum units apply to per-unit work", () => {
    expect(billableUnits(2, 3, true)).toBe(3);
    expect(billableUnits(5, 3, true)).toBe(5);
    expect(billableUnits(5, 3, false)).toBe(1);
  });
  it("expiring within 30 days", () => {
    expect(isExpiringSoon("2026-12-02", today)).toBe(true);
    expect(isExpiringSoon("2026-12-03", today)).toBe(false);
    expect(isExpiringSoon("2026-10-01", today)).toBe(true);
  });
  it("low stock at or below minimum", () => {
    expect(isLowStock(5, 5)).toBe(true);
    expect(isLowStock(6, 5)).toBe(false);
  });
  it("resin wavelength must match printer", () => {
    expect(resinWavelengthOk(405, 405)).toBe(true);
    expect(resinWavelengthOk(385, 405)).toBe(false);
  });
  it("partner 90-day on-time % and remake rate", () => {
    const rows = [
      { external_lab_id: "L", status: "returned", sent_date: null, expected_return_date: "2026-10-10", actual_return_date: "2026-10-09", resend_count: 0 },
      { external_lab_id: "L", status: "returned", sent_date: null, expected_return_date: "2026-10-10", actual_return_date: "2026-10-12", resend_count: 1 },
      { external_lab_id: "L", status: "returned", sent_date: null, expected_return_date: "2026-01-01", actual_return_date: "2026-01-05", resend_count: 0 },
      { external_lab_id: "L", status: "sent", sent_date: null, expected_return_date: null, actual_return_date: null, resend_count: 0 },
    ];
    expect(partnerOnTimePct(rows, "L", today)).toBe(50);
    expect(partnerRemakeRate(rows, "L")).toBe(25);
  });
  it("vendor balance is bills minus payments", () => {
    expect(vendorBalance([{ external_lab_id: "L", amount: 100000 }], [{ external_lab_id: "L", amount: 40000 }, { external_lab_id: "X", amount: 5 }], "L")).toBe(60000);
  });
  it("pickup flow", () => {
    expect(nextPickupStatus("requested")).toBe("assigned");
    expect(nextPickupStatus("collected")).toBeNull();
  });
});
