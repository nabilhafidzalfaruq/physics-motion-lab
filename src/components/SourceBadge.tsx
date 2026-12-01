import type { MotionDataset } from "../types/motion";

export function SourceBadge({ source }: { source: MotionDataset["source"] }) {
  return (
    <span className={`badge badge--${source}`}>
      {source === "simulation" ? "Data Simulasi" : "Data Kamera"}
    </span>
  );
}
