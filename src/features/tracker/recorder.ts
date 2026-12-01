import type { Detection } from "../../lib/tracking/types";
import { elapsedSeconds } from "../../lib/physics/measurements";
import type { MotionSample } from "../../types/motion";

export const MAX_RECORDING_S = 60;
/** Di bawah ini rekaman dianggap terlalu singkat untuk dianalisis. */
export const MIN_SAMPLES = 5;

export type RecorderStatus = "idle" | "recording" | "paused" | "stopped";

/**
 * Mengumpulkan sampel dari deteksi nyata. Waktu memakai timestamp aktual; saat dijeda tidak ada
 * sampel, tetapi waktu tidak dipotong karena benda tetap berada dalam waktu nyata.
 * Frame tanpa deteksi tidak menghasilkan sampel (tidak diisi perkiraan).
 */
export class Recorder {
  status: RecorderStatus = "idle";
  samples: MotionSample[] = [];
  frames = 0;
  elapsed = 0;
  private startMs: number | null = null;

  start() {
    this.reset();
    this.status = "recording";
  }

  pause() {
    if (this.status === "recording") this.status = "paused";
  }

  resume() {
    if (this.status === "paused") this.status = "recording";
  }

  stop() {
    if (this.status === "recording" || this.status === "paused") this.status = "stopped";
  }

  reset() {
    this.status = "idle";
    this.samples = [];
    this.frames = 0;
    this.elapsed = 0;
    this.startMs = null;
  }

  addFrame(timestampMs: number, detection: Detection | null) {
    if (this.status !== "recording") return;
    this.startMs ??= timestampMs;
    const elapsed = elapsedSeconds(timestampMs, this.startMs);
    if (elapsed > MAX_RECORDING_S) {
      this.stop();
      return;
    }
    this.elapsed = elapsed;
    this.frames++;
    if (!detection) return;
    this.samples.push({
      timestampMs,
      elapsedSeconds: elapsed,
      xPixel: detection.x,
      yPixel: detection.y,
      trackingConfidence: detection.confidence,
    });
  }
}
