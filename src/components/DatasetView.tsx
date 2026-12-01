import { useMemo, useState } from "react";
import { downloadCsv } from "../lib/data/csv";
import { formatNumber } from "../lib/format";
import { isCalibrated } from "../lib/physics/calibration";
import { analyzeDataset, MOTION_TYPE_LABELS, type PositionUnit, type QualityStatus } from "../lib/physics/measurements";
import type { MotionDataset } from "../types/motion";
import { DataTable } from "./DataTable";
import { TimeSeriesChart } from "./TimeSeriesChart";

const QUALITY_TONE: Record<QualityStatus["level"], string> = {
  good: "ok",
  caution: "warn",
  poor: "bad",
};

function calibrationNote(dataset: MotionDataset, unit: PositionUnit): string {
  if (dataset.source === "simulation") {
    return "Data Simulasi dihitung dari rumus gerak: tanpa derau, tanpa kalibrasi kamera, dan bukan hasil pengukuran.";
  }
  const axis = dataset.axis === "y" ? "sumbu Y (positif ke atas)" : "sumbu X (positif ke kanan gambar)";
  if (unit === "px" || !isCalibrated(dataset.calibration)) {
    return `Belum dikalibrasi: posisi sepanjang ${axis} dalam piksel (px), bukan satuan fisik.`;
  }
  return `Dikalibrasi sepanjang ${axis}: 1 px = ${formatNumber(dataset.calibration.metersPerPixel * 100, 3)} cm. Hasil ukur kamera mengandung ketidakpastian.`;
}

/** Ringkasan, grafik, tabel, dan catatan mutu: sama untuk data simulasi dan kamera. */
export function DatasetView({ dataset }: { dataset: MotionDataset }) {
  const [smoothEnabled, setSmoothEnabled] = useState(() => dataset.source === "camera");
  const analysis = useMemo(() => analyzeDataset(dataset, { smooth: smoothEnabled }), [dataset, smoothEnabled]);
  const { unit, smoothed, points, velocities, summary, observedMotion, qualityStatus, issues } = analysis;
  const decimals = unit === "m" ? 2 : 0;
  const value = (v: number | null, suffix: string) => (v === null ? "–" : `${formatNumber(v, decimals)} ${suffix}`);
  const tMax = points.length ? points[points.length - 1].t : 0;

  return (
    <div className="dataset">
      <p className="dataset__note">{calibrationNote(dataset, unit)}</p>
      <div className={`status status--${QUALITY_TONE[qualityStatus.level]}`}>
        <span className="status__dot" aria-hidden="true" />
        <div>
          <p className="status__title">Mutu &amp; validasi data: {qualityStatus.title}</p>
          <p>
            {qualityStatus.detail}
            {observedMotion && (
              <>
                {" "}
                <strong>Pola gerak teramati:</strong> {MOTION_TYPE_LABELS[observedMotion]}.
              </>
            )}
          </p>
        </div>
      </div>

      {dataset.quality && dataset.quality.frames > 0 && (
        <p>
          Objek terdeteksi pada {dataset.quality.detected} dari {dataset.quality.frames} frame
          {summary && summary.duration > 0 && `, sekitar ${formatNumber((points.length - 1) / summary.duration, 0)} sampel per detik`}
          . Kecepatan antar frame mudah berderau: pergeseran 1 px saja sudah mengubahnya, jadi gunakan penghalusan atau utamakan kecepatan
          rata-rata.
        </p>
      )}

      {points.length >= 5 && (
        <div className="smoothing-control">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={smoothEnabled}
              onChange={(e) => setSmoothEnabled(e.target.checked)}
            />
            <span>Haluskan posisi (rata-rata bergerak simetris hingga 5 titik)</span>
          </label>
          <p className="hint">
            {smoothed
              ? "Aktif: posisi dirata-ratakan dengan titik tetangganya untuk meredam lonjakan piksel pada kecepatan dan percepatan. Titik ujung dan data mentah tetap dipertahankan."
              : "Nonaktif: grafik dan tabel olahan memakai nilai posisi mentah tanpa perataan."}
          </p>
        </div>
      )}

      {issues.length > 0 && (
        <ul className="notice" role="alert">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}

      {summary && (
        <>
          <dl className="stats">
            {(
              [
                ["Selang waktu Δt", `${formatNumber(summary.duration, 2)} s`],
                ["Perpindahan Δx", value(summary.displacement, unit)],
                ["Jarak tempuh", value(summary.distance, unit)],
                ["Kecepatan rata-rata", value(summary.averageVelocity, `${unit}/s`)],
                ["Kelajuan rata-rata", value(summary.averageSpeed, `${unit}/s`)],
                ["Percepatan rata-rata", value(summary.averageAcceleration, `${unit}/s²`)],
              ] as const
            ).map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>

          <div className="charts">
            <TimeSeriesChart
              title="Grafik posisi–waktu"
              seriesName="Posisi"
              yLabel={`Posisi (${unit})`}
              unit={unit}
              color="#1646c4"
              tMax={tMax}
              showDots={points.length <= 120}
              points={points.map((p) => ({ t: p.t, value: p.position }))}
            />
            {velocities.length >= 2 ? (
              <TimeSeriesChart
                title="Grafik kecepatan–waktu"
                seriesName="Kecepatan"
                yLabel={`Kecepatan (${unit}/s)`}
                unit={`${unit}/s`}
                color="#c2410c"
                tMax={tMax}
                showDots={velocities.length <= 120}
                points={velocities.map((v) => ({ t: v.t, value: v.v }))}
              />
            ) : (
              <p className="empty">Grafik kecepatan–waktu perlu minimal 3 sampel.</p>
            )}
          </div>
          <p className="hint">
            Setiap titik kecepatan adalah kecepatan rata-rata antara dua sampel berurutan, diletakkan di tengah selang.
            Jarak dijumlahkan dari perubahan posisi antar sampel; percepatan rata-rata dihitung dari kecepatan selang
            pertama dan terakhir.
          </p>
        </>
      )}

      {points.length > 0 && <DataTable dataset={dataset} analysis={analysis} />}
      {dataset.samples.length > 0 && (
        <p className="dataset__export">
          <button type="button" className="button button--secondary" onClick={() => downloadCsv(dataset)}>
            Ekspor CSV
          </button>
          <span>Pemisah titik koma, desimal koma.</span>
        </p>
      )}
    </div>
  );
}
