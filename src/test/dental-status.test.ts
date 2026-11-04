import { describe, it, expect } from "vitest";
import { normalizeDentalStatus, dentalStatusLabel } from "@/lib/dental-status";

describe("normalizeDentalStatus", () => {
  it("maps tab-style labels to shared keys", () => {
    expect(normalizeDentalStatus("Decayed")).toBe("cavity");
    expect(normalizeDentalStatus("Missing")).toBe("extraction");
    expect(normalizeDentalStatus("RootCanal")).toBe("root_canal");
    expect(normalizeDentalStatus("Bridged")).toBe("bridge");
  });
  it("keeps page-style keys", () => {
    expect(normalizeDentalStatus("crown")).toBe("crown");
  });
  it("keeps custom labels and defaults empty to healthy", () => {
    expect(normalizeDentalStatus("Chipped edge")).toBe("Chipped edge");
    expect(normalizeDentalStatus(null)).toBe("healthy");
  });
  it("labels shared keys", () => {
    expect(dentalStatusLabel("cavity")).toBe("Decayed");
  });
});
