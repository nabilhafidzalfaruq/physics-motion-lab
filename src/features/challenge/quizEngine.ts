import { formatNumber } from "../../lib/format";
import {
  analyzeDataset,
  MOTION_TYPE_LABELS,
  type Analysis,
  type ObservedMotionType,
  type PositionUnit,
} from "../../lib/physics/measurements";
import type { MotionDataset } from "../../types/motion";

export type MotionPrediction = ObservedMotionType | "unknown";

export const PREDICTION_OPTIONS: readonly { id: MotionPrediction; label: string }[] = [
  { id: "constant", label: "Kecepatan relatif konstan" },
  { id: "accelerating", label: "Semakin cepat (dipercepat)" },
  { id: "decelerating", label: "Semakin lambat (diperlambat)" },
  { id: "stop-and-go", label: "Bergerak lalu berhenti sebentar, kemudian lanjut" },
  { id: "round-trip", label: "Bolak-balik (berbalik arah)" },
  { id: "rest", label: "Diam / hampir tidak bergerak" },
  { id: "unknown", label: "Belum dapat ditentukan dari percobaan ini" },
];

export type ChallengeChoice = {
  id: string;
  label: string;
};

export type ChoiceChallengeQuestion = {
  kind: "choice";
  id: "prediksi" | "baca-grafik" | "detektif-kesalahan" | "eksperimen-mandiri";
  typeName: string;
  prompt: string;
  hint?: string;
  choices: ChallengeChoice[];
  correctId: string;
  explanation: string;
  showPositionChart?: boolean;
  optionalNotePrompt?: string;
};

export type NumericChallengeQuestion = {
  kind: "numeric";
  id: "hitung-kecepatan";
  typeName: string;
  prompt: string;
  hint?: string;
  unitLabel: string;
  positionUnit: PositionUnit;
  pointA: { t: number; x: number; tText: string; xText: string };
  pointB: { t: number; x: number; tText: string; xText: string };
  expectedValue: number;
  tolerance: number;
  solutionSteps: string;
  explanation: string;
};

export type ChallengeQuestion = ChoiceChallengeQuestion | NumericChallengeQuestion;

export type ChallengeAnswerRecord = {
  questionId: string;
  typeName: string;
  userAnswerLabel: string;
  correctAnswerLabel: string;
  isCorrect: boolean;
  feedback: string;
  rubricNote?: string;
  rubricHits?: string[];
};

export type QuizScoreSummary = {
  correct: number;
  total: number;
  percent: number;
};

export function predictionLabel(prediction: MotionPrediction): string {
  return PREDICTION_OPTIONS.find((o) => o.id === prediction)?.label ?? prediction;
}

/** Mengubah input angka Indonesia (",") maupun internasional (".") menjadi number. */
export function parseNumericInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function gradeNumericAnswer(
  raw: string,
  expected: number,
  tolerance: number,
): { valid: boolean; value: number | null; isCorrect: boolean } {
  const value = parseNumericInput(raw);
  if (value === null) return { valid: false, value: null, isCorrect: false };
  return {
    valid: true,
    value,
    isCorrect: Math.abs(value - expected) <= tolerance,
  };
}

export function evaluateExplanationRubric(note: string): { hits: string[]; missing: string[] } {
  const text = note.toLowerCase();
  const checks: { label: string; patterns: RegExp }[] = [
    {
      label: "Menyebut besaran gerak (posisi, jarak, perpindahan, kecepatan, atau percepatan)",
      patterns: /(posisi|jarak|perpindahan|kecepatan|kelajuan|percepatan|konstan|dipercepat|diperlambat)/,
    },
    {
      label: "Merujuk pada bukti data atau grafik",
      patterns: /(grafik|tabel|data|sampel|selang|angka|nilai|m\/s|px)/,
    },
    {
      label: "Menghubungkan dengan prediksi atau ketelitian pengukuran",
      patterns: /(prediksi|sesuai|tidak sesuai|kalibrasi|kamera|derau|cahaya|tracking|simulasi)/,
    },
  ];
  const hits: string[] = [];
  const missing: string[] = [];
  for (const c of checks) {
    if (c.patterns.test(text)) hits.push(c.label);
    else missing.push(c.label);
  }
  return { hits, missing };
}

