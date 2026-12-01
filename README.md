# Physics Motion Lab

Aplikasi web pembelajaran Fisika tentang gerak lurus. Panduan pembangunan: `AGENT.md`.

## Menjalankan

Butuh Node.js 22.12 atau lebih baru.

```bash
npm install      # sekali saja, perlu internet
npm run dev      # buka alamat localhost yang ditampilkan
npm test         # unit test
npm run build    # build produksi ke folder dist/
npm run preview  # mencoba hasil build di localhost
```

Setelah `npm install`, aplikasi berjalan tanpa internet (font ikut dibundel).

## Status pengerjaan

| Tahap | Isi | Status |
| --- | --- | --- |
| 0 | Audit dan rencana | Selesai |
| 1 | Fondasi UI, navigasi, data simulasi sementara | Selesai |
| 2 | Learn: simulasi, grafik, pertanyaan prediksi | Selesai |
| 3 | Fungsi fisika, dataset, grafik | Selesai |
| 4 | Kamera, tracking warna, kalibrasi, ekspor CSV | Selesai (diuji dengan kamera tiruan; belum dengan webcam asli) |
| 5 | Analisis data, smoothing opsional, validasi mutu | Selesai |
| 6 | Challenge berbasis data, skor, refleksi | Selesai |
| 7 | Pengujian unit, build produksi, dokumentasi | Selesai |
| 8 | Deteksi objek Machine Learning opsional (TensorFlow.js + COCO-SSD) | Selesai; perlu internet saat pertama kali memuat model |

## Simulasi Belajar

- Gerak lurus dengan percepatan tetap selama 4 s: posisi awal −5 sampai 5 m, kecepatan awal −2 sampai 2 m/s,
  percepatan −1 sampai 1 m/s².
- Memilih skenario selalu meminta prediksi lebih dulu. Setelah menjawab, pengatur dapat digeser bebas dan
  grafik langsung mengikuti.
- Animasi berjalan 1× memakai waktu aktual browser. Bila perangkat memakai pengaturan "kurangi gerakan",
  animasi tidak diputar otomatis.

## Cara data dihitung (`src/lib/physics/`)

- Satuan meter hanya dipakai untuk Data Simulasi atau data kamera yang sudah dikalibrasi; selain itu piksel.
- Kecepatan selang = Δposisi / Δt dari waktu aktual tiap sampel, diplot di tengah selang.
- Jarak = jumlah |perubahan posisi| antar sampel. Pada data kamera, derau dapat memperbesarnya.
- Percepatan rata-rata = (v selang terakhir − v selang pertama) / selisih waktu tengah keduanya (atau rata-rata ujung saat smoothing aktif dan sampel cukup).
- **Penghalusan (smoothing):** rata-rata bergerak simetris hingga 5 titik yang menjaga titik ujung, aktif bawaan untuk data kamera dengan ≥ 5 sampel dan dapat dimatikan kapan saja; tab **Data mentah** selalu menampilkan angka asli.
- Sampel tidak valid atau waktunya tidak berurutan dibuang dan jumlahnya diberitahukan.
- Sumbu Y data kamera positif ke atas, diukur dari tepi bawah gambar.

Data Simulasi: kecepatan konstan, dipercepat, diperlambat, berhenti sebentar, dan bolak-balik
(masing-masing 3 s, satu sampel tiap 0,1 s).

## Tantangan dan Hasil (`src/features/challenge/`, `src/pages/ResultPage.tsx`)

- Lima jenis tantangan disusun langsung dari data aktif (kamera atau Data Simulasi sebagai mode cadangan tanpa kamera): **Prediksi Gerak**, **Baca Grafik**, **Hitung Kecepatan** (input angka menerima koma atau titik dengan toleransi pembulatan), **Detektif Kesalahan**, dan **Eksperimen Mandiri** (pilihan terstruktur + catatan singkat dengan rubrik kata kunci sederhana).
- Satu pertanyaan tampil pada satu waktu dengan progres dan umpan balik setelah menjawab; jawaban benar tidak ditampilkan sebelum dikirim.
- Halaman **Hasil & Refleksi** menampilkan skor, ringkasan jawaban, grafik dan tabel data aktif, kesimpulan konsep fisika, catatan kualitas/keterbatasan data, serta refleksi interaktif selama sesi.

## Memakai kamera

