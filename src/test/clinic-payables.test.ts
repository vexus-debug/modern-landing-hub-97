import { describe, it, expect } from "vitest";
import { labBalances, supplierBalances, readCourier, writeCourier, LAB_PAYMENT_CATEGORY, SUPPLIER_PAYMENT_CATEGORY } from "@/lib/clinic-payables";
import { parsePlanItems, serializePlanItems } from "@/lib/plan-items";

describe("clinic payables", () => {
  it("outstanding to a lab = registered lab work minus payments to that lab", () => {
    const rows = labBalances(
      [
        { lab_name: "Smile Lab", status: "completed", lab_order_items: [{ total_price: 50000 }, { total_price: 20000 }] },
        { lab_name: "smile lab ", status: "sent", lab_order_items: [{ total_price: 30000 }] },
      ],
      [{ vendor: "Smile Lab", amount: 40000, category: LAB_PAYMENT_CATEGORY }, { vendor: "Smile Lab", amount: 999, category: "Rent" }],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ billed: 100000, paid: 40000, outstanding: 60000, orders: 2, delivered: 1 });
  });

  it("owed to suppliers counts ordered/received POs only, minus supplier payments", () => {
    const [s] = supplierBalances(
      [{ id: "a", name: "DentSupply" }],
      [
        { supplier_id: "a", status: "received", total_amount: 80000 },
        { supplier_id: "a", status: "draft", total_amount: 50000 },
      ],
      [{ vendor: "dentsupply", amount: 30000, category: SUPPLIER_PAYMENT_CATEGORY }],
    );
    expect(s.outstanding).toBe(50000);
  });

  it("courier details round-trip through lab order notes", () => {
    const notes = writeCourier("Shade A2", { name: "Musa", phone: "0803", ref: "TRK1", status: "In transit", date: "2026-11-03" });
    expect(notes.startsWith("Shade A2")).toBe(true);
    expect(readCourier(notes)).toEqual({ name: "Musa", phone: "0803", ref: "TRK1", status: "In transit", date: "2026-11-03" });
  });
});

describe("clinical note plan items", () => {
  it("keeps who handles each plan item", () => {
    const text = serializePlanItems([{ text: "Scaling", staff: "Dr. Ada" }, { text: "Crown #36", staff: "" }]);
    expect(parsePlanItems(text)).toEqual([{ text: "Scaling", staff: "Dr. Ada" }, { text: "Crown #36", staff: "" }]);
  });
});
