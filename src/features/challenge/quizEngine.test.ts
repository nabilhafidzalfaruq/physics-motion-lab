import { describe, expect, it } from "vitest";
import { createSampleDataset } from "../../lib/data/sampleDatasets";
import { createCalibration } from "../../lib/physics/calibration";
import type { MotionDataset } from "../../types/motion";
import {
  buildChallengeQuestions,
  computeQuizScore,
  evaluateExplanationRubric,
  gradeNumericAnswer,
  parseNumericInput,
  type ChallengeAnswerRecord,
} from "./quizEngine";

const makeCameraDataset = (
  samples: MotionDataset["samples"],
  extra: Partial<MotionDataset> = {},
): MotionDataset => ({
  source: "camera",
  label: "Data Kamera uji",
  samples,
  createdAt: "2026-01-01T00:00:00Z",
  ...extra,
});

describe("buildChallengeQuestions", () => {
  it("menolak dataset kosong atau kurang dari 3 sampel valid", () => {
    expect(buildChallengeQuestions(null)).toBeNull();
    expect(buildChallengeQuestions(makeCameraDataset([]))).toBeNull();
    expect(
      buildChallengeQuestions(
        makeCameraDataset([
          { timestampMs: 0, elapsedSeconds: 0, xPixel: 10 },
          { timestampMs: 100, elapsedSeconds: 0.1, xPixel: 20 },
          { timestampMs: 200, elapsedSeconds: 0.2, xPixel: NaN },
        ]),
      ),
    ).toBeNull();
  });

  it("menyusun 5 tantangan dari data simulasi dengan jawaban yang sesuai data", () => {
    const dataset = createSampleDataset("accelerating");
    const questions = buildChallengeQuestions(dataset, "accelerating");
    expect(questions).not.toBeNull();
    expect(questions).toHaveLength(5);
    expect(questions!.map((q) => q.id)).toEqual([
      "prediksi",
      "baca-grafik",
      "hitung-kecepatan",
      "detektif-kesalahan",
      "eksperimen-mandiri",
    ]);

    const q1 = questions![0];
    expect(q1.kind).toBe("choice");
    if (q1.kind === "choice") expect(q1.correctId).toBe("accelerating");

    const q2 = questions![1];
    if (q2.kind === "choice") expect(q2.correctId).toBe("seg-2");

    const q3 = questions![2];
    expect(q3.kind).toBe("numeric");
    if (q3.kind === "numeric") {
      expect(q3.unitLabel).toBe("m/s");
      expect(q3.expectedValue).toBeGreaterThan(0.3);
    }
  });

  it("data kamera belum terkalibrasi memakai satuan px/s dan menyoroti soal kalibrasi", () => {
    const dataset = makeCameraDataset([
      { timestampMs: 0, elapsedSeconds: 0, xPixel: 100 },
      { timestampMs: 1000, elapsedSeconds: 1, xPixel: 200 },
      { timestampMs: 2000, elapsedSeconds: 2, xPixel: 300 },
      { timestampMs: 3000, elapsedSeconds: 3, xPixel: 400 },
    ]);
    const questions = buildChallengeQuestions(dataset)!;
    const q3 = questions[2];
    expect(q3.kind).toBe("numeric");
    if (q3.kind === "numeric") {
      expect(q3.unitLabel).toBe("px/s");
      expect(q3.expectedValue).toBeCloseTo(100, 1);
    }
    const q4 = questions[3];
    if (q4.kind === "choice") {
      expect(q4.prompt).toContain("piksel");
      expect(q4.correctId).toBe("scale");
    }
  });

  it("data kamera terkalibrasi dengan gangguan mutu memicu skenario gangguan tracking", () => {
    const dataset = makeCameraDataset(
      [0, 0.5, 1, 1.5, 2].map((t) => ({
        timestampMs: t * 1000,
        elapsedSeconds: t,
        xPixel: 50 + t * 100,
        trackingConfidence: 0.4,
      })),
      {
        calibration: createCalibration(100, 0.5)!,
        quality: { frames: 20, detected: 5 },
      },
    );
    const questions = buildChallengeQuestions(dataset)!;
    const q3 = questions[2];
    if (q3.kind === "numeric") {
      expect(q3.unitLabel).toBe("m/s");
      expect(q3.expectedValue).toBeCloseTo(0.5, 2);
    }
    const q4 = questions[3];
    if (q4.kind === "choice") {
      expect(q4.correctId).toBe("jump");
    }
  });
});

describe("penilaian numerik, rubrik, dan skor kuis", () => {
  it("parseNumericInput menerima desimal koma maupun titik dan menolak input tidak valid", () => {
    expect(parseNumericInput("0,45")).toBeCloseTo(0.45);
    expect(parseNumericInput(" -1.25 ")).toBeCloseTo(-1.25);
    expect(parseNumericInput("")).toBeNull();
    expect(parseNumericInput("abc")).toBeNull();
  });

  it("gradeNumericAnswer menerapkan toleransi pembulatan", () => {
    expect(gradeNumericAnswer("0,41", 0.4, 0.03)).toEqual({ valid: true, value: 0.41, isCorrect: true });
    expect(gradeNumericAnswer("0,55", 0.4, 0.03)).toEqual({ valid: true, value: 0.55, isCorrect: false });
    expect(gradeNumericAnswer("bukan angka", 0.4, 0.03)).toEqual({ valid: false, value: null, isCorrect: false });
  });

  it("evaluateExplanationRubric mendeteksi unsur konsep fisika, data, dan refleksi", () => {
    const full = evaluateExplanationRubric("Dari grafik, kecepatan naik sesuai prediksi awal.");
    expect(full.hits).toHaveLength(3);
    const empty = evaluateExplanationRubric("Bagus sekali.");
    expect(empty.hits).toHaveLength(0);
  });

  it("computeQuizScore menghitung skor dan persentase dengan benar", () => {
    const answers: ChallengeAnswerRecord[] = [
      { questionId: "1", typeName: "A", userAnswerLabel: "x", correctAnswerLabel: "x", isCorrect: true, feedback: "" },
      { questionId: "2", typeName: "B", userAnswerLabel: "y", correctAnswerLabel: "z", isCorrect: false, feedback: "" },
      { questionId: "3", typeName: "C", userAnswerLabel: "x", correctAnswerLabel: "x", isCorrect: true, feedback: "" },
    ];
    expect(computeQuizScore(answers, 5)).toEqual({ correct: 2, total: 5, percent: 40 });
    expect(computeQuizScore([], 0)).toEqual({ correct: 0, total: 0, percent: 0 });
  });
});
