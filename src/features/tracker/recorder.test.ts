import { describe, expect, it } from "vitest";
import { createCalibration } from "../../lib/physics/calibration";
import { analyzeDataset } from "../../lib/physics/measurements";
import type { Detection } from "../../lib/tracking/types";
import { buildCameraDataset } from "./buildDataset";
import { Recorder } from "./recorder";

const at = (x: number): Detection => ({ x, y: 100, confidence: 1, box: { x, y: 100, width: 1, height: 1 } });

describe("perekam eksperimen", () => {
  it("hanya merekam saat berjalan, dari deteksi nyata, dengan waktu aktual", () => {
    const r = new Recorder();
    r.addFrame(0, at(1));
    expect(r.samples).toHaveLength(0);
    r.start();
    r.addFrame(5000, at(10));
    r.addFrame(5033, null); // objek hilang: tidak ada sampel karangan
    r.addFrame(5100, at(20));
    r.pause();
    r.addFrame(6000, at(90));
    r.resume();
    r.addFrame(7100, at(30));
    r.stop();
    r.addFrame(8000, at(40));
    expect(r.samples.map((s) => s.elapsedSeconds)).toEqual([0, 0.1, 2.1]);
    expect(r.frames).toBe(4);
    expect(r.status).toBe("stopped");
  });

  it("berhenti sendiri setelah 60 detik dan reset mengosongkan data", () => {
    const r = new Recorder();
    r.start();
    r.addFrame(0, at(1));
    r.addFrame(61_000, at(2));
    expect(r.status).toBe("stopped");
    expect(r.samples).toHaveLength(1);
    r.reset();
    expect(r).toMatchObject({ status: "idle", samples: [], frames: 0, elapsed: 0 });
  });

  it("dataset kamera berisi meter hanya bila dikalibrasi, dan mencatat mutu", () => {
    const r = new Recorder();
    r.start();
    for (let i = 0; i <= 10; i++) r.addFrame(i * 100, i === 5 ? null : at(100 + i * 4));
    const raw = buildCameraDataset(r, { axis: "x", frameHeight: 240 });
    expect(raw.samples.every((s) => s.positionMeters === undefined)).toBe(true);
    expect(analyzeDataset(raw).unit).toBe("px");

    const calibrated = buildCameraDataset(r, { axis: "x", frameHeight: 240, calibration: createCalibration(200, 1)! });
    expect(calibrated.samples[0].positionMeters).toBeCloseTo(0.5);
    expect(calibrated.quality).toEqual({ frames: 11, detected: 10 });
    expect(analyzeDataset(calibrated).summary!.averageVelocity).toBeCloseTo(0.2);
  });
});
