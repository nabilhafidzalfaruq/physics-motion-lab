/**
 * Pelacakan objek berbasis Machine Learning (TensorFlow.js + COCO-SSD).
 * Dimuat hanya saat pengguna memilih metode ini dan menekan "Muat model ML".
 */
import type { Detection, Frame, MlLoadStatus, Tracker } from "./types";

export type CocoSsdPrediction = {
  bbox: [number, number, number, number]; // [x, y, width, height]
  class: string;
  score: number;
};

export type ObjectDetectorLike = {
  detect: (
    input: HTMLCanvasElement | ImageData | Frame,
    maxNumBoxes?: number,
    minScore?: number,
  ) => Promise<CocoSsdPrediction[]>;
};

export type MlDetectorLoader = (onProgress?: (statusText: string) => void) => Promise<ObjectDetectorLike>;

const TFJS_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
const COCO_SSD_URL = "https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js";

const CLASS_NAMES_ID: Record<string, string> = {
  person: "orang",
  "sports ball": "bola",
  bottle: "botol",
  cup: "gelas/cangkir",
  "cell phone": "ponsel",
  book: "buku",
  apple: "apel",
  orange: "jeruk",
  banana: "pisang",
  laptop: "laptop",
  mouse: "tetikus",
  remote: "remot",
  scissors: "gunting",
  backpack: "tas",
  car: "mobil",
  bicycle: "sepeda",
};

export function translateCocoClass(className: string): string {
  const id = CLASS_NAMES_ID[className];
  return id ? `${id} (${className})` : className;
}

type GlobalWithTf = typeof globalThis & {
  tf?: unknown;
  cocoSsd?: {
    load: (config?: { base?: string }) => Promise<ObjectDetectorLike>;
  };
};

let cachedModelPromise: Promise<ObjectDetectorLike> | null = null;

