export type CameraError = { title: string; action: string };

/** Menerjemahkan galat getUserMedia menjadi pesan dan langkah pemulihan. */
export function describeCameraError(name: string): CameraError {
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return {
        title: "Izin kamera ditolak",
        action: "Izinkan kamera lewat ikon di samping alamat situs, lalu tekan Aktifkan Kamera lagi.",
      };
    case "NotFoundError":
    case "OverconstrainedError":
      return {
        title: "Kamera tidak ditemukan",
        action: "Sambungkan kamera atau pilih kamera lain, lalu coba lagi. Anda juga dapat memakai Data Simulasi.",
      };
    case "NotReadableError":
    case "AbortError":
      return {
        title: "Kamera tidak dapat dibuka",
        action: "Mungkin sedang dipakai aplikasi lain (misalnya rapat video). Tutup aplikasi itu, lalu coba lagi.",
      };
    case "NotSupportedError":
      return {
        title: "Browser ini tidak dapat membuka kamera",
        action: "Buka lewat HTTPS atau localhost dengan browser terbaru, atau pakai Data Simulasi.",
      };
    case "ended":
      return {
        title: "Sambungan kamera terputus",
        action: "Periksa kabel atau izin kamera, lalu tekan Aktifkan Kamera lagi.",
      };
    default:
      return { title: "Kamera gagal dibuka", action: "Coba lagi, atau pakai Data Simulasi." };
  }
}
