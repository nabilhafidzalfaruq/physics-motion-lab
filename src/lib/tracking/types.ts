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

export interface Tracker {
  /** Memilih objek pada titik (x, y). Mengembalikan pesan bila gagal, null bila berhasil. */
  selectTarget(frame: Frame, x: number, y: number): string | null;
  /** Warna target sebagai CSS, atau null bila belum ada target */
  targetColor(): string | null;
  /** 0–100 */
  setSensitivity(value: number): void;
  detect(frame: Frame): Detection | null;
  reset(): void;
}