export function computeQuizScore(answers: readonly ChallengeAnswerRecord[], totalQuestions: number): QuizScoreSummary {
  if (totalQuestions <= 0) return { correct: 0, total: 0, percent: 0 };
  const correct = answers.filter((a) => a.isCorrect).length;
  return {
    correct,
    total: totalQuestions,
    percent: Math.round((correct / totalQuestions) * 100),
  };
}

/** Interpolasi linier posisi pada waktu target t dari titik-titik analisis terurut. */
function interpolatePosition(points: Analysis["points"], targetT: number): number {
  if (targetT <= points[0].t) return points[0].position;
  const last = points[points.length - 1];
  if (targetT >= last.t) return last.position;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (targetT <= curr.t) {
      const span = curr.t - prev.t;
      if (span <= 0) return curr.position;
      const ratio = (targetT - prev.t) / span;
      return prev.position + ratio * (curr.position - prev.position);
    }
  }
  return last.position;
}

function buildPredictionQuestion(
  analysis: Analysis,
  prePrediction?: MotionPrediction | null,
): ChoiceChallengeQuestion {
  const observed = analysis.observedMotion ?? "unknown";
  const decimals = analysis.unit === "m" ? 2 : 0;
  const summary = analysis.summary!;
  const accelText =
    summary.averageAcceleration === null
      ? "tidak tersedia"
      : `${formatNumber(summary.averageAcceleration, decimals)} ${analysis.unit}/s²`;

  const prompt = prePrediction
    ? `Sebelum percobaan, Anda memilih prediksi: "${predictionLabel(prePrediction)}". Berdasarkan data yang terkumpul, pola gerak apakah yang sebenarnya teramati?`
    : "Tanpa melihat nama skenario terlebih dahulu, pola gerak manakah yang paling sesuai dengan percobaan ini?";

  return {
    kind: "choice",
    id: "prediksi",
    typeName: "Prediksi Gerak",
    prompt,
    hint: "Bandingkan apakah benda bergerak dengan kecepatan tetap, makin cepat, makin lambat, berhenti sebentar, atau berbalik arah.",
    choices: PREDICTION_OPTIONS.map((o) => ({ id: o.id, label: o.label })),
    correctId: observed,
    explanation:
      `Pola yang teramati dari data adalah ${MOTION_TYPE_LABELS[observed as ObservedMotionType] ?? "belum dapat ditentukan"}. ` +
      `Tercatat perpindahan ${formatNumber(summary.displacement, decimals)} ${analysis.unit}, jarak tempuh ${formatNumber(summary.distance, decimals)} ${analysis.unit}, ` +
      `kecepatan rata-rata ${formatNumber(summary.averageVelocity, decimals)} ${analysis.unit}/s, dan perkiraan percepatan rata-rata ${accelText}.`,
  };
}

