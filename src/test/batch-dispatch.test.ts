import { describe, it, expect } from "vitest";
import { buildStops } from "@/components/lab-dashboard/RiderRouteManifestDialog";

describe("batch dispatch", () => {
  it("groups cases into one stop per clinic in first-seen order", () => {
    const stops = buildStops([
      { id: "1", case_number: "C1", client_id: "A", client: { clinic_name: "Alpha" } },
      { id: "2", case_number: "C2", client_id: "B", client: { clinic_name: "Beta" } },
      { id: "3", case_number: "C3", client_id: "A", client: { clinic_name: "Alpha" } },
    ]);
    expect(stops.map((s) => s.clinic)).toEqual(["Alpha", "Beta"]);
    expect(stops[0].packages).toBe(2);
    expect(stops[1].cases.map((c) => c.case_number)).toEqual(["C2"]);
  });
});
