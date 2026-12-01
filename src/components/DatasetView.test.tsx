import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createSampleDataset } from "../lib/data/sampleDatasets";
import type { MotionDataset } from "../types/motion";
import { DatasetView } from "./DatasetView";

const uncalibrated: MotionDataset = {
  source: "camera",
  label: "uji piksel",
  createdAt: "2026-01-01T00:00:00Z",
  samples: [0, 1, 2].map((t) => ({ timestampMs: t * 1000, elapsedSeconds: t, xPixel: 100 * t, yPixel: 50 })),
};

describe("tampilan dataset", () => {
  it("tanpa kalibrasi tidak pernah menampilkan satuan fisik", () => {
    const html = renderToStaticMarkup(<DatasetView dataset={uncalibrated} />);
    expect(html).toContain("Belum dikalibrasi");
    expect(html).toContain("Posisi (px)");
    expect(html).toContain("100 px/s");
    expect(html).not.toMatch(/\((m|m\/s|cm)\)|\d (m|cm|m\/s|m\/s²)</);
  });

  it("data simulasi diberi label dan memakai meter", () => {
    const html = renderToStaticMarkup(<DatasetView dataset={createSampleDataset("constant")} />);
    expect(html).toContain("bukan hasil pengukuran");
    expect(html).toContain("0,40 m/s");
  });

  it("data kosong menampilkan pesan, bukan halaman rusak", () => {
    const html = renderToStaticMarkup(<DatasetView dataset={{ ...uncalibrated, samples: [] }} />);
    expect(html).toContain("Tidak ada sampel");
    expect(html).not.toContain("<table");
  });
});
