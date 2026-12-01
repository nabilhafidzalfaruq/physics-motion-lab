import { isCalibrated } from "../../lib/physics/calibration";
import { positionOf } from "../../lib/physics/measurements";
import type { Calibration, MotionAxis, MotionDataset } from "../../types/motion";
import type { Recorder } from "./recorder";

export function buildCameraDataset(
  recorder: Pick<Recorder, "samples" | "frames">,
  options: { axis: MotionAxis; frameHeight: number; calibration?: Calibration; now?: Date },
): MotionDataset {
  const { axis, frameHeight, calibration, now = new Date() } = options;
  const dataset: MotionDataset = {
    source: "camera",
    label: "Data Kamera: pelacakan warna",
    samples: recorder.samples,
    calibration,
    axis,
    frameHeight,
    quality: { frames: recorder.frames, detected: recorder.samples.length },
    createdAt: now.toISOString(),
  };
  if (!isCalibrated(calibration)) return dataset;
  return { ...dataset, samples: recorder.samples.map((s) => ({ ...s, positionMeters: positionOf(s, dataset)! })) };
}
