import { describe, it, expect } from "vitest";
import { resolveLabRole, showsLabFinances, benchQueue, unassignedCases } from "@/lib/ld-overview-role";

describe("lab home role", () => {
  it("admin wins over other roles", () => expect(resolveLabRole(["lab_technician", "admin"])).toBe("admin"));
  it("manager wins over technician", () => expect(resolveLabRole(["lab_technician", "lab_manager"])).toBe("lab_manager"));
  it("rider gets rider home", () => expect(resolveLabRole(["dispatch_rider"])).toBe("dispatch_rider"));
  it("clerk gets clerk home", () => expect(resolveLabRole(["lab_entry_clerk"])).toBe("lab_entry_clerk"));
  it("only admin sees money", () => {
    expect(showsLabFinances("admin")).toBe(true);
    for (const r of ["lab_manager", "lab_technician", "lab_entry_clerk", "dispatch_rider"] as const) expect(showsLabFinances(r)).toBe(false);
  });
});

describe("case queues", () => {
  const cases = [
    { id: "a", status: "pending", assigned_technician_id: "t1", is_urgent: false, due_date: "2026-11-01" },
    { id: "b", status: "pending", assigned_technician_id: "t1", is_urgent: true, due_date: "2026-11-09" },
    { id: "c", status: "delivered", assigned_technician_id: "t1", is_urgent: true },
    { id: "d", status: "pending", assigned_technician_id: null, is_urgent: false },
  ];
  it("bench shows my open cases, urgent first", () => expect(benchQueue(cases, "t1").map((c) => c.id)).toEqual(["b", "a"]));
  it("unassigned excludes delivered and assigned", () => expect(unassignedCases(cases).map((c) => c.id)).toEqual(["d"]));
});

import { isDispatchRiderOnly } from "@/lib/ld-overview-role";
describe("rider case board", () => {
  it("rider-only gets rider view", () => expect(isDispatchRiderOnly(["dispatch_rider"])).toBe(true));
  it("admin+rider keeps full view", () => expect(isDispatchRiderOnly(["dispatch_rider", "admin"])).toBe(false));
});
