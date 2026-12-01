import { ColorTracker } from "./colorTracker";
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
    description: "Mencari gumpalan piksel dengan warna yang Anda pilih. Bukan Machine Learning.",
    create: () => new ColorTracker(),
  },
  {
    id: "object-detection",
    name: "Deteksi objek dengan Machine Learning (belum tersedia)",
    description: "Belum diimplementasikan.",
  },
];
