/**
 * Memeriksa kesiapan kamera TANPA memunculkan permintaan izin
 * (tidak pernah memanggil getUserMedia).
 */
export type CameraStatus =
  | "checking"
  | "insecure"
  | "unsupported"
  | "no-camera"
  | "denied"
  | "granted"
  | "needs-permission";

export type CameraProbe = {
  secureContext: boolean;
  hasGetUserMedia: boolean;
  /** null bila daftar perangkat tidak dapat dibaca */
  videoInputCount: number | null;
  /** null bila browser tidak mendukung pemeriksaan izin kamera */
  permission: PermissionState | null;
};

export function evaluateCameraStatus(probe: CameraProbe): CameraStatus {
  if (!probe.secureContext) return "insecure";
  if (!probe.hasGetUserMedia) return "unsupported";
  if (probe.permission === "denied") return "denied";
  if (probe.videoInputCount === 0) return "no-camera";
  return probe.permission === "granted" ? "granted" : "needs-permission";
}

export async function probeCamera(): Promise<CameraProbe> {
  const devices = navigator.mediaDevices;
  let videoInputCount: number | null = null;
  let permission: PermissionState | null = null;

  try {
    const list = await devices.enumerateDevices();
    videoInputCount = list.filter((d) => d.kind === "videoinput").length;
  } catch {
    // dibiarkan null: belum diketahui
  }

  try {
    const result = await navigator.permissions.query({ name: "camera" as PermissionName });
    permission = result.state;
  } catch {
    // sebagian browser tidak mengenal izin "camera"
  }

  return {
    secureContext: window.isSecureContext,
    hasGetUserMedia: typeof devices?.getUserMedia === "function",
    videoInputCount,
    permission,
  };
}
