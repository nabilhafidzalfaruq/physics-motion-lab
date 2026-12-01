/** Fungsi fisika murni untuk gerak lurus pada satu sumbu. Satuan SI: m, s, m/s, m/s². */

export type Motion = {
  x0: number; // posisi awal (m)
  v0: number; // kecepatan awal (m/s)
  a: number; // percepatan tetap (m/s²)
};

export type MotionCharacter = "rest" | "constant" | "speeding-up" | "slowing-down" | "reversing";

const EPSILON = 1e-9;

export const positionAt = ({ x0, v0, a }: Motion, t: number) => x0 + v0 * t + 0.5 * a * t * t;

export const velocityAt = ({ v0, a }: Motion, t: number) => v0 + a * t;

/** Δx = x_akhir − x_awal */
export const displacement = (xStart: number, xEnd: number) => xEnd - xStart;

/** Saat benda berhenti sesaat lalu berbalik di dalam selang (0, duration), atau null. */
export function turningTime({ v0, a }: Motion, duration: number): number | null {
  if (Math.abs(a) < EPSILON) return null;
  const t = -v0 / a;
  return t > EPSILON && t < duration - EPSILON ? t : null;
}

/** Panjang lintasan yang ditempuh dari t = 0 sampai t, termasuk bila benda berbalik. */
export function distanceTravelled(motion: Motion, t: number): number {
  const start = positionAt(motion, 0);
  const end = positionAt(motion, t);
  const turn = turningTime(motion, t);
  if (turn === null) return Math.abs(end - start);
  const peak = positionAt(motion, turn);
  return Math.abs(peak - start) + Math.abs(end - peak);
}

/** Hasil bagi per selang waktu; null bila selang waktu tidak valid. */
function rate(change: number, duration: number): number | null {
  if (!Number.isFinite(change) || !Number.isFinite(duration) || duration <= 0) return null;
  return change / duration;
}

/** kelajuan rata-rata = jarak total / waktu total (skalar) */
export const averageSpeed = (distance: number, duration: number) =>
  distance < 0 ? null : rate(distance, duration);

/** kecepatan rata-rata = Δx / Δt (vektor, bertanda) */
export const averageVelocity = (deltaX: number, deltaT: number) => rate(deltaX, deltaT);

/** percepatan rata-rata = Δv / Δt */
export const averageAcceleration = (deltaV: number, deltaT: number) => rate(deltaV, deltaT);

export function classifyMotion(motion: Motion, duration: number): MotionCharacter {
  const { v0, a } = motion;
  if (Math.abs(a) < EPSILON) return Math.abs(v0) < EPSILON ? "rest" : "constant";
  if (Math.abs(v0) < EPSILON || v0 * a > 0) return "speeding-up";
  return turningTime(motion, duration) === null ? "slowing-down" : "reversing";
}
