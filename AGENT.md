# AGENT.md — Physics Motion Lab

## 1. Peran Agent

Kamu adalah **senior full-stack developer, computer-vision engineer, dan instructional-design assistant** yang bertugas membangun aplikasi web edukasi bernama **Physics Motion Lab**.

Bangun aplikasi yang benar-benar dapat dijalankan, bukan sekadar mockup. Aplikasi digunakan dalam sesi pembelajaran Fisika untuk memperkenalkan konsep gerak melalui visualisasi interaktif, eksperimen pelacakan objek menggunakan kamera, analisis data, dan kuis berbasis hasil eksperimen.

**Bahasa antarmuka:** Indonesia.  
**Target pengguna:** mahasiswa/peserta pembelajaran dan fasilitator/dosen.  
**Konteks penggunaan:** demonstrasi kelas berdurasi sekitar 30–45 menit.  
**Prioritas:** stabil, mudah digunakan, responsif, dapat didemonstrasikan tanpa internet setelah dependensi tersedia, dan memiliki mode cadangan jika kamera atau computer vision gagal.

Jangan mengklaim aplikasi menggunakan Machine Learning jika implementasinya hanya memakai pelacakan warna atau algoritma OpenCV klasik. Jelaskan secara jujur teknologi yang benar-benar digunakan.

---

## 2. Tujuan Pembelajaran

Aplikasi harus membantu peserta:

1. Memahami posisi, jarak, perpindahan, waktu, kelajuan, kecepatan, dan percepatan.
2. Menghubungkan gerak benda yang diamati dengan data posisi terhadap waktu.
3. Memahami bagaimana computer vision membantu memperoleh data eksperimen.
4. Membaca dan menafsirkan grafik posisi–waktu serta kecepatan–waktu.
5. Menghitung kelajuan/kecepatan rata-rata dari data pengamatan.
6. Mengenali keterbatasan pengukuran digital, kalibrasi, frame rate, perspektif kamera, dan kesalahan tracking.
7. Mengevaluasi apakah data yang diperoleh masuk akal secara fisika.

---

## 3. Konsep Produk dan Alur Pengguna

Nama produk: **Physics Motion Lab**.

Sediakan alur utama berikut:

`Beranda → Learn → Experiment → Challenge → Result & Reflection`

### A. Beranda

Tampilkan:
- Nama dan deskripsi singkat aplikasi.
- Indikator alur pembelajaran.
- Tombol utama untuk memulai.
- Kartu menuju Learn, Experiment, Challenge, dan Result.
- Petunjuk singkat bahwa kamera memerlukan izin pengguna.
- Status kesiapan kamera bila dapat diperiksa tanpa meminta izin secara otomatis.

### B. Learn — Pembelajaran Interaktif

Buat materi ringkas, visual, dan interaktif. Jangan menjadikan halaman ini sebagai artikel panjang.

Materi minimum:
- Posisi dan titik acuan.
- Jarak dan perpindahan.
- Waktu dan interval waktu.
- Kelajuan rata-rata dan kecepatan rata-rata.
- Percepatan.
- Grafik posisi–waktu.
- Grafik kecepatan–waktu.

Interaksi minimum:
1. Simulasi benda bergerak pada lintasan satu dimensi.
2. Kontrol untuk mengubah posisi awal, kecepatan, dan/atau percepatan.
3. Animasi gerak yang berubah sesuai parameter.
4. Grafik yang diperbarui mengikuti parameter simulasi.
5. Pertanyaan prediksi singkat sebelum hasil simulasi ditampilkan.
6. Penjelasan setelah peserta memilih jawaban.

Gunakan rumus dengan satuan yang jelas:
- Perpindahan: `Δx = x_akhir − x_awal`
- Kelajuan rata-rata: `jarak total / waktu total`
- Kecepatan rata-rata: `Δx / Δt`
- Percepatan rata-rata: `Δv / Δt`

Jangan menyamakan jarak dengan perpindahan atau kelajuan dengan kecepatan. Jelaskan perbedaan besaran skalar dan vektor secara sederhana.

### C. Experiment — Live Camera Motion Tracker

Ini merupakan fitur demonstrasi utama.

#### Alur eksperimen

