import { ColorTracker } from "./colorTracker";
import { MlObjectTracker } from "./mlTracker";
import type { Tracker } from "./types";

export type TrackingMethod = {
  id: string;
  name: string;
  description: string;
  /** Tidak ada = belum diimplementasikan */
  create?: () => Tracker;
};

export const TRACKING_METHODS: readonly TrackingMethod[] = [
  {
    id: "color",
    name: "Pelacakan warna",
    description: "Mencari gumpalan piksel dengan warna yang Anda pilih. Bekerja offline dan bukan Machine Learning.",
    create: () => new ColorTracker(),
  },
  {
    id: "object-detection",
    name: "Deteksi objek ML (TensorFlow.js COCO-SSD)",
    description:
      "Deteksi objek umum memakai model COCO-SSD (lite_mobilenet_v2) di browser. Membutuhkan unduhan model ~5–15 MB saat pertama kali dimuat.",
    create: () => new MlObjectTracker(),
  },
];
