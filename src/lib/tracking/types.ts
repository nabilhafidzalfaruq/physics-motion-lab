/** Antarmuka adapter pelacakan. Metode baru cukup memenuhi `Tracker`. */
export type Frame = { data: Uint8ClampedArray; width: number; height: number };

export type Detection = {
  /** Pusat objek dalam piksel gambar yang diproses */
  x: number;
  y: number;
  /** 0–1 */
  confidence: number;
  box: { x: number; y: number; width: number; height: number };
};

export type MlLoadStatus = "idle" | "loading" | "ready" | "error";

export interface Tracker {
  /** Memilih objek pada titik (x, y). Mengembalikan pesan bila gagal, null bila berhasil. */
  selectTarget(frame: Frame, x: number, y: number): string | null;
  /** Versi asinkron untuk pelacak berbasis ML. */
  selectTargetAsync?(frame: Frame, x: number, y: number): Promise<string | null>;
  /** Warna target sebagai CSS, atau null bila belum ada target (atau bukan pelacak warna). */
  targetColor(): string | null;
  /** Keterangan target yang sedang dilacak (misalnya kelas objek ML), atau null bila belum dipilih. */
  targetLabel?(): string | null;
  /** Apakah target pelacakan sudah siap dipakai untuk merekam. */
  hasTarget?(): boolean;
  /** 0–100 */
  setSensitivity(value: number): void;
  detect(frame: Frame): Detection | null;
  /** Versi asinkron untuk pelacak berbasis ML agar tidak memblokir frame video. */
  detectAsync?(frame: Frame): Promise<Detection | null>;
  /** Apakah tracker ini memerlukan pemuatan model ML eksternal. */
  readonly requiresModelLoad?: boolean;
  loadModel?(onProgress?: (statusText: string) => void): Promise<void>;
  getModelStatus?(): { status: MlLoadStatus; detail: string };
  reset(): void;
}
