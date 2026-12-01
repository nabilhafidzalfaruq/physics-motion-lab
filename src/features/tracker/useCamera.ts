import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { describeCameraError, type CameraError } from "../../lib/tracking/cameraErrors";

/** Akses kamera. Izin hanya diminta saat `start` dipanggil dari tindakan pengguna. */
export function useCamera(videoRef: RefObject<HTMLVideoElement | null>) {
  const [status, setStatus] = useState<"off" | "starting" | "on">("off");
  const [error, setError] = useState<CameraError | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const streamRef = useRef<MediaStream | null>(null);
  // membatalkan permintaan yang masih menunggu bila kamera dimatikan atau halaman ditinggalkan
  const requestRef = useRef(0);

  const stop = useCallback(() => {
    requestRef.current++;
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("off");
  }, [videoRef]);

  const start = useCallback(
    async (wanted?: string) => {
      stop();
      const request = requestRef.current;
      setError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setError(describeCameraError("NotSupportedError"));
        return;
      }
      setStatus("starting");
      try {
        const size = { width: { ideal: 640 }, height: { ideal: 480 } };
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: wanted ? { deviceId: { exact: wanted }, ...size } : { facingMode: { ideal: "environment" }, ...size },
        });
        if (request !== requestRef.current || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const [track] = stream.getVideoTracks();
        track.onended = () => {
          stop();
          setError(describeCameraError("ended"));
        };
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        if (request !== requestRef.current) return;
        setDeviceId(track.getSettings().deviceId ?? wanted ?? "");
        setStatus("on");
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (request === requestRef.current) setDevices(all.filter((d) => d.kind === "videoinput"));
      } catch (e) {
        if (request !== requestRef.current) return;
        stop();
        setError(describeCameraError(e instanceof Error || e instanceof DOMException ? e.name : ""));
      }
    },
    [stop, videoRef],
  );

  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop]);

  return { status, error, devices, deviceId, start, stop };
}
