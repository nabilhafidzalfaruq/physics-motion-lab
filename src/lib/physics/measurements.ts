/** Analisis data pengamatan: validasi, selang waktu, perpindahan, jarak, dan laju. */
import type { MotionDataset, MotionSample } from "../../types/motion";
import { formatNumber } from "../format";
import { isCalibrated, pixelsToMeters } from "./calibration";
import { averageAcceleration, averageSpeed, averageVelocity, displacement } from "./kinematics";

export type PositionUnit = "m" | "px";

export type DataPoint = {
  sample: MotionSample;
  t: number; // s
  /** Posisi yang dipakai dalam analisis (halus bila smoothing aktif, atau mentah) */
  position: number; // m atau px, sesuai unit
  /** Posisi asli sebelum smoothing, dalam satuan unit */
  rawPosition: number;
  /** Selang dari titik sebelumnya; null pada titik pertama */
  dt: number | null;
  /** Kecepatan rata-rata pada selang itu */
  velocity: number | null;
};

export type MotionSummary = {
  duration: number;
  displacement: number;
  distance: number;
  averageVelocity: number;
  averageSpeed: number;
  /** Perlu minimal 3 titik */
  averageAcceleration: number | null;
};

export type ObservedMotionType = "rest" | "constant" | "accelerating" | "decelerating" | "stop-and-go" | "round-trip";

export type QualityStatus = {
  level: "good" | "caution" | "poor";
  title: string;
  detail: string;
};

export type AnalysisOptions = {
  /** Aktifkan rata-rata bergerak simetris untuk meredam derau posisi piksel */
  smooth?: boolean;
  /** Radius jendela rata-rata bergerak (bawaan 2 -> jendela hingga 5 titik) */
  smoothRadius?: number;
};

export type Analysis = {
  unit: PositionUnit;
  smoothed: boolean;
  points: DataPoint[];
  /** Kecepatan tiap selang, ditempatkan di tengah selang */
  velocities: { t: number; v: number }[];
  summary: MotionSummary | null;
  observedMotion: ObservedMotionType | null;
  qualityStatus: QualityStatus;
  issues: string[];
};

export const elapsedSeconds = (timestampMs: number, startMs: number) => (timestampMs - startMs) / 1000;

/** Δt antar waktu berurutan, dari waktu aktual (tidak dianggap seragam). */
export const timeIntervals = (times: number[]) => times.slice(1).map((t, i) => t - times[i]);

export const unitOf = (dataset: MotionDataset): PositionUnit =>
  dataset.source === "simulation" || isCalibrated(dataset.calibration) ? "m" : "px";

/** Posisi sepanjang sumbu gerak, dalam satuan unitOf(dataset). Null bila tidak tersedia. */
export function positionOf(sample: MotionSample, dataset: MotionDataset): number | null {
  if (dataset.source === "simulation") return sample.positionMeters ?? null;
  const pixel =
    dataset.axis === "y"
      ? sample.yPixel === undefined
        ? null
        : (dataset.frameHeight ?? 0) - sample.yPixel // piksel gambar bertambah ke bawah
      : (sample.xPixel ?? null);
  if (pixel === null) return null;
  return isCalibrated(dataset.calibration) ? pixelsToMeters(pixel, dataset.calibration) : pixel;
}

/** Peringatan mutu khusus data kamera: jeda, objek hilang, dan keyakinan rendah. */
function cameraQualityNotes(dataset: MotionDataset, points: DataPoint[]): string[] {
  const notes: string[] = [];
  const { quality } = dataset;
  if (quality && quality.frames > 0 && quality.detected / quality.frames < 0.9) {
    const percent = Math.round((quality.detected / quality.frames) * 100);
    notes.push(`Objek hanya terdeteksi pada ${percent}% frame. Periksa pencahayaan, warna, dan benda yang menutupi.`);
  }
  const steps = points.flatMap((p) => (p.dt === null ? [] : [p.dt])).sort((a, b) => a - b);
  if (steps.length) {
    const limit = Math.max(0.25, 3 * steps[Math.floor(steps.length / 2)]);
    const gaps = steps.filter((dt) => dt > limit);
    if (gaps.length) {
      notes.push(
        `Ada ${gaps.length} jeda tanpa data (terpanjang ${formatNumber(gaps[gaps.length - 1], 2)} s) karena rekaman dijeda atau objek hilang. Gerak selama jeda tidak diketahui.`,
      );
    }
  }
  const confidences = points.flatMap((p) => p.sample.trackingConfidence ?? []);
  if (confidences.length && confidences.reduce((a, b) => a + b, 0) / confidences.length < 0.6) {
    notes.push("Mutu tracking rendah: ada benda lain berwarna serupa, sehingga posisi bisa berpindah ke benda yang salah.");
  }
  return notes;
}

