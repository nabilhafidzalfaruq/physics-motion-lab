import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Path relatif agar hasil build dapat ditaruh di folder mana pun.
  base: "./",
  // Satu berkas JS (React + Recharts) cukup kecil untuk dipakai lokal; naikkan batas peringatan.
  build: { chunkSizeWarningLimit: 800 },
  plugins: [react()],
});