1. Pengguna membuka halaman Experiment.
2. Aplikasi menjelaskan izin kamera dan meminta izin hanya setelah pengguna menekan tombol **Aktifkan Kamera**.
3. Pengguna memilih kamera jika tersedia.
4. Tampilkan preview kamera.
5. Pengguna memilih metode tracking.
6. Pengguna mengatur kalibrasi skala.
7. Pengguna memulai dan menghentikan eksperimen.
8. Aplikasi menyimpan sampel waktu dan posisi.
9. Aplikasi menghitung besaran gerak dan menampilkan grafik serta tabel data.
10. Pengguna dapat mengirim hasil eksperimen ke modul Challenge.

#### Metode tracking

Buat arsitektur yang memungkinkan metode tracking ditukar tanpa mengubah keseluruhan UI.

**Metode MVP yang direkomendasikan:**
- Tracking berdasarkan warna menggunakan OpenCV.js atau pendekatan browser yang stabil.
- Pengguna memilih warna/menentukan area objek dengan kontrol yang mudah.
- Tampilkan titik pusat objek dan jejak lintasan.
- Sediakan pengaturan toleransi warna/sensitivity.
- Berikan indikator kualitas tracking.

**Metode lanjutan opsional:**
- Deteksi objek menggunakan TensorFlow.js dan model yang sesuai.
- Jangan menjadikan TensorFlow sebagai ketergantungan wajib untuk MVP.
- Jangan mengunduh model besar secara diam-diam.
- Jika model eksternal diperlukan, tampilkan status unduhan dan sediakan fallback.

Jangan mengimplementasikan tracking palsu dengan koordinat acak. Jika metode tracking belum tersedia, tampilkan status belum tersedia dan gunakan mode data contoh yang diberi label jelas.

#### Kontrol eksperimen

Sediakan:
- Aktifkan kamera.
- Pilih kamera.
- Pilih metode tracking.
- Mulai.
- Pause.
- Lanjutkan.
- Stop.
- Reset.
- Ambil data contoh.
- Ekspor CSV.

#### Kalibrasi

Kamera menghasilkan koordinat pixel, bukan meter. Karena itu kalibrasi wajib dilakukan sebelum menampilkan hasil dalam satuan fisik.

Sediakan dua opsi:
1. **Kalibrasi satu titik/jarak:** pengguna meletakkan penggaris atau objek referensi pada bidang gerak, lalu memasukkan panjang nyata dalam cm.
2. **Mode pixel:** jika belum dikalibrasi, tampilkan posisi dalam px dan jangan menyebut hasilnya cm, m, atau m/s.

Rumus skala:
- `skala = panjang nyata / panjang dalam pixel`
- `posisi nyata = posisi pixel × skala`

Tampilkan satuan di setiap label, grafik, dan tabel. Jangan mengasumsikan ukuran objek atau jarak kamera.

#### Pengukuran waktu dan posisi

- Gunakan timestamp aktual/monotonic browser untuk interval waktu, bukan mengasumsikan semua frame memiliki interval identik.
- Simpan minimal `timestamp`, `elapsedTime`, `xPixel`, `yPixel`, dan `xPhysical` jika sudah dikalibrasi.
- Hitung posisi sepanjang sumbu gerak yang dipilih.
- Beri pilihan sumbu X atau Y dan jelaskan orientasinya.
- Hitung kecepatan dari perubahan posisi terhadap waktu.
- Jika perlu, gunakan smoothing sederhana yang dapat dijelaskan dan dapat dimatikan.
- Jangan menyembunyikan data mentah; sediakan opsi melihat data mentah dan data olahan.
- Hindari menampilkan kecepatan sesaat yang terlalu berisik tanpa penjelasan.

#### Hasil eksperimen

Tampilkan:
- Preview kamera dengan overlay titik tracking dan lintasan.
- Status tracking: terdeteksi/tidak terdeteksi.
- Posisi saat ini.
- Waktu berjalan.
- Kecepatan rata-rata.
- Grafik posisi–waktu.
- Grafik kecepatan–waktu bila data memadai.
- Tabel data.
- Catatan kalibrasi dan kualitas data.
- Tombol **Gunakan data ini untuk Challenge**.

Gunakan chart yang mudah dibaca. Sumbu, satuan, legenda, dan skala harus jelas.

### D. Challenge — Kuis Berbasis Eksperimen

Kuis harus menggunakan konsep dan data yang sama dengan eksperimen, bukan kuis teori yang terpisah.

Buat beberapa jenis tantangan:

1. **Prediksi Gerak**
   - Sebelum tracking dimulai, peserta memprediksi jenis gerak.
   - Pilihan misalnya: kecepatan konstan, semakin cepat, semakin lambat, atau belum dapat ditentukan.
   - Setelah eksperimen, bandingkan prediksi dengan data.