function buildReadGraphQuestion(analysis: Analysis): ChoiceChallengeQuestion {
  const { points, unit, observedMotion } = analysis;
  const decimals = unit === "m" ? 2 : 0;
  const tStart = points[0].t;
  const tEnd = points[points.length - 1].t;
  const span = (tEnd - tStart) / 3;
  const boundaries = [tStart, tStart + span, tStart + 2 * span, tEnd];
  const segmentDeltas = [0, 1, 2].map((idx) => {
    const pA = interpolatePosition(points, boundaries[idx]);
    const pB = interpolatePosition(points, boundaries[idx + 1]);
    return Math.abs(pB - pA);
  });
  const rangeText = (idx: number) =>
    `${formatNumber(boundaries[idx], 1)}–${formatNumber(boundaries[idx + 1], 1)} s`;

  const deltaSummary = [0, 1, 2]
    .map((idx) => `selang ${rangeText(idx)}: |Δx| = ${formatNumber(segmentDeltas[idx], decimals)} ${unit}`)
    .join("; ");

  const meanDelta = segmentDeltas.reduce((a, b) => a + b, 0) / 3;
  const sorted = [...segmentDeltas].map((d, i) => ({ d, i })).sort((a, b) => b.d - a.d);

  if (observedMotion === "constant" || (meanDelta > 0 && sorted[0].d <= 1.18 * meanDelta)) {
    return {
      kind: "choice",
      id: "baca-grafik",
      typeName: "Baca Grafik",
      prompt: "Amati kemiringan grafik posisi–waktu di atas. Manakah tafsiran yang paling tepat?",
      showPositionChart: true,
      choices: [
        {
          id: "constant",
          label: "Kemiringan grafik hampir tetap; perubahan posisi pada selang waktu yang sama hampir sama",
        },
        { id: "faster", label: "Kemiringan grafik makin curam ke kanan; benda semakin cepat" },
        { id: "slower", label: "Kemiringan grafik makin landai ke kanan; benda semakin lambat" },
        { id: "reverse", label: "Grafik berbalik arah sehingga benda kembali mendekati posisi awal" },
      ],
      correctId: "constant",
      explanation: `Pada grafik posisi–waktu, kemiringan menunjukkan kecepatan. Dari data diperoleh ${deltaSummary}, yang nilainya hampir seragam sehingga geraknya berkecepatan relatif konstan.`,
    };
  }

  if (observedMotion === "round-trip") {
    const startPos = points[0].position;
    let peak = points[0];
    for (const p of points) {
      if (Math.abs(p.position - startPos) > Math.abs(peak.position - startPos)) peak = p;
    }
    return {
      kind: "choice",
      id: "baca-grafik",
      typeName: "Baca Grafik",
      prompt: `Perhatikan grafik posisi–waktu di atas yang mencapai puncak/titik balik sekitar t = ${formatNumber(peak.t, 1)} s. Apa arti bagian puncak grafik tersebut?`,
      showPositionChart: true,
      choices: [
        { id: "turn", label: "Benda mencapai posisi terjauh, berhenti sesaat, lalu berbalik arah" },
        { id: "max-v", label: "Kecepatan benda mencapai nilai maksimum tanpa berubah arah" },
        { id: "error", label: "Alat ukur rusak karena posisi tidak boleh turun lagi" },
        { id: "rest", label: "Benda diam sejak awal sampai akhir percobaan" },
      ],
      correctId: "turn",
      explanation: `Sekitar t = ${formatNumber(peak.t, 1)} s (posisi ${formatNumber(peak.position, decimals)} ${unit}), arah perubahan posisi berbalik. Artinya benda berbalik arah sehingga jarak tempuhnya lebih besar daripada besar perpindahannya.`,
    };
  }

  if (observedMotion === "stop-and-go") {
    const minIdx = sorted[2].i;
    return {
      kind: "choice",
      id: "baca-grafik",
      typeName: "Baca Grafik",
      prompt: `Pada grafik posisi–waktu di atas, selang ${rangeText(minIdx)} terlihat paling landai/mendatar. Apa maknanya?`,
      showPositionChart: true,
      choices: [
        { id: "stop", label: "Posisi benda hampir tidak berubah terhadap waktu (benda berhenti sebentar)" },
        { id: "fast", label: "Benda bergerak paling cepat pada selang waktu tersebut" },
        { id: "accel", label: "Benda mengalami percepatan paling besar ke arah positif" },
        { id: "jump", label: "Jarak tempuh benda melompat lebih besar daripada selang lainnya" },
      ],
      correctId: "stop",
      explanation: `Garis mendatar pada grafik posisi–waktu berarti Δx ≈ 0, sehingga kecepatan ≈ 0. Rincian data: ${deltaSummary}.`,
    };
  }

  const maxIdx = sorted[0].i;
  return {
    kind: "choice",
    id: "baca-grafik",
    typeName: "Baca Grafik",
    prompt: "Perhatikan grafik posisi–waktu di atas. Pada selang waktu manakah benda mengalami perubahan posisi |Δx| terbesar?",
    showPositionChart: true,
    choices: [
      { id: "seg-0", label: `Selang awal (${rangeText(0)})` },
      { id: "seg-1", label: `Selang tengah (${rangeText(1)})` },
      { id: "seg-2", label: `Selang akhir (${rangeText(2)})` },
      { id: "equal", label: "Hampir sama besar di semua selang waktu" },
    ],
    correctId: `seg-${maxIdx}`,
    explanation: `Perubahan posisi |Δx| terbesar terjadi pada selang ${rangeText(maxIdx)} (${formatNumber(segmentDeltas[maxIdx], decimals)} ${unit}). Rincian seluruh selang: ${deltaSummary}.`,
  };
}

