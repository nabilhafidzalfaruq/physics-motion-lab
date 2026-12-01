import { describe, expect, it } from "vitest";
import { createSampleDataset } from "../data/sampleDatasets";
import type { MotionDataset, MotionSample } from "../../types/motion";
import { createCalibration, pixelsToMeters } from "./calibration";
import { analyzeDataset, elapsedSeconds, smoothCenteredMovingAverage, timeIntervals } from "./measurements";

const sample = (t: number, extra: Partial<MotionSample>): MotionSample => ({
  timestampMs: t * 1000,
  elapsedSeconds: t,
  ...extra,
});

const camera = (samples: MotionSample[], extra: Partial<MotionDataset> = {}): MotionDataset => ({
  source: "camera",
  label: "uji",
  samples,
  createdAt: "2026-01-01T00:00:00Z",
  ...extra,
});

describe("kalibrasi piksel ke meter", () => {
  it("skala = panjang nyata / panjang piksel", () => {
    const c = createCalibration(200, 0.5)!;
    expect(c.metersPerPixel).toBeCloseTo(0.0025);
    expect(pixelsToMeters(320, c)).toBeCloseTo(0.8);
  });

  it.each([
    [0, 1],
    [100, 0],
    [-5, 1],
    [NaN, 1],
    [100, Infinity],
  ])("menolak masukan (%s px, %s m)", (px, m) => {
    expect(createCalibration(px, m)).toBeNull();
  });

  it("tanpa kalibrasi tidak ada nilai meter", () => {
    expect(pixelsToMeters(100)).toBeNull();
  });
});

describe("selang waktu", () => {
  it("memakai timestamp aktual yang tidak seragam", () => {
    expect(elapsedSeconds(5250, 5000)).toBe(0.25);
    const intervals = timeIntervals([0, 0.03, 0.1, 0.12]);
    [0.03, 0.07, 0.02].forEach((dt, i) => expect(intervals[i]).toBeCloseTo(dt));
  });

  it("kecepatan memakai Δt masing-masing selang", () => {
    const data = camera([sample(0, { xPixel: 0 }), sample(0.1, { xPixel: 10 }), sample(0.4, { xPixel: 40 })]);
    const { velocities } = analyzeDataset(data);
    expect(velocities.map((v) => Math.round(v.v))).toEqual([100, 100]);
    expect(velocities[1].t).toBeCloseTo(0.25);
  });
});

describe("analisis dataset", () => {
  const pixels = [sample(0, { xPixel: 100, yPixel: 400 }), sample(1, { xPixel: 300, yPixel: 300 }), sample(2, { xPixel: 200, yPixel: 100 })];

  it("data kamera tanpa kalibrasi tetap dalam piksel", () => {
    const a = analyzeDataset(camera(pixels));
    expect(a.unit).toBe("px");
    expect(a.summary).toMatchObject({ displacement: 100, distance: 300, averageVelocity: 50, averageSpeed: 150 });
    expect(a.summary!.averageAcceleration).toBeCloseTo(-300);
  });

  it("data terkalibrasi dikonversi ke meter", () => {
    const a = analyzeDataset(camera(pixels, { calibration: createCalibration(100, 0.2)! }));
    expect(a.unit).toBe("m");
    expect(a.summary!.displacement).toBeCloseTo(0.2);
    expect(a.summary!.distance).toBeCloseTo(0.6);
  });

  it("sumbu Y positif ke atas", () => {
    const a = analyzeDataset(camera(pixels, { axis: "y", frameHeight: 480 }));
    expect(a.points.map((p) => p.position)).toEqual([80, 180, 380]);
  });

  it("data kosong tidak menghasilkan angka", () => {
    const a = analyzeDataset(camera([]));
    expect(a.summary).toBeNull();
    expect(a.issues).toContain("Tidak ada sampel yang dapat dipakai.");
  });

  it("satu sampel tidak cukup untuk kecepatan", () => {
    const a = analyzeDataset(camera([sample(0, { xPixel: 1 })]));
    expect(a.summary).toBeNull();
    expect(a.velocities).toEqual([]);
    expect(a.issues[0]).toContain("terlalu sedikit");
  });

  it("membuang nilai tidak valid dan waktu tidak berurutan", () => {
    const a = analyzeDataset(
      camera([
        sample(0, { xPixel: 0 }),
        sample(0.1, { xPixel: NaN }),
        sample(0.2, {}),
        sample(NaN, { xPixel: 5 }),
        sample(0.3, { xPixel: 3 }),
        sample(0.3, { xPixel: 4 }),
        sample(0.5, { xPixel: 5 }),
      ]),
    );
    expect(a.points).toHaveLength(3);
    expect(a.issues).toEqual([expect.stringContaining("3 sampel tidak valid"), expect.stringContaining("1 sampel dengan waktu")]);
    expect(Object.values(a.summary!).every((v) => v === null || Number.isFinite(v))).toBe(true);
  });
});

