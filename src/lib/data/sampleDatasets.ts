import type { MotionDataset, MotionKind } from "../../types/motion";
import { positionAt } from "../physics/kinematics";

/**
 * Data Simulasi: dihitung dari rumus gerak per bagian waktu.
 * Bukan hasil kamera dan tidak mengandung derau pengukuran.
 */
type Segment = { duration: number; v: number; a: number };

export type MotionPreset = {
  kind: MotionKind;
  name: string;
  /** Cara membaca pita titiknya */
  summary: string;
  x0: number; // m
  segments: readonly Segment[];
};

export const MOTION_PRESETS: readonly MotionPreset[] = [
  {
    kind: "constant",
    name: "Kecepatan konstan",
    summary: "Jarak antar titik sama: dalam selang waktu yang sama, perpindahannya sama.",
    x0: 0.1,
    segments: [{ duration: 3, v: 0.4, a: 0 }],
  },
  {
    kind: "accelerating",
    name: "Dipercepat",
    summary: "Jarak antar titik makin lebar: benda bergerak makin cepat.",
    x0: 0,
    segments: [{ duration: 3, v: 0.1, a: 0.2 }],
  },
  {
    kind: "decelerating",
    name: "Diperlambat",
    summary: "Jarak antar titik makin rapat: benda bergerak makin lambat.",
    x0: 0,
    segments: [{ duration: 3, v: 0.7, a: -0.2 }],
  },
  {
    kind: "stop-and-go",
    name: "Berhenti sebentar",
    summary: "Titik menumpuk saat benda diam.",
    x0: 0,
    segments: [
      { duration: 1, v: 0.5, a: 0 },
      { duration: 1, v: 0, a: 0 },
      { duration: 1, v: 0.3, a: 0 },
    ],
  },
  {
    kind: "round-trip",
    name: "Bolak-balik",
    summary: "Benda pergi lalu kembali ke posisi awal.",
    x0: 0,
    segments: [{ duration: 3, v: 0.6, a: -0.4 }],
  },
];

export const SAMPLE_DURATION_S = 3;
export const SAMPLE_INTERVAL_S = 0.1;

export function getPreset(kind: MotionKind): MotionPreset {
  const preset = MOTION_PRESETS.find((p) => p.kind === kind);
  if (!preset) throw new Error(`Jenis gerak tidak dikenal: ${kind}`);
  return preset;
}

function presetPosition({ x0, segments }: MotionPreset, t: number): number {
  let x = x0;
  let remaining = t;
  for (const { duration, v, a } of segments) {
    const local = Math.min(remaining, duration);
    x = positionAt({ x0: x, v0: v, a }, local);
    remaining -= local;
  }
  return x;
}

export function createSampleDataset(kind: MotionKind, now: Date = new Date()): MotionDataset {
  const preset = getPreset(kind);
  const count = Math.round(SAMPLE_DURATION_S / SAMPLE_INTERVAL_S) + 1;

  const samples = Array.from({ length: count }, (_, i) => {
    const t = Number((i * SAMPLE_INTERVAL_S).toFixed(3));
    return {
      timestampMs: Math.round(t * 1000),
      elapsedSeconds: t,
      positionMeters: Number(presetPosition(preset, t).toFixed(4)),
    };
  });

  return {
    source: "simulation",
    label: `Data Simulasi: ${preset.name.toLowerCase()}`,
    samples,
    createdAt: now.toISOString(),
  };
}
