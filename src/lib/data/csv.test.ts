import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";
import { createSampleDataset } from "./sampleDatasets";

describe("ekspor CSV", () => {
  it("memberi label sumber dan tidak mengarang piksel", () => {
    const lines = toCsv(createSampleDataset("constant")).trim().split("\r\n");
    expect(lines).toHaveLength(32);
    expect(lines[0]).toBe("sumber;timestamp_ms;waktu_s;x_px;y_px;posisi_m;mutu_tracking");
    expect(lines[2]).toBe("Data Simulasi;100,0;0,1000;;;0,14000;");
  });

  it("data kamera tanpa kalibrasi: kolom meter kosong", () => {
    const csv = toCsv({
      source: "camera",
      label: "uji",
      createdAt: "2026-01-01T00:00:00Z",
      samples: [{ timestampMs: 5, elapsedSeconds: 0, xPixel: 10, yPixel: 20, trackingConfidence: 0.9 }],
    });
    expect(csv).toContain("Data Kamera;5,0;0,0000;10,00;20,00;;0,900");
  });
});
