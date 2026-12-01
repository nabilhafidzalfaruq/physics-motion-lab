import type { ScenarioId } from "./simulation";

export type Concept = {
  id: string;
  title: string;
  idea: string;
  formula?: { expression: string; units: string };
  example: string;
  /** Skenario simulasi yang memperlihatkan konsep ini */
  scenario: ScenarioId;
};

export const CONCEPTS: readonly Concept[] = [
  {
    id: "posisi",
    scenario: "rest",
    title: "Posisi dan titik acuan",
    idea: "Posisi menyatakan letak benda terhadap titik acuan. Pada gerak satu dimensi, tandanya menunjukkan sisi: positif searah sumbu positif, negatif berlawanan.",
    example: "Jika acuan di pintu dan arah kanan positif, benda 2 m di kiri pintu berposisi x = −2 m.",
  },
  {
    id: "jarak",
    scenario: "reverse",
    title: "Jarak dan perpindahan",
    idea: "Jarak adalah panjang seluruh lintasan yang ditempuh (skalar, hanya punya besar). Perpindahan adalah perubahan posisi dari awal ke akhir (vektor, punya besar dan arah).",
    formula: { expression: "Δx = x_akhir − x_awal", units: "Δx dan x dalam meter (m)" },
    example: "Maju 3 m lalu mundur 1 m: jarak 4 m, perpindahan +2 m.",
  },
  {
    id: "waktu",
    scenario: "constant",
    title: "Waktu dan selang waktu",
    idea: "Waktu menandai kapan posisi diamati. Selang waktu adalah lama antara dua pengamatan, dan tidak selalu sama antar pengamatan.",
    formula: { expression: "Δt = t_akhir − t_awal", units: "t dalam sekon (s)" },
    example: "Diamati pada t = 1,2 s dan t = 2,0 s berarti Δt = 0,8 s.",
  },
  {
    id: "kelajuan",
    scenario: "reverse",
    title: "Kelajuan dan kecepatan rata-rata",
    idea: "Kelajuan memakai jarak dan tidak punya arah (skalar). Kecepatan memakai perpindahan dan punya arah (vektor).",
    formula: {
      expression: "kelajuan rata-rata = jarak total / waktu total\nkecepatan rata-rata = Δx / Δt",
      units: "satuan: m/s",
    },
    example: "Maju 3 m lalu mundur 1 m dalam 4 s: kelajuan rata-rata 1 m/s, kecepatan rata-rata +0,5 m/s.",
  },
  {
    id: "percepatan",
    scenario: "slower",
    title: "Percepatan",
    idea: "Percepatan menyatakan perubahan kecepatan tiap satuan waktu, dan punya arah. Percepatan yang berlawanan arah dengan kecepatan membuat benda melambat.",
    formula: { expression: "percepatan rata-rata = Δv / Δt", units: "satuan: m/s²" },
    example: "Kecepatan berubah dari +0,1 m/s menjadi +0,7 m/s dalam 3 s: percepatan rata-rata +0,2 m/s².",
  },
  {
    id: "grafik-xt",
    scenario: "faster",
    title: "Grafik posisi–waktu",
    idea: "Kemiringan grafik x–t menunjukkan kecepatan. Garis lurus miring berarti kecepatan konstan, garis mendatar berarti diam, dan lengkung berarti kecepatan berubah.",
    formula: { expression: "kemiringan = Δx / Δt", units: "sumbu tegak x (m), sumbu datar t (s)" },
    example: "Grafik yang makin curam ke atas menunjukkan benda makin cepat ke arah positif.",
  },
  {
    id: "grafik-vt",
    scenario: "faster",
    title: "Grafik kecepatan–waktu",
    idea: "Kemiringan grafik v–t menunjukkan percepatan. Luas bertanda antara grafik dan sumbu waktu menunjukkan perpindahan.",
    formula: { expression: "kemiringan = Δv / Δt", units: "sumbu tegak v (m/s), sumbu datar t (s)" },
    example: "Kecepatan konstan 0,4 m/s selama 3 s: luasnya 0,4 × 3 = 1,2 m perpindahan.",
  },
];