function buildCalculateVelocityQuestion(analysis: Analysis): NumericChallengeQuestion {
  const { points, unit } = analysis;
  const n = points.length;
  const iA = n >= 6 ? Math.floor((n - 1) * 0.2) : 0;
  const iB = n >= 6 ? Math.floor((n - 1) * 0.8) : n - 1;
  const pA = points[iA];
  const pB = points[iB];

  const tDecimals = pB.t - pA.t < 0.2 ? 3 : 2;
  const xDecimals = unit === "m" ? 2 : 0;

  const tA = Number(pA.t.toFixed(tDecimals));
  const tB = Number(pB.t.toFixed(tDecimals));
  const xA = Number(pA.position.toFixed(xDecimals));
  const xB = Number(pB.position.toFixed(xDecimals));

  const dt = tB - tA > 0 ? tB - tA : pB.t - pA.t;
  const dx = tB - tA > 0 ? xB - xA : pB.position - pA.position;
  const expectedValue = dx / dt;
  const tolerance = Math.max(unit === "m" ? 0.03 : 3, Math.abs(expectedValue) * 0.05);

  const tAText = formatNumber(tA, tDecimals);
  const tBText = formatNumber(tB, tDecimals);
  const xAText = formatNumber(xA, xDecimals);
  const xBText = formatNumber(xB, xDecimals);
  const unitLabel = `${unit}/s`;

  const solutionSteps =
    `v_rata-rata = (x₂ − x₁) / (t₂ − t₁) = (${xBText} − ${xAText}) / (${tBText} − ${tAText}) = ` +
    `${formatNumber(dx, xDecimals)} / ${formatNumber(dt, tDecimals)} = ${formatNumber(expectedValue, 2)} ${unitLabel}`;

  return {
    kind: "numeric",
    id: "hitung-kecepatan",
    typeName: "Hitung Kecepatan",
    prompt: `Gunakan rumus kecepatan rata-rata Δx / Δt untuk menghitung kecepatan rata-rata benda dari Titik A ke Titik B (satuan ${unitLabel}).`,
    hint: `Anda boleh memakai tanda koma atau titik untuk desimal. Toleransi pembulatan ±${formatNumber(tolerance, unit === "m" ? 2 : 0)} ${unitLabel}.`,
    unitLabel,
    positionUnit: unit,
    pointA: { t: tA, x: xA, tText: tAText, xText: xAText },
    pointB: { t: tB, x: xB, tText: tBText, xText: xBText },
    expectedValue,
    tolerance,
    solutionSteps,
    explanation: `Kecepatan rata-rata bernilai bertanda sesuai arah gerak. Langkah hitung: ${solutionSteps}.`,
  };
}