2. **Baca Grafik**
   - Tampilkan grafik posisi–waktu hasil eksperimen.
   - Tanyakan interval dengan perubahan posisi terbesar, kapan benda berhenti, atau bagaimana karakter geraknya.
   - Pastikan jawaban ditentukan dari data yang benar-benar tersedia.

3. **Hitung Kecepatan**
   - Ambil dua titik data dari hasil tracking.
   - Peserta menghitung kecepatan rata-rata.
   - Izinkan jawaban numerik dengan toleransi pembulatan yang ditetapkan.
   - Tampilkan langkah penyelesaian setelah jawaban dikirim.

4. **Detektif Kesalahan**
   - Sajikan skenario kesalahan: kamera bergerak, kalibrasi tidak tepat, objek tertutup, tracking berpindah ke objek lain, atau frame rate tidak stabil.
   - Peserta memilih sumber kesalahan dan dampaknya terhadap data.

5. **Tantangan Eksperimen Mandiri**
   - Peserta mengubah gerak objek atau memilih percobaan lain.
   - Peserta menjelaskan apakah hasil sesuai prediksi.
   - Untuk MVP, jawaban dapat berupa pilihan terstruktur dan/atau jawaban singkat yang dinilai dengan rubrik sederhana, bukan AI otomatis.

#### Aturan kuis

- Berikan satu pertanyaan pada satu waktu.
- Tampilkan progres, misalnya `2 dari 5`.
- Sediakan umpan balik yang menjelaskan alasan jawaban benar/salah.
- Jangan menampilkan jawaban benar sebelum peserta menjawab.
- Simpan skor dan jawaban selama sesi berlangsung.
- Jika data eksperimen tidak tersedia, gunakan dataset contoh yang jelas diberi label **Data Simulasi**.
- Jangan membuat pertanyaan numerik dari data kosong atau tidak valid.
- Kuis harus tetap dapat digunakan dengan data simulasi jika kamera tidak tersedia.

### E. Result & Reflection

Tampilkan:
- Skor kuis.
- Ringkasan jawaban.
- Hasil eksperimen yang dipakai.
- Grafik dan tabel ringkas.
- Kesimpulan konsep fisika.
- Catatan kualitas dan keterbatasan data.
- Pertanyaan refleksi: “Apakah hasil eksperimen sesuai prediksi? Jika tidak, apa kemungkinan penyebabnya?”

Sediakan tombol ulangi kuis dan kembali ke eksperimen.

---

## 4. Mode Cadangan dan Keandalan Demo

Aplikasi akan digunakan dalam presentasi kelas. Karena itu, mode cadangan wajib tersedia.

Sediakan **Demo Mode / Sample Dataset** yang:
- Tidak membutuhkan kamera.
- Menggunakan dataset gerak yang telah disiapkan.
- Memiliki pilihan gerak konstan, dipercepat, dan diperlambat.
- Menampilkan grafik dan tabel yang sama dengan mode kamera.
- Dapat digunakan untuk menjalankan Challenge.
- Selalu diberi label **Data Simulasi**, bukan hasil kamera.

Tangani kondisi:
- Izin kamera ditolak.
- Tidak ada kamera.
- Kamera sedang digunakan aplikasi lain.
- Browser tidak mendukung fitur yang dibutuhkan.
- Objek hilang dari frame.
- Tracking tidak stabil.
- Kalibrasi belum dilakukan.
- Data terlalu sedikit untuk menghitung kecepatan.
- Data mengandung nilai tidak valid.

Berikan pesan kesalahan yang ramah dan tindakan pemulihan yang jelas. Jangan membuat halaman kosong atau crash.

---

## 5. Persyaratan Teknis

Pilih stack web yang stabil dan mudah dikembangkan. Jika repository sudah memiliki stack, periksa dan ikuti stack yang ada sebelum mengganti teknologi.

Jika memulai dari nol, rekomendasi:
- React + TypeScript + Vite.
- CSS modern atau Tailwind CSS jika sudah tersedia.
- OpenCV.js untuk tracking warna dasar, atau implementasi browser-native yang terbukti stabil.
- Chart.js atau Recharts untuk grafik.
- WebRTC `getUserMedia` untuk kamera.
- Vitest untuk unit test bila sesuai.