/** Rata-rata bergerak simetris; menjaga titik ujung agar perpindahan total tidak bergeser. */
export function smoothCenteredMovingAverage(values: number[], radius = 2): number[] {
  if (values.length < 3 || radius <= 0) return [...values];
  return values.map((_, i) => {
    const r = Math.min(radius, i, values.length - 1 - i);
    let sum = 0;
    for (let j = i - r; j <= i + r; j++) sum += values[j];
    return sum / (2 * r + 1);
  });
}

export const MOTION_TYPE_LABELS: Record<ObservedMotionType, string> = {
  rest: "Diam / hampir tidak bergerak",
  constant: "Kecepatan relatif konstan",
  accelerating: "Dipercepat (semakin cepat)",
  decelerating: "Diperlambat (semakin lambat)",
  "stop-and-go": "Bergerak, berhenti sebentar, lalu lanjut",
  "round-trip": "Bolak-balik (berbalik arah)",
};

export function classifyObservedMotion(
  velocities: { t: number; v: number }[],
  summary: MotionSummary | null,
  unit: PositionUnit,
): ObservedMotionType | null {
  if (!summary || velocities.length < 2) return null;
  const speedFloor = unit === "m" ? 0.03 : 3;
  const maxSpeed = Math.max(...velocities.map((v) => Math.abs(v.v)));
  const minTravel = unit === "m" ? 0.02 : 2;
  if (maxSpeed < speedFloor || summary.distance < minTravel) return "rest";

  const hasPos = velocities.some((v) => v.v > Math.max(speedFloor, 0.15 * maxSpeed));
  const hasNeg = velocities.some((v) => v.v < -Math.max(speedFloor, 0.15 * maxSpeed));
  const reversalMargin = unit === "m" ? 0.05 : 5;
  if (hasPos && hasNeg && summary.distance > Math.abs(summary.displacement) + reversalMargin) {
    return "round-trip";
  }

  const quietLimit = Math.max(speedFloor, 0.15 * maxSpeed);
  const activeLimit = Math.max(speedFloor * 1.5, 0.3 * maxSpeed);
  const firstActive = velocities.findIndex((v) => Math.abs(v.v) > activeLimit);
  let lastActive = -1;
  for (let i = velocities.length - 1; i >= 0; i--) {
    if (Math.abs(velocities[i].v) > activeLimit) {
      lastActive = i;
      break;
    }
  }
  if (firstActive !== -1 && lastActive > firstActive + 1) {
    const middleQuietCount = velocities
      .slice(firstActive + 1, lastActive)
      .filter((v) => Math.abs(v.v) <= quietLimit).length;
    if (middleQuietCount >= Math.max(2, Math.floor(velocities.length * 0.15))) {
      return "stop-and-go";
    }
  }

  const third = Math.max(1, Math.floor(velocities.length / 3));
  const meanSpeed = (items: { v: number }[]) =>
    items.reduce((sum, item) => sum + Math.abs(item.v), 0) / items.length;
  const vEarly = meanSpeed(velocities.slice(0, third));
  const vLate = meanSpeed(velocities.slice(-third));
  const overallMean = meanSpeed(velocities);
  const diff = vLate - vEarly;

  if (Math.abs(diff) <= Math.max(speedFloor, 0.2 * overallMean)) return "constant";
  return diff > 0 ? "accelerating" : "decelerating";
}

function assessQualityStatus(
  dataset: MotionDataset,
  points: DataPoint[],
  summary: MotionSummary | null,
  issues: string[],
  unit: PositionUnit,
): QualityStatus {
  if (!summary || points.length < 2) {
    return {
      level: "poor",
      title: "Data belum cukup untuk analisis",
      detail: "Minimal diperlukan 2 sampel valid (dan 3 sampel untuk grafik kecepatan).",
    };
  }
  const hasCameraWarning =
    dataset.source === "camera" &&
    issues.some((i) => i.includes("terdeteksi") || i.includes("jeda") || i.includes("Mutu tracking"));
  if (hasCameraWarning || points.length < 5) {
    return {
      level: "caution",
      title: "Perlu diperhatikan",
      detail:
        points.length < 5
          ? "Jumlah sampel masih sedikit sehingga kecepatan dan percepatan rentan terhadap pembulatan."
          : "Ada catatan deteksi atau jeda pada rekaman kamera; perhatikan grafik sebelum menarik kesimpulan.",
    };
  }
  if (dataset.source === "camera" && unit === "px") {
    return {
      level: "caution",
      title: "Belum dikalibrasi (satuan piksel)",
      detail: "Data valid untuk pola gerak, tetapi hasil belum dalam satuan meter (m) atau m/s.",
    };
  }
  return {
    level: "good",
    title: dataset.source === "simulation" ? "Data simulasi lengkap" : "Layak dianalisis",
    detail:
      dataset.source === "simulation"
        ? "Dihitung langsung dari rumus gerak tanpa derau pengukuran."
        : "Sampel terkalibrasi, berurutan, dan siap dipakai pada grafik maupun Tantangan.",
  };
}

