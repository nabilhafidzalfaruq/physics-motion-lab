import { describe, expect, it } from "vitest";
import { describeCameraError } from "./cameraErrors";
import { assessQuality } from "./quality";

const hit = (x: number, confidence = 1) => ({ x, y: 0, confidence });

describe("mutu tracking", () => {
  it("baik, tidak stabil, atau hilang", () => {
    expect(assessQuality([hit(1), hit(2), hit(3)], 320)).toBe("good");
    expect(assessQuality([hit(1), null, null, hit(3), hit(4), hit(5)], 320)).toBe("unstable");
    expect(assessQuality([hit(1, 0.3), hit(2, 0.4)], 320)).toBe("unstable");
    expect(assessQuality([hit(1), hit(200)], 320)).toBe("unstable");
    expect(assessQuality([hit(1), null, null, null, null, null], 320)).toBe("lost");
    expect(assessQuality([], 320)).toBe("lost");
  });
});

describe("pesan galat kamera", () => {
  it.each([
    ["NotAllowedError", "ditolak"],
    ["NotFoundError", "tidak ditemukan"],
    ["NotReadableError", "tidak dapat dibuka"],
    ["NotSupportedError", "tidak dapat membuka"],
    ["ended", "terputus"],
    ["LainLain", "gagal"],
  ])("%s", (name, text) => {
    const error = describeCameraError(name);
    expect(error.title).toContain(text);
    expect(error.action.length).toBeGreaterThan(10);
  });
});