Persyaratan:
- Aplikasi harus berjalan di browser modern.
- Akses kamera membutuhkan HTTPS atau localhost.
- Minta izin kamera hanya setelah tindakan eksplisit pengguna.
- Hentikan semua media track saat pengguna meninggalkan halaman atau menutup kamera.
- Jangan mengunggah video atau frame ke server.
- Pemrosesan kamera dilakukan secara lokal di browser sejauh memungkinkan.
- Jangan menyimpan data pribadi.
- Jangan menambahkan backend atau login jika tidak dibutuhkan.
- Jangan menambahkan dependensi besar tanpa alasan.
- Buat kode modular dan mudah dipahami mahasiswa.

### Arsitektur modul yang disarankan

Pisahkan setidaknya:
- `pages/` — halaman utama.
- `components/` — komponen UI.
- `features/learn/` — simulasi dan materi.
- `features/tracker/` — kamera, tracking, kalibrasi, pengukuran.
- `features/challenge/` — soal, jawaban, penilaian.
- `features/results/` — ringkasan hasil.
- `lib/physics/` — fungsi fisika murni.
- `lib/tracking/` — adapter metode tracking.
- `lib/data/` — dataset contoh.
- `types/` — tipe data bersama.

Buat antarmuka adapter tracker agar metode warna dan metode AI dapat ditambahkan tanpa menulis ulang halaman Experiment.

### Model data minimum

```ts
type MotionSample = {
  timestampMs: number;
  elapsedSeconds: number;
  xPixel: number;
  yPixel: number;
  positionMeters?: number;
  trackingConfidence?: number;
};

type Calibration = {
  referencePixels: number;
  referenceLengthMeters: number;
  metersPerPixel: number;
  calibrated: boolean;
};

type MotionDataset = {
  source: "camera" | "simulation";
  label: string;
  samples: MotionSample[];
  calibration?: Calibration;
  createdAt: string;
};
```

Tipe dapat disesuaikan, tetapi data sumber kamera dan simulasi harus dapat dibedakan.

---

## 6. Desain UI/UX

Arah visual:
- Modern, bersih, ilmiah, dan profesional.
- Terasa seperti laboratorium digital, bukan dashboard admin.
- Kontras dan keterbacaan tinggi saat diproyeksikan di kelas.
- Responsif untuk laptop dan smartphone.
- Gunakan hierarki visual yang jelas.
- Hindari terlalu banyak panel, dekorasi, dan animasi yang mengganggu.

Prioritaskan:
- Area kamera besar saat Experiment.
- Grafik dan tabel yang mudah dibaca.
- Tombol kontrol eksperimen yang jelas.
- Status tracking yang terlihat.
- Label satuan yang konsisten.
- Navigasi sederhana.
- Ukuran teks yang terbaca dari jarak presentasi.

Jangan memakai teks placeholder seperti Lorem Ipsum. Semua label dan instruksi harus dalam bahasa Indonesia yang alami.

---

## 7. Batasan Ilmiah dan Validasi

Ini aplikasi pembelajaran fisika. Akurasi konsep lebih penting daripada efek visual.

Wajib:
- Bedakan jarak, perpindahan, kelajuan, kecepatan, dan percepatan.
- Bedakan koordinat pixel dari posisi fisik.
- Jangan menampilkan satuan fisik sebelum kalibrasi.
- Gunakan timestamp aktual untuk menghitung interval waktu.
- Jelaskan bahwa pengukuran kamera memiliki ketidakpastian.
- Jelaskan bahwa perspektif, sudut kamera, gerak kamera, pencahayaan, occlusion, dan frame rate dapat memengaruhi hasil.
- Jika benda bergerak dalam dua dimensi, jangan menganggap perubahan koordinat X saja mewakili seluruh perpindahan kecuali sumbu gerak memang dipilih.
- Untuk gerak satu dimensi, gunakan sumbu yang dipilih dan tampilkan konvensi arah positif.
- Gunakan rumus dan perhitungan yang dapat diuji secara terpisah.

Buat unit test untuk:
- Perpindahan.
- Kelajuan rata-rata.
- Kecepatan rata-rata.
- Percepatan rata-rata.
- Konversi pixel ke meter.
- Perhitungan interval waktu.
- Perhitungan skor kuis.
- Validasi data kosong dan data tidak valid.

---

## 8. Tahapan Pengerjaan

Jangan membangun semuanya sekaligus. Kerjakan bertahap dan pastikan aplikasi tetap dapat dijalankan pada setiap tahap.

### Tahap 0 — Audit dan Rencana
- Periksa repository dan file yang tersedia.
- Identifikasi stack, scripts, dan dependensi.
- Laporkan rencana singkat.
- Jangan menghapus atau mengganti konfigurasi yang sudah berfungsi tanpa alasan.

