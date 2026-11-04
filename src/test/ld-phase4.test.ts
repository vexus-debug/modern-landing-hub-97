import { describe, it, expect } from "vitest";
import { agingBucket, allocateOldestFirst, nextRecurringDate, isRecurringDue, calibrationStatus, isCreditStopped, impressionScorecard } from "@/lib/ld-phase4";

const today = new Date("2026-11-02T10:00:00");

describe("phase 4 rules", () => {
  it("aging buckets by days past due", () => {
    expect(agingBucket("2026-11-10", "2026-10-10", today)).toBe("not_due");
    expect(agingBucket("2026-10-20", "2026-09-20", today)).toBe("1_30");
    expect(agingBucket("2026-09-20", "2026-08-20", today)).toBe("31_60");
    expect(agingBucket("2026-08-20", "2026-07-20", today)).toBe("61_90");
    expect(agingBucket("2026-07-01", "2026-06-01", today)).toBe("90_plus");
  });
  it("credits pay oldest invoice first", () => {
    const r = allocateOldestFirst(15000, [
      { id: "new", invoice_date: "2026-10-01", total_amount: 10000, amount_paid: 0 },
      { id: "old", invoice_date: "2026-09-01", total_amount: 10000, amount_paid: 0 },
    ]);
    expect(r.applied).toEqual([{ invoiceId: "old", amount: 10000 }, { invoiceId: "new", amount: 5000 }]);
    expect(r.remaining).toBe(0);
  });
  it("leftover credit stays unapplied", () => {
    const r = allocateOldestFirst(12000, [{ id: "a", invoice_date: "2026-09-01", total_amount: 10000, amount_paid: 0 }]);
    expect(r.remaining).toBe(2000);
  });
  it("recurring next date and due", () => {
    expect(nextRecurringDate("2026-11-02", "bi-weekly").toISOString().slice(0, 10)).toBe("2026-11-16");
    expect(isRecurringDue({ is_active: true, next_due_date: "2026-11-02" }, today)).toBe(true);
    expect(isRecurringDue({ is_active: false, next_due_date: "2026-11-01" }, today)).toBe(false);
  });
  it("calibration due within 14 days", () => {
    expect(calibrationStatus("2026-10-01", 40, today).status).toBe("due_soon");
    expect(calibrationStatus("2026-09-01", 30, today).status).toBe("overdue");
    expect(calibrationStatus("2026-10-30", 90, today).status).toBe("ok");
  });
  it("credit stop", () => {
    expect(isCreditStopped(600000, 500000, false)).toBe(true);
    expect(isCreditStopped(600000, 0, false)).toBe(false);
    expect(isCreditStopped(0, 0, true)).toBe(true);
  });
  it("impression error rate per doctor", () => {
    const s = impressionScorecard([
      { doctor: "Dr A", verdict: "Verified" }, { doctor: "Dr A", verdict: "Rescan" },
      { doctor: "Dr B", verdict: "Verified" },
    ]);
    expect(s[0]).toMatchObject({ doctor: "Dr A", errorRate: 50, rescan: 1 });
  });
});
