/** Menghubungkan frame kamera, adapter tracker, perekam, dan overlay. */
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { positionOf, unitOf } from "../../lib/physics/measurements";
import { assessQuality, type FrameResult, type QualityLevel } from "../../lib/tracking/quality";
import type { Detection, Frame, Tracker } from "../../lib/tracking/types";
import type { Calibration, MotionAxis, MotionDataset, MotionSample } from "../../types/motion";
import { buildCameraDataset } from "./buildDataset";
import { drawOverlay, type Point } from "./overlay";
import { MIN_SAMPLES, Recorder, type RecorderStatus } from "./recorder";

const PROCESS_WIDTH = 480;

/** Browser lama belum punya requestVideoFrameCallback; saat itu dipakai requestAnimationFrame. */
function supportsFrameCallback(video: HTMLVideoElement): boolean {
  return typeof (video as Partial<HTMLVideoElement>).requestVideoFrameCallback === "function";
}

export type LiveView = {
  recording: RecorderStatus;
  detected: boolean;
  quality: QualityLevel;
  position: number | null;
  lastStepDistance: number | null;
  intervalSpeed: number | null;
  distanceTraveled: number;
  unit: "m" | "px";
  elapsed: number;
  averageVelocity: number | null;
  samples: number;
};

const IDLE: LiveView = {
  recording: "idle",
  detected: false,
  quality: "lost",
  position: null,
  lastStepDistance: null,
  intervalSpeed: null,
  distanceTraveled: 0,
  unit: "px",
  elapsed: 0,
  averageVelocity: null,
  samples: 0,
};

type Options = {
  active: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  overlayRef: RefObject<HTMLCanvasElement | null>;
  tracker: Tracker;
  axis: MotionAxis;
  calibration?: Calibration;
  reference: Point[];
  onFrameSizeChange: () => void;
  onFinished: (dataset: MotionDataset | null, sampleCount: number) => void;
};

