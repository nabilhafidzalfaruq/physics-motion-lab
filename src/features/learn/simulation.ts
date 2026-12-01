import { formatNumber } from "../../lib/format";
import {
  classifyMotion,
  displacement,
  distanceTravelled,
  positionAt,
  turningTime,
  velocityAt,
  type Motion,
  type MotionCharacter,
} from "../../lib/physics/kinematics";

export const SIM_DURATION_S = 4;

export const CONTROLS: readonly { key: keyof Motion; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: "x0", label: "Posisi awal x₀", unit: "m", min: -5, max: 5, step: 0.5 },
  { key: "v0", label: "Kecepatan awal v₀", unit: "m/s", min: -2, max: 2, step: 0.1 },
  { key: "a", label: "Percepatan a", unit: "m/s²", min: -1, max: 1, step: 0.1 },
];

export type ScenarioId = "constant" | "faster" | "slower" | "reverse" | "rest";

export const SCENARIOS: readonly { id: ScenarioId; name: string; motion: Motion }[] = [
  { id: "constant", name: "Konstan", motion: { x0: -4, v0: 1.5, a: 0 } },
  { id: "faster", name: "Dipercepat", motion: { x0: -4, v0: 0.5, a: 0.5 } },
  { id: "slower", name: "Diperlambat", motion: { x0: -4, v0: 2, a: -0.4 } },
  { id: "reverse", name: "Berbalik arah", motion: { x0: 0, v0: 2, a: -1 } },
  { id: "rest", name: "Diam", motion: { x0: 2, v0: 0, a: 0 } },
];

export const scenarioMotion = (id: ScenarioId): Motion => SCENARIOS.find((s) => s.id === id)!.motion;

export const motionKey = ({ x0, v0, a }: Motion) => `${x0}|${v0}|${a}`;

export const PREDICTION_OPTIONS: readonly { id: MotionCharacter; text: string }[] = [
  { id: "constant", text: "Bergerak dengan kecepatan konstan" },
  { id: "speeding-up", text: "Bergerak makin cepat" },
  { id: "slowing-down", text: "Bergerak makin lambat tanpa berbalik arah" },
  { id: "reversing", text: "Melambat, berhenti sesaat, lalu berbalik arah" },
  { id: "rest", text: "Diam di tempat" },
];

/** Penjelasan mengapa gerak ini berjenis demikian, dengan angka dari parameter. */
export function explainMotion(m: Motion, duration = SIM_DURATION_S): string {
  const f = (v: number) => formatNumber(v, 2);
  const vEnd = velocityAt(m, duration);
  switch (classifyMotion(m, duration)) {
    case "rest":
      return `v₀ = 0 dan a = 0, jadi posisi tetap x = ${f(m.x0)} m. Grafik posisi–waktu mendatar dan kecepatan selalu nol.`;
    case "constant":
      return `a = 0, jadi kecepatan tetap ${f(m.v0)} m/s. Grafik posisi–waktu berupa garis lurus yang ${m.v0 > 0 ? "naik" : "turun"}, sedangkan grafik kecepatan–waktu mendatar.`;
    case "speeding-up": {
      const start =
        m.v0 === 0 ? "Benda mulai dari diam dan percepatan tidak nol" : "Kecepatan dan percepatan searah";
      const sign = m.a < 0 ? " Perhatikan: percepatan negatif tidak selalu berarti diperlambat." : "";
      return `${start}, jadi kelajuan bertambah dari ${f(Math.abs(m.v0))} m/s menjadi ${f(Math.abs(vEnd))} m/s. Grafik posisi–waktu makin curam.${sign}`;
    }
    case "slowing-down":
      return `Kecepatan dan percepatan berlawanan arah, jadi kelajuan berkurang dari ${f(Math.abs(m.v0))} m/s menjadi ${f(Math.abs(vEnd))} m/s tanpa berbalik. Grafik posisi–waktu makin landai.`;
    case "reversing": {
      const turn = turningTime(m, duration)!;
      const distance = distanceTravelled(m, duration);
      const dx = displacement(m.x0, positionAt(m, duration));
      return `Percepatan berlawanan arah dengan kecepatan awal. Pada t = ${f(turn)} s benda berhenti sesaat, lalu berbalik dan makin cepat. Selama ${duration} s jaraknya ${f(distance)} m, tetapi perpindahannya ${f(dx)} m.`;
    }
  }
}

/** Titik grafik setiap 0,1 s. */
export function buildSeries(m: Motion, duration = SIM_DURATION_S) {
  const count = Math.round(duration * 10) + 1;
  return Array.from({ length: count }, (_, i) => {
    const t = i / 10;
    return { t, x: positionAt(m, t), v: velocityAt(m, t) };
  });
}

/** Batas lintasan simetris (±m) yang memuat seluruh gerak, agar nol tetap di tengah. */
export function trackBound(m: Motion, duration = SIM_DURATION_S): number {
  const times = [0, duration, turningTime(m, duration) ?? 0];
  const farthest = Math.max(...times.map((t) => Math.abs(positionAt(m, t))));
  return [5, 10, 15, 20, 25].find((b) => b >= farthest) ?? Math.ceil(farthest / 5) * 5;
}
