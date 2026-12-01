import { describe, expect, it } from "vitest";
import { niceScale } from "./chartScale";

describe("skala grafik", () => {
  it.each([[[-4, 2]], [[0.1, 1.3]], [[-21, 0]], [[2, 2]], [[0, 0]]])("%o: semua data masuk dan nol terlihat", (values) => {
    const { domain, ticks } = niceScale(values);
    expect(domain[0]).toBeLessThanOrEqual(Math.min(0, ...values));
    expect(domain[1]).toBeGreaterThanOrEqual(Math.max(0, ...values));
    expect(ticks).toContain(0);
    expect(ticks.length).toBeLessThanOrEqual(9);
  });
});