function loadScriptOnce(src: string): Promise<void> {
  if (typeof document === "undefined") {
    return Promise.reject(new Error("Lingkungan tanpa DOM tidak dapat memuat skrip browser."));
  }
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing) {
    if (existing.dataset.loaded === "true") return Promise.resolve();
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Gagal memuat ${src}`)), { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true },
    );
    script.addEventListener("error", () => reject(new Error(`Gagal mengunduh ${src}`)), { once: true });
    document.head.appendChild(script);
  });
}

export const loadBrowserCocoSsd: MlDetectorLoader = async (onProgress) => {
  if (cachedModelPromise) return cachedModelPromise;

  const task = (async () => {
    const g = globalThis as GlobalWithTf;
    if (!g.tf) {
      onProgress?.("Mengunduh runtime TensorFlow.js...");
      await loadScriptOnce(TFJS_URL);
    }
    if (!g.cocoSsd) {
      onProgress?.("Mengunduh modul deteksi objek COCO-SSD...");
      await loadScriptOnce(COCO_SSD_URL);
    }
    if (!g.cocoSsd) {
      throw new Error("Modul cocoSsd tidak tersedia setelah diunduh.");
    }
    onProgress?.("Mengunduh bobot model lite_mobilenet_v2...");
    const model = await g.cocoSsd.load({ base: "lite_mobilenet_v2" });
    onProgress?.("Model ML siap digunakan.");
    return model;
  })();

  cachedModelPromise = task.catch((err) => {
    cachedModelPromise = null;
    throw err;
  });
  return cachedModelPromise;
};

export class MlObjectTracker implements Tracker {
  readonly requiresModelLoad = true;
  private readonly loader: MlDetectorLoader;
  private detector: ObjectDetectorLike | null = null;
  private loadStatus: MlLoadStatus = "idle";
  private loadDetail = "Model belum dimuat. Tekan tombol untuk mengunduh TensorFlow.js + COCO-SSD (~5–15 MB).";
  private sensitivity = 75;
  private targetClass: string | null = null;
  private lastCenter: { x: number; y: number } | null = null;
  private lastScore: number | null = null;
  private workCanvas: HTMLCanvasElement | null = null;

  constructor(loader: MlDetectorLoader = loadBrowserCocoSsd) {
    this.loader = loader;
  }

  getModelStatus(): { status: MlLoadStatus; detail: string } {
    return { status: this.loadStatus, detail: this.loadDetail };
  }

  async loadModel(onProgress?: (statusText: string) => void): Promise<void> {
    if (this.detector) {
      this.loadStatus = "ready";
      this.loadDetail = "Model ML (COCO-SSD) siap digunakan.";
      onProgress?.(this.loadDetail);
      return;
    }
    this.loadStatus = "loading";
    this.loadDetail = "Menyiapkan unduhan model ML...";
    onProgress?.(this.loadDetail);

    try {
      this.detector = await this.loader((msg) => {
        this.loadDetail = msg;
        onProgress?.(msg);
      });
      this.loadStatus = "ready";
      this.loadDetail = "Model ML (COCO-SSD) siap. Klik objek pada gambar atau pilih otomatis.";
      onProgress?.(this.loadDetail);
    } catch (error) {
      this.detector = null;
      this.loadStatus = "error";
      const reason = error instanceof Error ? error.message : "Gagal memuat model";
      this.loadDetail = `Gagal memuat model ML (${reason}). Periksa koneksi internet atau beralih ke Pelacakan warna.`;
      onProgress?.(this.loadDetail);
      throw error;
    }
  }

  private minScore(): number {
    // sensitivitas 0 -> 0.75 (ketat), 75 -> 0.338, 100 -> 0.20 (longgar)
    return Number((0.75 - (this.sensitivity / 100) * 0.55).toFixed(3));
  }

  private toDetectorInput(frame: Frame): HTMLCanvasElement | Frame {
    if (typeof document === "undefined" || typeof ImageData === "undefined") {
      return frame;
    }
    this.workCanvas ??= document.createElement("canvas");
    if (this.workCanvas.width !== frame.width || this.workCanvas.height !== frame.height) {
      this.workCanvas.width = frame.width;
      this.workCanvas.height = frame.height;
    }
    const ctx = this.workCanvas.getContext("2d");
    if (!ctx) return frame;
    const img = new ImageData(new Uint8ClampedArray(frame.data), frame.width, frame.height);
    ctx.putImageData(img, 0, 0);
    return this.workCanvas;
  }

  setSensitivity(value: number): void {
    this.sensitivity = Math.min(100, Math.max(0, value));
  }

  targetColor(): string | null {
    return null;
  }

  targetLabel(): string | null {
    if (!this.targetClass) return null;
    const label = translateCocoClass(this.targetClass);
    return this.lastScore !== null ? `${label} · keyakinan ${Math.round(this.lastScore * 100)}%` : label;
  }

  hasTarget(): boolean {
    return this.detector !== null && this.targetClass !== null;
  }

  selectTarget(): string | null {
    return "Gunakan pemilih target asinkron untuk pelacakan ML.";
  }

  async selectTargetAsync(frame: Frame, x: number, y: number): Promise<string | null> {
    if (!this.detector) {
      return "Model ML belum dimuat. Tekan Muat model ML terlebih dahulu.";
    }
    const predictions = await this.detector.detect(this.toDetectorInput(frame), 10, this.minScore());
    if (predictions.length === 0) {
      return "Belum ada objek yang dikenali model COCO-SSD pada frame ini. Gunakan benda umum (bola, botol, gelas, ponsel, buku) atau naikkan sensitivitas.";
    }

    const pad = 12;
    const containing = predictions.filter(({ bbox: [bx, by, bw, bh] }) => {
      return x >= bx - pad && x <= bx + bw + pad && y >= by - pad && y <= by + bh + pad;
    });

    let chosen: CocoSsdPrediction | null = null;
    if (containing.length > 0) {
      // Pilih kotak terkecil yang mengandung titik klik (paling spesifik)
      chosen = containing.reduce((a, b) => (b.bbox[2] * b.bbox[3] < a.bbox[2] * a.bbox[3] ? b : a));
    } else {
      const maxReach = Math.max(frame.width, frame.height) * 0.25;
      const centerDist = (p: CocoSsdPrediction) =>
        Math.hypot(p.bbox[0] + p.bbox[2] / 2 - x, p.bbox[1] + p.bbox[3] / 2 - y);
      const nearest = predictions.reduce((a, b) => (centerDist(b) < centerDist(a) ? b : a));
      if (centerDist(nearest) <= maxReach) {
        chosen = nearest;
      }
    }

    if (!chosen) {
      return "Tidak ada objek terdeteksi di dekat titik klik. Klik tepat di benda atau tekan Pilih objek otomatis.";
    }

    this.targetClass = chosen.class;
    this.lastScore = chosen.score;
    this.lastCenter = {
      x: chosen.bbox[0] + chosen.bbox[2] / 2,
      y: chosen.bbox[1] + chosen.bbox[3] / 2,
    };
    return null;
  }

  async selectBestTargetAsync(frame: Frame): Promise<string | null> {
    if (!this.detector) {
      return "Model ML belum dimuat. Tekan Muat model ML terlebih dahulu.";
    }
    const predictions = await this.detector.detect(this.toDetectorInput(frame), 10, this.minScore());
    if (predictions.length === 0) {
      return "Belum ada benda yang dikenali model pada frame ini. Dekatkan benda, tambah cahaya, atau naikkan sensitivitas deteksi.";
    }
    // Pemilihan otomatis ditujukan untuk benda eksperimen. Orang masih dapat dipilih
    // dengan klik langsung, tetapi tidak mengalahkan benda hanya karena skornya tinggi.
    const objects = predictions.filter((prediction) => prediction.class !== "person");
    if (objects.length === 0) {
      return "Model hanya mendeteksi orang pada frame ini. Klik tepat pada benda, naikkan sensitivitas, atau gunakan benda yang dikenali COCO-SSD (misalnya botol, gelas, buku, atau bola).";
    }
    const best = objects.reduce((a, b) => (b.score > a.score ? b : a));
    this.targetClass = best.class;
    this.lastScore = best.score;
    this.lastCenter = {
      x: best.bbox[0] + best.bbox[2] / 2,
      y: best.bbox[1] + best.bbox[3] / 2,
    };
    return null;
  }

  detect(): Detection | null {
    return null;
  }

  async detectAsync(frame: Frame): Promise<Detection | null> {
    if (!this.detector || !this.targetClass) return null;
    const predictions = await this.detector.detect(this.toDetectorInput(frame), 10, this.minScore());
    const matches = predictions.filter((p) => p.class === this.targetClass);
    if (matches.length === 0) return null;

    let chosen = matches[0];
    if (this.lastCenter && matches.length > 1) {
      const { x, y } = this.lastCenter;
      const dist = (p: CocoSsdPrediction) =>
        Math.hypot(p.bbox[0] + p.bbox[2] / 2 - x, p.bbox[1] + p.bbox[3] / 2 - y);
      chosen = matches.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    }

    const [bx, by, bw, bh] = chosen.bbox;
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    this.lastCenter = { x: cx, y: cy };
    this.lastScore = chosen.score;

    return {
      x: cx,
      y: cy,
      confidence: chosen.score,
      box: { x: bx, y: by, width: bw, height: bh },
    };
  }

  reset(): void {
    this.targetClass = null;
    this.lastCenter = null;
    this.lastScore = null;
  }
}
