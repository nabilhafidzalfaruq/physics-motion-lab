/** Satu sampel pengamatan. Waktu selalu ada; koordinat piksel hanya dari kamera. */
export type MotionSample = {
  timestampMs: number;
  elapsedSeconds: number;
  /** Hanya diisi data kamera. Data simulasi tidak mengarang koordinat piksel. */
  xPixel?: number;
  yPixel?: number;
  /** Posisi fisik (meter): hasil kalibrasi kamera atau rumus simulasi. */
  positionMeters?: number;
  trackingConfidence?: number;
};

export type Calibration = {
  referencePixels: number;
  referenceLengthMeters: number;
  metersPerPixel: number;
  calibrated: boolean;
};

export type MotionDataset = {
  source: "camera" | "simulation";
  label: string;
  samples: MotionSample[];
  calibration?: Calibration;
  /** Data kamera: sumbu gerak yang dipilih (bawaan "x") */
  axis?: MotionAxis;
  /** Data kamera: tinggi gambar (px), agar sumbu Y positif ke atas dari tepi bawah */
  frameHeight?: number;
  /** Data kamera: jumlah frame yang diproses dan yang objeknya terdeteksi */
  quality?: { frames: number; detected: number };
  createdAt: string;
};

export type MotionAxis = "x" | "y";

export type MotionKind = "constant" | "accelerating" | "decelerating" | "stop-and-go" | "round-trip";
