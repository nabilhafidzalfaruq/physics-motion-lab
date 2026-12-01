import { describe, expect, it } from "vitest";
import { ColorTracker, hueDistance, rgbToHsv } from "./colorTracker";
import type { Frame } from "./types";

type Rect = { x: number; y: number; w: number; h: number; rgb: [number, number, number] };

function frame(rects: Rect[], width = 160, height = 120): Frame {
  const data = new Uint8ClampedArray(width * height * 4).fill(128);
  for (const { x, y, w, h, rgb } of rects)
    for (let py = y; py < y + h; py++)
      for (let px = x; px < x + w; px++) data.set([...rgb, 255], (py * width + px) * 4);
  return { data, width, height };
}

const RED: [number, number, number] = [220, 30, 40];
const square = (x: number, y: number, size = 20, rgb = RED): Rect => ({ x, y, w: size, h: size, rgb });

function trackerOn(f: Frame, x: number, y: number) {
  const tracker = new ColorTracker();
  expect(tracker.selectTarget(f, x, y)).toBeNull();
  return tracker;
}

describe("konversi warna", () => {
  it("rona dan jarak rona melingkar", () => {
    expect(rgbToHsv(255, 0, 0)).toEqual({ h: 0, s: 1, v: 1 });
    expect(rgbToHsv(0, 255, 0).h).toBe(120);
    expect(hueDistance(355, 5)).toBe(10);
  });
});

describe("pelacakan warna", () => {
  it("menemukan pusat benda yang benar-benar ada di gambar", () => {
    const tracker = trackerOn(frame([square(10, 40)]), 20, 50);
    const found = tracker.detect(frame([square(90, 60)]))!;
    expect(found.x).toBeCloseTo(99.5);
    expect(found.y).toBeCloseTo(69.5);
    expect(found.confidence).toBe(1);
    expect(found.box).toEqual({ x: 90, y: 60, width: 20, height: 20 });
  });

  it("mengembalikan null bila benda hilang", () => {
    const tracker = trackerOn(frame([square(10, 40)]), 20, 50);
    expect(tracker.detect(frame([]))).toBeNull();
    expect(tracker.detect(frame([square(10, 40, 20, [30, 60, 220])]))).toBeNull();
  });

  it("tetap mengikuti benda terdekat bila ada benda sewarna lain", () => {
    const tracker = trackerOn(frame([square(10, 40)]), 20, 50);
    const found = tracker.detect(frame([square(14, 40), square(110, 40, 26)]))!;
    expect(found.x).toBeLessThan(40);
    expect(found.confidence).toBeLessThan(0.6);
  });

  it("menolak titik abu-abu dan latar kebiruan yang pucat", () => {
    expect(new ColorTracker().selectTarget(frame([]), 50, 50)).toContain("terlalu pucat");
    const slate = frame([{ x: 0, y: 0, w: 160, h: 120, rgb: [40, 50, 60] }]);
    expect(new ColorTracker().selectTarget(slate, 50, 50)).toContain("terlalu pucat");
    expect(new ColorTracker().detect(frame([square(10, 10)]))).toBeNull();
  });

  it("tidak menganggap latar sewarna sebagai benda", () => {
    const background = frame([{ x: 0, y: 0, w: 160, h: 120, rgb: RED }]);
    expect(trackerOn(background, 50, 50).detect(background)).toBeNull();
  });
});