function buildErrorDetectiveQuestion(dataset: MotionDataset, analysis: Analysis): ChoiceChallengeQuestion {
  const hasGapsOrLoss =
    dataset.source === "camera" &&
    analysis.issues.some((i) => i.includes("terdeteksi") || i.includes("jeda") || i.includes("Mutu tracking"));

  if (dataset.source === "camera" && analysis.unit === "px") {
    return {
      kind: "choice",
      id: "detektif-kesalahan",
      typeName: "Detektif Kesalahan",
      prompt:
        "Data kamera saat ini masih bersatuan piksel (px) karena belum dikalibrasi. Mengapa jarak piksel dari dua percobaan dengan jarak kamera berbeda tidak boleh dibandingkan langsung sebagai meter?",
      choices: [
        {
          id: "scale",
          label: "Karena ukuran 1 piksel dalam meter bergantung pada jarak kamera ke bidang gerak; tanpa kalibrasi penggaris, skalanya tidak diketahui",
        },
        {
          id: "fps",
          label: "Karena frame rate kamera otomatis mengubah satuan piksel menjadi detik",
        },
        {
          id: "color",
          label: "Karena pelacakan warna hanya bekerja pada benda berwarna merah",
        },
        {
          id: "always-ok",
          label: "Boleh dibandingkan langsung karena 100 piksel selalu sama dengan 10 cm",
        },
      ],
      correctId: "scale",
      explanation:
        "Kamera mengukur posisi pada citra (piksel), bukan ruang nyata. Semakin jauh kamera dari benda, makin kecil ukuran piksel benda tersebut, sehingga kalibrasi dengan benda acuan di bidang gerak wajib dilakukan.",
    };
  }

  if (hasGapsOrLoss) {
    return {
      kind: "choice",
      id: "detektif-kesalahan",
      typeName: "Detektif Kesalahan",
      prompt:
        "Pada data kamera terdeteksi adanya jeda atau penurunan mutu pelacakan. Jika pelacak sempat berpindah sesaat ke benda lain yang warnanya mirip di latar belakang, dampak apa yang muncul pada data?",
      choices: [
        {
          id: "jump",
          label: "Posisi melonjak mendadak pada grafik, membuat kecepatan sesaat dan jarak tempuh tampak jauh lebih besar dari gerak sebenarnya",
        },
        {
          id: "zero-time",
          label: "Waktu berhenti berjalan selama objek berpindah ke benda lain",
        },
        {
          id: "smooth-line",
          label: "Grafik posisi–waktu menjadi garis lurus sempurna tanpa derau",
        },
        {
          id: "auto-calibrate",
          label: "Skala kalibrasi meter per piksel otomatis terkalibrasi ulang",
        },
      ],
      correctId: "jump",
      explanation:
        "Pelacakan warna mencari gumpalan warna terdekat. Jika benda lain sewarna masuk frame atau benda utama tertutup, titik pusat bisa melompat ke lokasi baru sehingga Δx dan kecepatan terhitung melonjak palsu.",
    };
  }

  return {
    kind: "choice",
    id: "detektif-kesalahan",
    typeName: "Detektif Kesalahan",
    prompt:
      "Skenario kelas: Sebuah kelompok melacak troli berkecepatan konstan di atas meja, tetapi penyangga kamera tersenggol dan bergeser ke kiri di tengah rekaman. Apa dampak kesalahan ini pada data?",
    choices: [
      {
        id: "camera-shift",
        label: "Koordinat benda pada gambar ikut bergeser ke kanan sehingga grafik posisi–waktu tampak melengkung/melonjak seolah troli dipercepat",
      },
      {
        id: "no-effect",
        label: "Tidak berdampak sama sekali karena kecepatan troli di meja tetap konstan",
      },
      {
        id: "time-reverse",
        label: "Timestamp browser berjalan mundur sehingga Δt menjadi negatif",
      },
      {
        id: "color-lost",
        label: "Warna objek berubah menjadi hitam-putih secara permanen",
      },
    ],
    correctId: "camera-shift",
    explanation:
      "Kamera adalah kerangka acuan pengukuran. Jika kamera bergeser ke kiri, posisi relatif benda terhadap bingkai kamera bergeser ke kanan meskipun gerak fisik troli tidak berubah.",
  };
}

