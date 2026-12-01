import { useEffect, useState } from "react";
import { evaluateCameraStatus, probeCamera, type CameraStatus } from "../../lib/tracking/cameraStatus";

type Tone = "ok" | "warn" | "bad";

const MESSAGES: Record<CameraStatus, { tone: Tone; title: string; action: string }> = {
  checking: { tone: "warn", title: "Memeriksa kamera…", action: "Pemeriksaan ini tidak meminta izin." },
  insecure: {
    tone: "bad",
    title: "Kamera tidak dapat dipakai di alamat ini",
    action: "Buka aplikasi lewat HTTPS atau localhost.",
  },
  unsupported: {
    tone: "bad",
    title: "Browser ini tidak mendukung akses kamera",
    action: "Gunakan Chrome, Edge, Firefox, atau Safari versi terbaru, atau pakai Data Simulasi.",
  },
  "no-camera": {
    tone: "bad",
    title: "Kamera tidak ditemukan",
    action: "Sambungkan kamera lalu muat ulang halaman, atau pakai Data Simulasi.",
  },
  denied: {
    tone: "bad",
    title: "Izin kamera ditolak",
    action: "Izinkan kamera lewat ikon di samping alamat situs, lalu muat ulang halaman.",
  },
  granted: { tone: "ok", title: "Kamera siap", action: "Izin sudah diberikan di browser ini." },
  "needs-permission": {
    tone: "warn",
    title: "Kamera perlu izin Anda",
    action: "Izin baru diminta saat Anda sendiri mengaktifkan kamera.",
  },
};

export function CameraStatusPanel() {
  const [status, setStatus] = useState<CameraStatus>("checking");

  useEffect(() => {
    let active = true;
    const check = () =>
      probeCamera().then((probe) => {
        if (active) setStatus(evaluateCameraStatus(probe));
      });
    check();
    navigator.mediaDevices?.addEventListener?.("devicechange", check);
    return () => {
      active = false;
      navigator.mediaDevices?.removeEventListener?.("devicechange", check);
    };
  }, []);

  const { tone, title, action } = MESSAGES[status];
  return (
    <div className={`status status--${tone}`} role="status">
      <span className="status__dot" aria-hidden="true" />
      <div>
        <p className="status__title">{title}</p>
        <p>{action}</p>
      </div>
    </div>
  );
}