1. Jalankan `npm run dev` lalu buka alamat `localhost` yang tampil (kamera hanya bekerja lewat HTTPS atau localhost).
2. Di halaman Eksperimen tekan **Aktifkan Kamera**. Izin baru diminta saat tombol itu ditekan.
3. Klik benda berwarna mencolok di gambar untuk memilih warnanya. Atur sensitivitas bila perlu.
4. Pilih sumbu gerak. Sumbu X positif ke kanan gambar; sumbu Y positif ke atas.
5. Kalibrasi: taruh penggaris pada bidang gerak benda, tandai kedua ujungnya, isi panjang nyata (cm), tekan
   **Terapkan kalibrasi**. Tanpa kalibrasi, hasil hanya dalam piksel.
6. **Mulai**, gerakkan benda, **Stop**. Maksimal 60 detik, minimal 5 sampel. Hasil muncul di bagian Data aktif dan dapat diekspor CSV.

Untuk mencoba deteksi objek ML, pilih **Deteksi objek ML** pada pilihan metode tracking. Tekan **Muat model ML** dan tunggu proses pemuatan selesai, lalu klik objek pada pratinjau atau pilih objek otomatis. Pemuatan runtime dan model membutuhkan internet; pemrosesan frame berlangsung di browser. Jika gagal atau jaringan tidak tersedia, pilih **Pelacakan warna**.

Tips: kamera diletakkan diam dan tegak lurus terhadap bidang gerak; latar polos; benda berwarna yang tidak ada
di latar; pencahayaan cukup. Gambar tidak dicerminkan.

Kamera dimatikan saat tombol **Matikan kamera** ditekan, halaman ditinggalkan, atau tab disembunyikan (rekaman dijeda).
Tidak ada video atau gambar yang disimpan atau dikirim; hanya posisi benda per frame yang disimpan di memori.

## Cara kerja pelacakan (`src/lib/tracking/`)

- **Pelacakan warna (`colorTracker.ts`):** Piksel yang rona, saturasi, dan kecerahannya dekat dengan warna terpilih dikelompokkan menjadi gumpalan; pusat gumpalan terdekat dengan posisi sebelumnya dipakai sebagai posisi benda. Bekerja offline dan merupakan pengolahan citra klasik, bukan Machine Learning.
- **Deteksi objek ML opsional (`mlTracker.ts`):** Memakai TensorFlow.js dan model COCO-SSD (`lite_mobilenet_v2`) di browser. Model (~5–15 MB) tidak dimuat otomatis dan tidak wajib: hanya diunduh saat pengguna memilih metode ini dan menekan tombol **Muat model ML**, dengan status unduhan serta tombol cadangan kembali ke Pelacakan warna bila gagal/offline. Frame tanpa deteksi tidak menghasilkan sampel (tidak ada data yang dikarang).

## Keputusan teknis

- React, TypeScript, Vite, CSS biasa, Vitest. Tanpa backend dan tanpa login.
- Routing berbasis hash, tanpa pustaka router.
- Grafik memakai Recharts.
- Pelacakan warna memakai Canvas bawaan browser (pengolahan citra klasik, **bukan** Machine Learning) agar stabil dan dapat dipakai offline.
- Deteksi objek ML (TensorFlow.js + COCO-SSD) bersifat opsional dan dimuat atas permintaan pengguna dari CDN saat tombol muat ditekan.
- Label antarmuka berbahasa Indonesia: Learn = Belajar, Experiment = Eksperimen, Challenge = Tantangan,
  Result & Reflection = Hasil & Refleksi.
- Data Simulasi tidak mengisi koordinat piksel, karena tidak ada kamera yang mengukurnya.

## Keterbatasan saat ini

- Pelacakan warna rentan terhadap benda lain sewarna, bayangan, dan cahaya yang berubah; tidak ada pelacakan 2D penuh.
- Posisi dibulatkan oleh resolusi gambar (480 px lebar), sehingga kecepatan antar frame tanpa penghalusan berderau.
- Penghalusan (rata-rata bergerak hingga 5 titik) membantu meredam derau piksel pada data kamera, tetapi tetap dapat menyamarkan perubahan kecepatan yang sangat mendadak; pengguna dapat mematikannya untuk memeriksa data mentah.
- Deteksi ML memakai model COCO-SSD yang mengenali kategori benda umum; gerak objek kelas tertentu yang sama dipilih berdasarkan kedekatan posisi, sehingga objek sekelas yang berpapasan dapat tertukar. Belum diuji dengan webcam fisik, Safari, atau Firefox. Pengujian otomatis memakai Chromium dengan video tiruan untuk alur kamera serta Vitest untuk fisika, analisis, pelacakan warna, dan kuis.
- Simulasi Belajar adalah model ideal tanpa gesekan atau derau pengukuran.
- Data aktif, skor kuis, dan catatan refleksi hanya disimpan di memori sesi dan hilang bila halaman dimuat ulang.
