import { describe, it, expect } from "vitest";
import { estimateTotal, discountAsPercent, installmentAmount, planSchedule, planProgress, claimStats, CLAIM_NEXT } from "./phase3-billing";

const items = [{ description: "Crown", unit_price: 50000, quantity: 2 }];

describe("phase 3 billing rules", () => {
  it("applies percent discount to estimate", () => expect(estimateTotal(items, "percent", 10)).toBe(90000));
  it("caps fixed discount at subtotal", () => expect(estimateTotal(items, "fixed", 999999)).toBe(0));
  it("converts fixed discount to percent for invoice", () => expect(discountAsPercent(items, "fixed", 25000)).toBe(25));
  it("splits balance after deposit into installments", () => expect(installmentAmount(100000, 40000, 3)).toBe(20000));
  it("schedules monthly installments", () => expect(planSchedule("2026-01-15", "monthly", 2)).toEqual(["2026-02-15", "2026-03-15"]));
  it("schedules biweekly installments", () => expect(planSchedule("2026-01-01", "biweekly", 1)).toEqual(["2026-01-15"]));
  it("tracks next due date and remaining", () => {
    const p = planProgress({ total_amount: 100000, deposit: 40000, installments: 3, frequency: "weekly", paid_amount: 20000, start_date: "2026-01-01" });
    expect(p.remaining).toBe(40000);
    expect(p.nextDue).toBe("2026-01-15");
  });
  it("computes rejection rate from decided claims", () => {
    const s = claimStats([
      { status: "submitted", claimed_amount: 10, approved_amount: 0 },
      { status: "rejected", claimed_amount: 10, approved_amount: 0 },
      { status: "settled", claimed_amount: 10, approved_amount: 8 },
    ]);
    expect(s.rejectionRate).toBe(50);
    expect(s.settled).toBe(8);
  });
  it("settled claims cannot change status", () => expect(CLAIM_NEXT.settled).toEqual([]));
});
