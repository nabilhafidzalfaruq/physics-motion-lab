import type { MotionDataset } from "../../types/motion";

/**
 * CSV berpemisah titik koma dengan desimal koma, agar langsung rapi di Excel berbahasa Indonesia.
 * Kolom posisi_m hanya terisi untuk data simulasi atau kamera terkalibrasi.
 */
export function toCsv(dataset: MotionDataset): string {
  const cell = (value: number | undefined, decimals: number) =>
    value === undefined || !Number.isFinite(value) ? "" : value.toFixed(decimals).replace(".", ",");
  const source = dataset.source === "simulation" ? "Data Simulasi" : "Data Kamera";
  const rows = dataset.samples.map((s) =>
    [
      source,
      cell(s.timestampMs, 1),
      cell(s.elapsedSeconds, 4),
      cell(s.xPixel, 2),
      cell(s.yPixel, 2),
      cell(s.positionMeters, 5),
      cell(s.trackingConfidence, 3),
    ].join(";"),
  );
  return ["sumber;timestamp_ms;waktu_s;x_px;y_px;posisi_m;mutu_tracking", ...rows].join("\r\n") + "\r\n";
}

export function downloadCsv(dataset: MotionDataset) {
  const blob = new Blob(["﻿" + toCsv(dataset)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${dataset.source === "simulation" ? "data-simulasi" : "data-kamera"}-${dataset.createdAt.slice(0, 19).replaceAll(":", "-")}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