function buildIndependentExperimentQuestion(dataset: MotionDataset, analysis: Analysis): ChoiceChallengeQuestion {
  const { summary, unit, observedMotion } = analysis;
  const decimals = unit === "m" ? 2 : 0;
  const dx = formatNumber(summary!.displacement, decimals);
  const dist = formatNumber(summary!.distance, decimals);
  const vAvg = formatNumber(summary!.averageVelocity, decimals);
  const sAvg = formatNumber(summary!.averageSpeed, decimals);

  let correctChoice: ChallengeChoice;
  let distractors: ChallengeChoice[];

  if (observedMotion === "round-trip") {
    correctChoice = {
      id: "ev-roundtrip",
      label: `Jarak tempuh (${dist} ${unit}) lebih besar dari besar perpindahan (${dx} ${unit}) karena benda berbalik arah`,
    };
    distractors = [
      { id: "d1", label: "Jarak dan perpindahan selalu bernilai sama meskipun benda berbalik arah" },
      { id: "d2", label: "Kecepatan rata-rata selalu lebih besar daripada kelajuan rata-rata" },
      { id: "d3", label: "Perpindahan hanya bergantung pada waktu akhir, bukan posisi awal" },
    ];
  } else if (observedMotion === "accelerating" || observedMotion === "decelerating") {
    correctChoice = {
      id: "ev-accel",
      label: `Kecepatan berubah dari awal ke akhir percobaan sehingga percepatan rata-rata tidak nol (v rata-rata = ${vAvg} ${unit}/s)`,
    };
    distractors = [
      { id: "d1", label: "Kecepatan selalu konstan karena percepatannya bernilai nol" },
      { id: "d2", label: "Grafik posisi–waktu harus berupa garis mendatar dengan kemiringan nol" },
      { id: "d3", label: "Kelajuan rata-rata dan percepatan memiliki satuan yang sama" },
    ];
  } else {
    correctChoice = {
      id: "ev-steady",
      label: `Untuk gerak searah tanpa berbalik, besar perpindahan (${dx} ${unit}) hampir sama dengan jarak tempuh (${dist} ${unit}), dan kecepatan rata-rata (${vAvg} ${unit}/s) sebanding dengan kelajuan rata-rata (${sAvg} ${unit}/s)`,
    };
    distractors = [
      { id: "d1", label: "Jarak tempuh selalu bernilai nol jika kecepatannya konstan" },
      { id: "d2", label: "Percepatan rata-rata pasti sangat besar meskipun kecepatan tiap selang sama" },
      { id: "d3", label: "Satuan posisi dapat ditulis meter meskipun kalibrasi belum dilakukan" },
    ];
  }

  return {
    kind: "choice",
    id: "eksperimen-mandiri",
    typeName: "Eksperimen Mandiri",
    prompt:
      "Berdasarkan data yang sedang aktif (atau setelah mencoba variasi gerak lain), pernyataan evaluasi manakah yang paling sesuai dengan bukti eksperimen?",
    hint:
      dataset.source === "simulation"
        ? "Anda juga dapat mencoba jenis gerak lain lewat pilihan Data Simulasi atau merekam ulang dengan kamera."
        : "Bandingkan nilai perpindahan, jarak, kecepatan rata-rata, dan catatan mutu kamera.",
    choices: [correctChoice, ...distractors],
    correctId: correctChoice.id,
    explanation: `${correctChoice.label}. Evaluasi konsep fisika harus selalu merujuk pada perbedaan besaran skalar (jarak, kelajuan) dan vektor (perpindahan, kecepatan) serta keterbatasan alat ukur.`,
    optionalNotePrompt:
      "Tuliskan penjelasan singkat (opsional, dinilai dengan rubrik sederhana): apakah hasil eksperimen sesuai prediksi Anda dan bukti apa yang terlihat pada data?",
  };
}

/**
 * Menyusun 5 tantangan dari dataset aktif.
 * Mengembalikan null bila dataset kosong atau memiliki kurang dari 3 titik valid,
 * sehingga soal numerik tidak pernah dibuat dari data kosong/tidak valid.
 */
export function buildChallengeQuestions(
  dataset: MotionDataset | null,
  prePrediction?: MotionPrediction | null,
): ChallengeQuestion[] | null {
  if (!dataset) return null;
  const analysis = analyzeDataset(dataset, { smooth: dataset.source === "camera" });
  if (!analysis.summary || analysis.points.length < 3) return null;

  return [
    buildPredictionQuestion(analysis, prePrediction),
    buildReadGraphQuestion(analysis),
    buildCalculateVelocityQuestion(analysis),
    buildErrorDetectiveQuestion(dataset, analysis),
    buildIndependentExperimentQuestion(dataset, analysis),
  ];
}