export function analyzeDataset(dataset: MotionDataset, options?: AnalysisOptions): Analysis {
  const unit = unitOf(dataset);
  const issues: string[] = [];
  const rawPoints: { sample: MotionSample; t: number; rawPosition: number }[] = [];
  let invalid = 0;
  let outOfOrder = 0;

  for (const sample of dataset.samples) {
    const t = sample.elapsedSeconds;
    const rawPosition = positionOf(sample, dataset);
    if (!Number.isFinite(t) || t < 0 || rawPosition === null || !Number.isFinite(rawPosition)) {
      invalid++;
      continue;
    }
    const previous = rawPoints[rawPoints.length - 1];
    if (previous && t <= previous.t) {
      outOfOrder++;
      continue;
    }
    rawPoints.push({ sample, t, rawPosition });
  }

  const smoothed = Boolean(options?.smooth && rawPoints.length >= 5);
  const positions = smoothed
    ? smoothCenteredMovingAverage(
        rawPoints.map((p) => p.rawPosition),
        options?.smoothRadius ?? 2,
      )
    : rawPoints.map((p) => p.rawPosition);

  const points: DataPoint[] = rawPoints.map((p, i) => {
    const previous = i > 0 ? rawPoints[i - 1] : null;
    const dt = previous ? p.t - previous.t : null;
    const position = positions[i];
    const velocity = previous && dt ? averageVelocity(displacement(positions[i - 1], position), dt) : null;
    return { sample: p.sample, t: p.t, position, rawPosition: p.rawPosition, dt, velocity };
  });

  if (invalid) issues.push(`${invalid} sampel tidak valid (kosong atau bukan angka) tidak dipakai.`);
  if (outOfOrder) issues.push(`${outOfOrder} sampel dengan waktu tidak berurutan tidak dipakai.`);
  if (points.length === 0) issues.push("Tidak ada sampel yang dapat dipakai.");
  else if (points.length < 2) issues.push("Data terlalu sedikit untuk menghitung kecepatan (minimal 2 sampel).");

  if (dataset.source === "camera") issues.push(...cameraQualityNotes(dataset, points));

  const velocities = points.flatMap((p) => (p.velocity === null ? [] : [{ t: p.t - p.dt! / 2, v: p.velocity }]));

  let summary: MotionSummary | null = null;
  if (points.length >= 2) {
    const first = points[0];
    const last = points[points.length - 1];
    const duration = last.t - first.t;
    const dx = displacement(first.position, last.position);
    const distance = points.slice(1).reduce((sum, p, i) => sum + Math.abs(p.position - points[i].position), 0);
    let avgAccel: number | null = null;
    if (velocities.length >= 2) {
      if (smoothed && velocities.length >= 6) {
        const k = Math.min(3, Math.floor(velocities.length / 3));
        const head = velocities.slice(0, k);
        const tail = velocities.slice(-k);
        const t1 = head.reduce((s, item) => s + item.t, 0) / k;
        const v1 = head.reduce((s, item) => s + item.v, 0) / k;
        const t2 = tail.reduce((s, item) => s + item.t, 0) / k;
        const v2 = tail.reduce((s, item) => s + item.v, 0) / k;
        avgAccel = averageAcceleration(v2 - v1, t2 - t1);
      } else {
        const [v1, v2] = [velocities[0], velocities[velocities.length - 1]];
        avgAccel = averageAcceleration(v2.v - v1.v, v2.t - v1.t);
      }
    }
    summary = {
      duration,
      displacement: dx,
      distance,
      averageVelocity: averageVelocity(dx, duration)!,
      averageSpeed: averageSpeed(distance, duration)!,
      averageAcceleration: avgAccel,
    };
  }

  const observedMotion = classifyObservedMotion(velocities, summary, unit);
  const qualityStatus = assessQualityStatus(dataset, points, summary, issues, unit);

  return { unit, smoothed, points, velocities, summary, observedMotion, qualityStatus, issues };
}