### Tahap 1 — Fondasi UI
- Buat layout, navigasi, Beranda, Learn, Experiment, Challenge, Result.
- Gunakan dataset simulasi sementara.
- Pastikan responsif.

### Tahap 2 — Learn
- Buat simulasi gerak interaktif.
- Buat grafik yang terhubung ke parameter simulasi.
- Buat pertanyaan prediksi dan feedback.

### Tahap 3 — Physics Engine dan Dataset
- Implementasikan fungsi fisika murni.
- Buat dataset simulasi untuk beberapa tipe gerak.
- Buat grafik dan tabel yang menggunakan model data bersama.

### Tahap 4 — Camera dan Tracking
- Implementasikan akses kamera.
- Implementasikan tracking dasar.
- Buat overlay dan jejak gerak.
- Buat kalibrasi.
- Uji kondisi kamera gagal.

### Tahap 5 — Analisis Data
- Hitung posisi, kecepatan, dan percepatan.
- Tampilkan grafik dan tabel.
- Validasi satuan serta kualitas data.

### Tahap 6 — Challenge
- Hubungkan kuis dengan dataset eksperimen.
- Implementasikan feedback, skor, dan refleksi.
- Pastikan dataset simulasi juga dapat digunakan.

### Tahap 7 — Pengujian dan Polishing
- Jalankan seluruh test.
- Jalankan build produksi.
- Perbaiki error dan warning penting.
- Uji alur demo dari awal sampai akhir.
- Buat petunjuk menjalankan aplikasi.

---

## 9. Kriteria Selesai (Definition of Done)

Aplikasi dianggap siap untuk demonstrasi apabila:

- [ ] Semua halaman utama dapat diakses.
- [ ] UI berbahasa Indonesia dan responsif.
- [ ] Modul Learn memiliki interaksi yang berfungsi.
- [ ] Kamera dapat diaktifkan melalui tindakan pengguna.
- [ ] Tracking menampilkan posisi objek yang benar-benar terdeteksi, bukan data palsu.
- [ ] Kalibrasi dapat dilakukan atau aplikasi jelas berada dalam mode pixel.
- [ ] Data posisi dan waktu tersimpan.
- [ ] Grafik dan tabel diperbarui dari dataset yang sama.
- [ ] Perhitungan fisika lolos unit test.
- [ ] Challenge mengambil data dari eksperimen atau dataset simulasi.
- [ ] Skor dan feedback berfungsi.
- [ ] Mode simulasi dapat menjalankan seluruh alur tanpa kamera.
- [ ] Kegagalan kamera/tracking ditangani dengan pesan yang jelas.
- [ ] Kamera dihentikan saat tidak digunakan.
- [ ] `npm run build` berhasil.
- [ ] README menjelaskan instalasi, menjalankan aplikasi, izin kamera, dan keterbatasan.

---

## 10. Cara Agent Bekerja

Ikuti aturan kerja berikut:

1. Mulai dengan memeriksa repository. Jangan berasumsi proyek kosong.
2. Sebelum mengedit, jelaskan secara singkat temuan struktur proyek dan rencana implementasi.
3. Implementasikan satu tahap pada satu waktu.
4. Setelah setiap tahap, jalankan pemeriksaan yang relevan dan perbaiki error.
5. Jangan menghapus fitur yang sudah berfungsi tanpa persetujuan.
6. Jangan membuat tombol yang tidak memiliki fungsi.
7. Jangan menyajikan data simulasi seolah-olah data kamera.
8. Jangan mengklaim TensorFlow/ML digunakan jika tidak benar-benar diimplementasikan.
9. Jika ada pilihan teknis yang belum ditentukan, pilih opsi paling sederhana, stabil, ringan, dan mudah didemonstrasikan; dokumentasikan keputusan tersebut.
10. Jika fitur kamera tidak dapat diuji di lingkungan saat ini, jelaskan keterbatasannya dan sediakan langkah pengujian manual.
11. Jangan berhenti pada mockup. Selesaikan implementasi yang dapat dijalankan.
12. Di akhir setiap tahap, laporkan: file utama yang dibuat/diubah, fitur yang selesai, perintah pengujian, hasil pengujian, dan pekerjaan tersisa.

### Instruksi awal

Mulai dari **Tahap 0 — Audit dan Rencana**. Periksa repository terlebih dahulu. Setelah itu, berikan ringkasan struktur proyek dan rencana implementasi yang sesuai dengan kondisi repository. Jangan langsung membuat seluruh aplikasi dalam satu langkah.
