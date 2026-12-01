import { describe, expect, it } from "vitest";
import {
  averageAcceleration,
  averageSpeed,
  averageVelocity,
  classifyMotion,
  displacement,
  distanceTravelled,
  positionAt,
  turningTime,
  velocityAt,
} from "./kinematics";

const turnBack = { x0: 0, v0: 2, a: -1 };

describe("fungsi gerak", () => {
  it("posisi dan kecepatan mengikuti rumus percepatan tetap", () => {
    const m = { x0: 1, v0: 2, a: 0.5 };
    expect(positionAt(m, 4)).toBeCloseTo(13);
    expect(velocityAt(m, 4)).toBeCloseTo(4);
  });

  it("perpindahan bertanda", () => {
    expect(displacement(2, 5)).toBe(3);
    expect(displacement(5, 2)).toBe(-3);
  });

  it("jarak berbeda dari perpindahan saat benda berbalik", () => {
    expect(turningTime(turnBack, 4)).toBeCloseTo(2);
    expect(distanceTravelled(turnBack, 4)).toBeCloseTo(4);
    expect(displacement(positionAt(turnBack, 0), positionAt(turnBack, 4))).toBeCloseTo(0);
  });

  it("jarak tetap positif untuk gerak ke arah negatif", () => {
    expect(distanceTravelled({ x0: 3, v0: -1, a: 0 }, 4)).toBeCloseTo(4);
  });

  it("kelajuan, kecepatan, dan percepatan rata-rata", () => {
    expect(averageSpeed(4, 4)).toBe(1);
    expect(averageVelocity(-2, 4)).toBe(-0.5);
    expect(averageAcceleration(0.6, 3)).toBeCloseTo(0.2);
  });

  it("menolak selang waktu nol, negatif, atau data tidak valid", () => {
    expect(averageVelocity(1, 0)).toBeNull();
    expect(averageSpeed(1, -1)).toBeNull();
    expect(averageSpeed(-1, 1)).toBeNull();
    expect(averageAcceleration(NaN, 1)).toBeNull();
  });
});

describe("jenis gerak", () => {
  it.each([
    [{ x0: 0, v0: 0, a: 0 }, "rest"],
    [{ x0: 0, v0: -1, a: 0 }, "constant"],
    [{ x0: 0, v0: 0, a: -0.5 }, "speeding-up"],
    [{ x0: 0, v0: -1, a: -0.5 }, "speeding-up"],
    [{ x0: 0, v0: 2, a: -0.4 }, "slowing-down"],
    [{ x0: 0, v0: 2, a: -0.5 }, "slowing-down"], // tepat berhenti di akhir
    [turnBack, "reversing"],
  ])("%o adalah %s", (motion, expected) => {
    expect(classifyMotion(motion, 4)).toBe(expected);
  });
});
