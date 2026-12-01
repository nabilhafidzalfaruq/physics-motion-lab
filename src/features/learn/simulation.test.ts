import { describe, expect, it } from "vitest";
import { classifyMotion, positionAt } from "../../lib/physics/kinematics";
import { buildSeries, CONTROLS, explainMotion, SCENARIOS, SIM_DURATION_S, trackBound } from "./simulation";

describe("simulasi Belajar", () => {
  it("setiap skenario menghasilkan jenis gerak sesuai namanya", () => {
    const kinds = SCENARIOS.map((s) => classifyMotion(s.motion, SIM_DURATION_S));
    expect(kinds).toEqual(["constant", "speeding-up", "slowing-down", "reversing", "rest"]);
  });

  it("grafik mencakup 0 sampai 4 s", () => {
    const series = buildSeries(SCENARIOS[0].motion);
    expect(series).toHaveLength(41);
    expect(series[40].t).toBe(SIM_DURATION_S);
  });

  it("lintasan selalu memuat benda, juga pada nilai pengatur paling ekstrem", () => {
    const ends = CONTROLS.map((c) => [c.min, 0, c.max]);
    for (const x0 of ends[0])
      for (const v0 of ends[1])
        for (const a of ends[2]) {
          const m = { x0, v0, a };
          const bound = trackBound(m);
          for (const p of buildSeries(m)) expect(Math.abs(positionAt(m, p.t))).toBeLessThanOrEqual(bound + 1e-9);
          expect(explainMotion(m)).not.toContain("NaN");
        }
  });

  it("penjelasan berbalik arah membedakan jarak dan perpindahan", () => {
    const text = explainMotion({ x0: 0, v0: 2, a: -1 });
    expect(text).toContain("jaraknya 4,00 m");
    expect(text).toContain("perpindahannya 0,00 m");
  });
});
