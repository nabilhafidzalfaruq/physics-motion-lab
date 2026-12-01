/**
 * Pelacakan berdasarkan warna (HSV) dan gumpalan piksel terhubung.
 * Ini pengolahan citra klasik, BUKAN Machine Learning.
 */
import type { Detection, Frame, Tracker } from "./types";

type Hsv = { h: number; s: number; v: number };

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max / 255 };
}

export const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

type Blob = { area: number; sumX: number; sumY: number; minX: number; maxX: number; minY: number; maxY: number };

const PICK_RADIUS = 4;

export class ColorTracker implements Tracker {
  private target: Hsv | null = null;
  private sensitivity = 50;
  private last: { x: number; y: number } | null = null;

  selectTarget(frame: Frame, x: number, y: number): string | null {
    let sin = 0;
    let cos = 0;
    let s = 0;
    let v = 0;
    let colored = 0;
    let total = 0;
    for (let py = Math.round(y) - PICK_RADIUS; py <= Math.round(y) + PICK_RADIUS; py++) {
      for (let px = Math.round(x) - PICK_RADIUS; px <= Math.round(x) + PICK_RADIUS; px++) {
        if (px < 0 || py < 0 || px >= frame.width || py >= frame.height) continue;
        total++;
        const i = (py * frame.width + px) * 4;
        const hsv = rgbToHsv(frame.data[i], frame.data[i + 1], frame.data[i + 2]);
        if (hsv.s < 0.4 || hsv.v < 0.25) continue;
        colored++;
        sin += Math.sin((hsv.h * Math.PI) / 180);
        cos += Math.cos((hsv.h * Math.PI) / 180);
        s += hsv.s;
        v += hsv.v;
      }
    }
    if (total === 0 || colored < total / 2) {
      return "Warna di titik itu terlalu pucat atau gelap. Pilih benda berwarna mencolok atau tambah cahaya.";
    }
    this.target = { h: ((Math.atan2(sin, cos) * 180) / Math.PI + 360) % 360, s: s / colored, v: v / colored };
    this.last = { x, y };
    return null;
  }

  targetColor(): string | null {
    if (!this.target) return null;
    const { h, s, v } = this.target;
    const l = v * (1 - s / 2);
    const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
    return `hsl(${Math.round(h)} ${Math.round(sl * 100)}% ${Math.round(l * 100)}%)`;
  }

  setSensitivity(value: number) {
    this.sensitivity = Math.min(100, Math.max(0, value));
  }

  reset() {
    this.target = null;
    this.last = null;
  }

  detect(frame: Frame): Detection | null {
    if (!this.target) return null;
    const { data, width, height } = frame;
    const mask = this.buildMask(frame, this.target);
    const size = width * height;
    const minArea = Math.max(20, size * 0.0005);
    const stack = new Int32Array(size);
    const blobs: Blob[] = [];
    let matched = 0;

    for (let start = 0; start < data.length / 4; start++) {
      if (mask[start] !== 1) continue;
      const blob: Blob = { area: 0, sumX: 0, sumY: 0, minX: width, maxX: 0, minY: height, maxY: 0 };
      let top = 0;
      stack[top++] = start;
      mask[start] = 2;
      while (top > 0) {
        const p = stack[--top];
        const x = p % width;
        const y = (p - x) / width;
        blob.area++;
        blob.sumX += x;
        blob.sumY += y;
        if (x < blob.minX) blob.minX = x;
        if (x > blob.maxX) blob.maxX = x;
        if (y < blob.minY) blob.minY = y;
        if (y > blob.maxY) blob.maxY = y;
        if (x > 0 && mask[p - 1] === 1) (mask[p - 1] = 2), (stack[top++] = p - 1);
        if (x < width - 1 && mask[p + 1] === 1) (mask[p + 1] = 2), (stack[top++] = p + 1);
        if (y > 0 && mask[p - width] === 1) (mask[p - width] = 2), (stack[top++] = p - width);
        if (y < height - 1 && mask[p + width] === 1) (mask[p + width] = 2), (stack[top++] = p + width);
      }
      matched += blob.area;
      if (blob.area >= minArea) blobs.push(blob);
    }

    if (blobs.length === 0) return null;
    const largest = blobs.reduce((a, b) => (b.area > a.area ? b : a));
    let chosen = largest;
    if (this.last) {
      const { x, y } = this.last;
      const gap = (b: Blob) => Math.hypot(b.sumX / b.area - x, b.sumY / b.area - y);
      // di antara gumpalan yang cukup besar, ambil yang terdekat dengan posisi sebelumnya
      chosen = blobs.filter((b) => b.area >= largest.area * 0.35).reduce((a, b) => (gap(b) < gap(a) ? b : a));
    }
    // gumpalan yang memenuhi sebagian besar gambar hampir pasti latar belakang
    if (chosen.area > size * 0.35) return null;

    const x = chosen.sumX / chosen.area;
    const y = chosen.sumY / chosen.area;
    this.last = { x, y };
    return {
      x,
      y,
      confidence: chosen.area / matched,
      box: { x: chosen.minX, y: chosen.minY, width: chosen.maxX - chosen.minX + 1, height: chosen.maxY - chosen.minY + 1 },
    };
  }

  private buildMask({ data, width, height }: Frame, target: Hsv): Uint8Array {
    const hueTolerance = 8 + this.sensitivity * 0.32;
    const minS = Math.max(0.2, target.s - (0.15 + this.sensitivity * 0.004));
    const minV = Math.max(0.12, target.v - (0.2 + this.sensitivity * 0.005));
    const mask = new Uint8Array(width * height);
    for (let p = 0, i = 0; p < mask.length; p++, i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      if (max < minV * 255 || max - min < minS * max) continue;
      if (hueDistance(rgbToHsv(r, g, b).h, target.h) <= hueTolerance) mask[p] = 1;
    }
    return mask;
  }
}
