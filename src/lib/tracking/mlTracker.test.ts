import { describe, expect, it } from "vitest";
import { MlObjectTracker, translateCocoClass, type CocoSsdPrediction, type ObjectDetectorLike } from "./mlTracker";
import type { Frame } from "./types";

const dummyFrame = (width = 320, height = 240): Frame => ({
  data: new Uint8ClampedArray(width * height * 4),
  width,
  height,
});

function mockDetector(sequence: CocoSsdPrediction[][]): ObjectDetectorLike {
  let call = 0;
  return {
    async detect() {
      const result = sequence[Math.min(call, sequence.length - 1)] ?? [];
      call++;
      return result;
    },
  };
}

describe("MlObjectTracker", () => {
  it("tidak memuat model sebelum loadModel dipanggil dan menangani gagal muat dengan jelas", async () => {
    const tracker = new MlObjectTracker(async () => {
      throw new Error("offline");
    });
    expect(tracker.getModelStatus().status).toBe("idle");
    expect(tracker.hasTarget()).toBe(false);

    await expect(tracker.loadModel()).rejects.toThrow("offline");
    expect(tracker.getModelStatus().status).toBe("error");
    expect(tracker.getModelStatus().detail).toContain("Pelacakan warna");
  });

  it("memilih objek berdasarkan titik klik dan melacak kelas yang sama pada frame berikutnya", async () => {
    const detector = mockDetector([
      [
        { bbox: [10, 20, 40, 40], class: "sports ball", score: 0.88 },
        { bbox: [200, 100, 60, 120], class: "bottle", score: 0.91 },
      ],
      [
        { bbox: [30, 22, 40, 40], class: "sports ball", score: 0.85 },
        { bbox: [210, 100, 60, 120], class: "bottle", score: 0.92 },
      ],
      [{ bbox: [210, 100, 60, 120], class: "bottle", score: 0.9 }],
    ]);

    const tracker = new MlObjectTracker(async () => detector);
    await tracker.loadModel();
    expect(tracker.getModelStatus().status).toBe("ready");

    const err = await tracker.selectTargetAsync(dummyFrame(), 25, 35);
    expect(err).toBeNull();
    expect(tracker.hasTarget()).toBe(true);
    expect(tracker.targetLabel()).toContain("bola (sports ball)");

    const d1 = await tracker.detectAsync(dummyFrame());
    expect(d1).not.toBeNull();
    expect(d1!.x).toBeCloseTo(50);
    expect(d1!.y).toBeCloseTo(42);
    expect(d1!.confidence).toBeCloseTo(0.85);

    // Frame ketiga hanya ada bottle (bukan sports ball): tidak mengarang deteksi
    const d2 = await tracker.detectAsync(dummyFrame());
    expect(d2).toBeNull();
  });

  it("memilih objek terdekat saat ada dua objek sekelas dan dapat di-reset", async () => {
    const detector = mockDetector([
      [
        { bbox: [20, 40, 30, 30], class: "cup", score: 0.7 },
        { bbox: [220, 40, 30, 30], class: "cup", score: 0.9 },
      ],
      [
        { bbox: [28, 42, 30, 30], class: "cup", score: 0.72 },
        { bbox: [225, 42, 30, 30], class: "cup", score: 0.91 },
      ],
    ]);
    const tracker = new MlObjectTracker(async () => detector);
    await tracker.loadModel();

    expect(await tracker.selectTargetAsync(dummyFrame(), 30, 50)).toBeNull();
    const d = await tracker.detectAsync(dummyFrame());
    expect(d!.x).toBeLessThan(80);

    tracker.reset();
    expect(tracker.hasTarget()).toBe(false);
    expect(tracker.targetLabel()).toBeNull();
  });

  it("selectBestTargetAsync memilih objek dengan keyakinan tertinggi dan menerjemahkan kelas COCO", async () => {
    expect(translateCocoClass("bottle")).toBe("botol (bottle)");
    const detector = mockDetector([[{ bbox: [50, 50, 40, 80], class: "bottle", score: 0.82 }]]);
    const tracker = new MlObjectTracker(async () => detector);
    await tracker.loadModel();
    expect(await tracker.selectBestTargetAsync(dummyFrame())).toBeNull();
    expect(tracker.targetLabel()).toContain("botol");
  });

  it("pemilihan benda otomatis mengutamakan benda daripada orang", async () => {
    const detector = mockDetector([
      [
        { bbox: [20, 20, 80, 180], class: "person", score: 0.98 },
        { bbox: [140, 70, 45, 60], class: "bottle", score: 0.62 },
      ],
    ]);
    const tracker = new MlObjectTracker(async () => detector);
    await tracker.loadModel();

    expect(await tracker.selectBestTargetAsync(dummyFrame())).toBeNull();
    expect(tracker.targetLabel()).toContain("botol");
  });

  it("tidak memilih orang diam-diam bila pemilihan otomatis tidak menemukan benda", async () => {
    const detector = mockDetector([[{ bbox: [20, 20, 80, 180], class: "person", score: 0.98 }]]);
    const tracker = new MlObjectTracker(async () => detector);
    await tracker.loadModel();

    const message = await tracker.selectBestTargetAsync(dummyFrame());
    expect(message).toContain("hanya mendeteksi orang");
    expect(tracker.hasTarget()).toBe(false);
  });
});
