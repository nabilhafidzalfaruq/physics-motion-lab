import { useState } from "react";
import { formatNumber } from "../lib/format";
import type { Analysis, DataPoint } from "../lib/physics/measurements";
import type { MotionDataset } from "../types/motion";

type Column = { head: string; cell: (p: DataPoint) => string };

const num = (value: number | null | undefined, decimals: number) =>
  value === null || value === undefined || !Number.isFinite(value) ? "–" : formatNumber(value, decimals);

function columns(view: "processed" | "raw", dataset: MotionDataset, unit: Analysis["unit"]): Column[] {
  const decimals = unit === "m" ? 3 : 1;
  if (view === "processed") {
    return [
      { head: "Waktu t (s)", cell: (p) => num(p.t, 2) },
      { head: "Selang Δt (s)", cell: (p) => num(p.dt, 3) },
      { head: `Posisi (${unit})`, cell: (p) => num(p.position, decimals) },
      { head: `Kecepatan selang (${unit}/s)`, cell: (p) => num(p.velocity, decimals) },
    ];
  }
  const base: Column[] = [
    { head: "Timestamp (ms)", cell: (p) => num(p.sample.timestampMs, 0) },
    { head: "Waktu (s)", cell: (p) => num(p.sample.elapsedSeconds, 3) },
  ];
  if (dataset.source === "simulation") {
    return [...base, { head: "Posisi (m)", cell: (p) => num(p.sample.positionMeters, 4) }];
  }
  return [
    ...base,
    { head: "x (px)", cell: (p) => num(p.sample.xPixel, 1) },
    { head: "y (px)", cell: (p) => num(p.sample.yPixel, 1) },
    { head: "Mutu tracking (0–1)", cell: (p) => num(p.sample.trackingConfidence, 2) },
  ];
}

export function DataTable({ dataset, analysis }: { dataset: MotionDataset; analysis: Analysis }) {
  const [view, setView] = useState<"processed" | "raw">("processed");
  const cols = columns(view, dataset, analysis.unit);

  return (
    <>
      <div className="segmented" role="group" aria-label="Isi tabel">
        <button type="button" aria-pressed={view === "processed"} onClick={() => setView("processed")}>
          Data olahan
        </button>
        <button type="button" aria-pressed={view === "raw"} onClick={() => setView("raw")}>
          Data mentah
        </button>
      </div>
      {view === "processed" && analysis.smoothed && (
        <p className="hint">
          Tabel olahan dihitung dari posisi yang sudah dihaluskan. Buka tab <strong>Data mentah</strong> untuk melihat angka asli per sampel.
        </p>
      )}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabel data">
        <table>
          <caption>{dataset.label}</caption>
          <thead>
            <tr>
              <th scope="col">No.</th>
              {cols.map((c) => (
                <th key={c.head} scope="col">
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {analysis.points.map((p, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {cols.map((c) => (
                  <td key={c.head}>{c.cell(p)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
