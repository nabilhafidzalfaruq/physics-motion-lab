import { describe, expect, it } from "vitest";
import { analyzeDataset } from "../physics/measurements";
import { createSampleDataset, MOTION_PRESETS } from "./sampleDatasets";

const intervals = (kind: Parameters<typeof createSampleDataset>[0]) => {
  const x = createSampleDataset(kind).samples.map((s) => s.positionMeters!);
  return x.slice(1).map((value, i) => value - x[i]);
};

describe("Data Simulasi", () => {
  it("selalu bersumber simulasi, berlabel jelas, dan tanpa koordinat piksel", () => {
    for (const { kind } of MOTION_PRESETS) {
      const data = createSampleDataset(kind);
      expect(data.source).toBe("simulation");
      expect(data.label).toContain("Data Simulasi");
      expect(data.samples).toHaveLength(31);
      expect(data.samples.every((s) => s.xPixel === undefined)).toBe(true);
    }
  });

  it("gerak konstan: perpindahan tiap selang sama besar", () => {
    for (const dx of intervals("constant")) expect(dx).toBeCloseTo(0.04, 3);
  });

  it("gerak dipercepat: selang makin lebar", () => {
    const dx = intervals("accelerating");
    expect(dx.every((v, i) => i === 0 || v > dx[i - 1])).toBe(true);
  });

  it("gerak diperlambat: selang makin rapat dan benda tidak berbalik arah", () => {
    const dx = intervals("decelerating");
    expect(dx.every((v, i) => v > 0 && (i === 0 || v < dx[i - 1]))).toBe(true);
  });
});

describe("ringkasan tiap Data Simulasi", () => {
  // dihitung dengan tangan dari rumus gerak (durasi 3 s)
  it.each([
    ["constant", 1.2, 1.2, 0.4, 0],
    ["accelerating", 1.2, 1.2, 0.4, 0.2],
    ["decelerating", 1.2, 1.2, 0.4, -0.2],
    ["round-trip", 0, 0.9, 0, -0.4],
  ] as const)("%s", (kind, dx, distance, velocity, acceleration) => {
    const s = analyzeDataset(createSampleDataset(kind)).summary!;
    expect(s.duration).toBeCloseTo(3);
    expect(s.displacement).toBeCloseTo(dx, 4);
    expect(s.distance).toBeCloseTo(distance, 4);
    expect(s.averageVelocity).toBeCloseTo(velocity, 4);
    expect(s.averageAcceleration).toBeCloseTo(acceleration, 4);
  });

  it("berhenti sebentar: kecepatan nol hanya antara 1 s dan 2 s", () => {
    const { velocities, summary } = analyzeDataset(createSampleDataset("stop-and-go"));
    const stopped = velocities.filter((v) => Math.abs(v.v) < 1e-9);
    expect(stopped).toHaveLength(10);
    expect(stopped.every((v) => v.t > 1 && v.t < 2)).toBe(true);
    expect(summary!.displacement).toBeCloseTo(0.8);
  });
});