export function useTrackerSession(options: Options) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const [recorder] = useState(() => new Recorder());
  const [live, setLive] = useState<LiveView>(IDLE);
  const frameRef = useRef<Frame | null>(null);
  const recentRef = useRef<FrameResult[]>([]);
  const detectionRef = useRef<Detection | null>(null);
  const lastUiRef = useRef(0);
  const reportedRef = useRef(true); // true = tidak ada rekaman yang menunggu dilaporkan
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inFlightRef = useRef(false);
  const inFlightIdRef = useRef(0);
  const asyncGenerationRef = useRef(0);

  const snapshot = useCallback((): LiveView => {
    const { axis, calibration } = optionsRef.current;
    const frameHeight = frameRef.current?.height ?? 0;
    const context: MotionDataset = { source: "camera", label: "", samples: [], createdAt: "", axis, frameHeight, calibration };
    const position = (s: MotionSample) => positionOf(s, context);
    const detection = detectionRef.current;
    const [first, last] = [recorder.samples[0], recorder.samples[recorder.samples.length - 1]];
    const previous = recorder.samples.length > 1 ? recorder.samples[recorder.samples.length - 2] : null;
    const dt = first && last ? last.elapsedSeconds - first.elapsedSeconds : 0;
    const lastInterval = previous && last ? last.elapsedSeconds - previous.elapsedSeconds : 0;
    const previousPosition = previous ? position(previous) : null;
    const lastPosition = last ? position(last) : null;
    const lastStepDistance =
      previousPosition !== null && lastPosition !== null ? Math.abs(lastPosition - previousPosition) : null;
    let distanceTraveled = 0;
    for (let i = 1; i < recorder.samples.length; i++) {
      const previousPosition = position(recorder.samples[i - 1]);
      const currentPosition = position(recorder.samples[i]);
      if (previousPosition !== null && currentPosition !== null) {
        distanceTraveled += Math.abs(currentPosition - previousPosition);
      }
    }
    return {
      recording: recorder.status,
      detected: detection !== null,
      quality: assessQuality(recentRef.current, frameRef.current?.width ?? PROCESS_WIDTH),
      position: detection ? position({ timestampMs: 0, elapsedSeconds: 0, xPixel: detection.x, yPixel: detection.y }) : null,
      lastStepDistance,
      intervalSpeed: lastStepDistance !== null && lastInterval > 0 ? lastStepDistance / lastInterval : null,
      distanceTraveled,
      unit: unitOf(context),
      elapsed: recorder.elapsed,
      averageVelocity: dt > 0 ? (position(last)! - position(first)!) / dt : null,
      samples: recorder.samples.length,
    };
  }, [recorder]);

  const redraw = useCallback(() => {
    const { overlayRef, reference, axis } = optionsRef.current;
    const ctx = overlayRef.current?.getContext("2d");
    if (!ctx) return;
    const trail =
      recorder.status === "idle"
        ? recentRef.current.slice(-20).flatMap((r) => (r ? [r] : []))
        : recorder.samples.map((s) => ({ x: s.xPixel!, y: s.yPixel! }));
    drawOverlay(ctx, { detection: detectionRef.current, trail, reference, axis });
  }, [recorder]);

  /** Melaporkan rekaman yang baru berhenti, satu kali saja. */
  const report = useCallback(() => {
    if (reportedRef.current || recorder.status !== "stopped") return;
    reportedRef.current = true;
    const { axis, calibration, onFinished } = optionsRef.current;
    const dataset =
      recorder.samples.length >= MIN_SAMPLES
        ? buildCameraDataset(recorder, { axis, calibration, frameHeight: frameRef.current?.height ?? 0 })
        : null;
    onFinished(dataset, recorder.samples.length);
  }, [recorder]);

  const command = useCallback(
    (action: "start" | "pause" | "resume" | "stop" | "reset") => {
      // Jangan biarkan inferensi yang dimulai pada sesi/keadaan rekaman sebelumnya
      // menyumbang sampel setelah mulai, jeda, lanjut, stop, atau reset.
      asyncGenerationRef.current++;
      recorder[action]();
      if (action === "start") reportedRef.current = false;
      if (action === "reset") reportedRef.current = true;
      report();
      setLive(snapshot());
      redraw();
    },
    [recorder, report, snapshot, redraw],
  );

  const processFrame = useCallback(
    (timestamp: number) => {
      const { videoRef, overlayRef, tracker, onFrameSizeChange } = optionsRef.current;
      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || !overlay || video.readyState < 2 || !video.videoWidth) return;
      const width = Math.min(PROCESS_WIDTH, video.videoWidth);
      const height = Math.round((video.videoHeight * width) / video.videoWidth);
      if (overlay.width !== width || overlay.height !== height) {
        const hadFrame = frameRef.current !== null;
        overlay.width = width;
        overlay.height = height;
        if (hadFrame) {
          command("stop");
          onFrameSizeChange();
        }
      }
      canvasRef.current ??= document.createElement("canvas");
      const canvas = canvasRef.current;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, width, height);
      const frame = ctx.getImageData(0, 0, width, height);
      frameRef.current = frame;

      const targetReady = tracker.hasTarget ? tracker.hasTarget() : tracker.targetColor() !== null;
      const detectAsync = tracker.detectAsync;
      if (!targetReady) {
        detectionRef.current = null;
      } else if (detectAsync) {
        if (!inFlightRef.current) {
          inFlightRef.current = true;
          const requestId = ++inFlightIdRef.current;
          const generation = asyncGenerationRef.current;
          const activeTracker = tracker;
          const capturedAt = timestamp;
          detectAsync
            .call(activeTracker, frame)
            .then((detection) => {
              // A target change, camera release, or method switch invalidates old in-flight work.
              if (generation !== asyncGenerationRef.current) return;
              if (!optionsRef.current.active || optionsRef.current.tracker !== activeTracker) return;
              const stillReady = activeTracker.hasTarget ? activeTracker.hasTarget() : activeTracker.targetColor() !== null;
              if (!stillReady) return;
              detectionRef.current = detection;
              recentRef.current = [...recentRef.current.slice(-29), detection];
              recorder.addFrame(capturedAt, detection);
              report();
              redraw();
              setLive(snapshot());
            })
            .catch(() => {
              // Abaikan error frame tunggal agar loop video tetap berjalan
            })
            .finally(() => {
              if (inFlightIdRef.current === requestId) inFlightRef.current = false;
            });
        }
      } else {
        const detection = tracker.detect(frame);
        detectionRef.current = detection;
        recentRef.current = [...recentRef.current.slice(-29), detection];
        recorder.addFrame(timestamp, detection);
        report(); // berhenti otomatis di batas durasi
      }
      redraw();
      if (timestamp - lastUiRef.current >= 100) {
        lastUiRef.current = timestamp;
        setLive(snapshot());
      }
    },
    [recorder, command, report, redraw, snapshot],
  );

  const { active } = options;
  useEffect(() => {
    if (!active) return;
    const video = optionsRef.current.videoRef.current!;
    const perFrame = supportsFrameCallback(video);
    let handle = 0;
    let stopped = false;
    let lastVideoTime = -1;
    const schedule = () => {
      handle = perFrame
        ? video.requestVideoFrameCallback((now, meta) => step(meta.captureTime ?? now))
        : requestAnimationFrame((now) => {
            if (video.currentTime === lastVideoTime) return schedule();
            lastVideoTime = video.currentTime;
            step(now);
          });
    };
    const step = (timestamp: number) => {
      if (stopped) return;
      processFrame(timestamp);
      schedule();
    };
    const onHidden = () => {
      if (document.hidden) command("pause");
    };
    schedule();
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      stopped = true;
      if (perFrame) video.cancelVideoFrameCallback(handle);
      else cancelAnimationFrame(handle);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [active, processFrame, command]);

  /** Dipanggil saat kamera mati atau diganti: simpan rekaman, lupakan frame lama. */
  const release = useCallback(() => {
    asyncGenerationRef.current++;
    inFlightIdRef.current++;
    command("stop");
    frameRef.current = null;
    recentRef.current = [];
    detectionRef.current = null;
    inFlightRef.current = false;
    optionsRef.current.tracker.reset();
    setLive(snapshot());
  }, [command, snapshot]);

  const clearRecent = useCallback(() => {
    asyncGenerationRef.current++;
    recentRef.current = [];
  }, []);

  return { live, command, release, clearRecent, frameRef };
}