describe("catatan mutu data kamera", () => {
  it("menyebut objek yang sering hilang, jeda, dan keyakinan rendah", () => {
    const times = [0, 0.033, 0.066, 0.1, 1.5, 1.533];
    const data = camera(
      times.map((t) => sample(t, { xPixel: t * 10, trackingConfidence: 0.4 })),
      { quality: { frames: 20, detected: 6 } },
    );
    const notes = analyzeDataset(data).issues.join(" ");
    expect(notes).toContain("30% frame");
    expect(notes).toContain("1 jeda tanpa data (terpanjang 1,40 s)");
    expect(notes).toContain("Mutu tracking rendah");
  });
});

describe("penghalusan (smoothing) dan klasifikasi gerak", () => {
  it("rata-rata bergerak simetris menjaga titik ujung dan tidak merusak gerak linier", () => {
    expect(smoothCenteredMovingAverage([0, 10, 20, 30, 40, 50], 2)).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it("smoothing meredam derau piksel pada gerak kecepatan konstan dan menjaga data mentah", () => {
    // Gerak konstan ~12 px/s dengan pembulatan piksel ±1 px tiap frame (30 fps selama 1 s)
    const samples: MotionSample[] = Array.from({ length: 31 }, (_, i) => {
      const t = i / 30;
      const exactPx = 100 + 12 * t;
      const noisyPx = Math.round(exactPx) + (i % 2 === 0 ? 1 : -1);
      return sample(t, { xPixel: noisyPx, yPixel: 200 });
    });
    const dataset = camera(samples, { calibration: createCalibration(200, 1)! });
    const raw = analyzeDataset(dataset, { smooth: false });
    const smoothed = analyzeDataset(dataset, { smooth: true });

    expect(smoothed.smoothed).toBe(true);
    expect(Math.abs(smoothed.summary!.averageAcceleration!)).toBeLessThan(Math.abs(raw.summary!.averageAcceleration!));
    expect(smoothed.summary!.displacement).toBeCloseTo(raw.summary!.displacement, 6);
    expect(smoothed.points[5].rawPosition).not.toBe(smoothed.points[5].position);
  });

  it("mengenali lima pola gerak dari data simulasi tanpa melihat label", () => {
    expect(analyzeDataset(createSampleDataset("constant")).observedMotion).toBe("constant");
    expect(analyzeDataset(createSampleDataset("accelerating")).observedMotion).toBe("accelerating");
    expect(analyzeDataset(createSampleDataset("decelerating")).observedMotion).toBe("decelerating");
    expect(analyzeDataset(createSampleDataset("stop-and-go")).observedMotion).toBe("stop-and-go");
    expect(analyzeDataset(createSampleDataset("round-trip")).observedMotion).toBe("round-trip");
  });

  it("menilai kualitas data berdasarkan kelengkapan dan kalibrasi", () => {
    const empty = analyzeDataset(camera([]));
    expect(empty.qualityStatus.level).toBe("poor");

    const uncalibrated = analyzeDataset(
      camera([0, 1, 2, 3, 4].map((t) => sample(t, { xPixel: 10 * t }))),
    );
    expect(uncalibrated.qualityStatus.level).toBe("caution");

    const sim = analyzeDataset(createSampleDataset("constant"));
    expect(sim.qualityStatus.level).toBe("good");
  });
});
