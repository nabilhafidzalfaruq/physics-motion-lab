import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useDataset } from "../../components/DatasetContext";
import { SourceBadge } from "../../components/SourceBadge";
import { TimeSeriesChart } from "../../components/TimeSeriesChart";
import { formatNumber } from "../../lib/format";
import { analyzeDataset } from "../../lib/physics/measurements";
import { href } from "../../lib/routes";
import type { MotionDataset } from "../../types/motion";
import {
  buildChallengeQuestions,
  computeQuizScore,
  evaluateExplanationRubric,
  gradeNumericAnswer,
  type ChallengeAnswerRecord,
  type ChallengeQuestion,
} from "./quizEngine";

type Props = {
  dataset: MotionDataset;
};

export function ChallengeQuiz({ dataset }: Props) {
  const { prediction, quiz, submitQuizAnswer, setQuizIndex, completeQuiz, resetQuiz } = useDataset();

  const analysis = useMemo(
    () => analyzeDataset(dataset, { smooth: dataset.source === "camera" }),
    [dataset],
  );
  const questions = useMemo(() => buildChallengeQuestions(dataset, prediction), [dataset, prediction]);

  const [selectedChoice, setSelectedChoice] = useState("");
  const [numericText, setNumericText] = useState("");
  const [shortNote, setShortNote] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const safeIndex = questions ? Math.min(quiz.currentIndex, questions.length - 1) : 0;
  const question: ChallengeQuestion | null = questions ? questions[safeIndex] : null;
  const existingRecord = question ? quiz.answers[question.id] : undefined;

  useEffect(() => {
    setSelectedChoice("");
    setNumericText("");
    setShortNote("");
    setInputError(null);
  }, [safeIndex, dataset]);

  if (!questions || !question) {
    return (
      <div className="notice" role="alert">
        Data saat ini belum memiliki cukup sampel valid (minimal 3 sampel) untuk membuat kuis grafik dan hitungan
        kecepatan.
      </div>
    );
  }

  const answeredList = Object.values(quiz.answers);
  const score = computeQuizScore(answeredList, questions.length);
  const allAnswered = questions.every((q) => Boolean(quiz.answers[q.id]));
  const hidePresetName = dataset.source === "simulation" && !quiz.answers["prediksi"];
  const tMax = analysis.points.length ? analysis.points[analysis.points.length - 1].t : 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (existingRecord) return;

    let record: ChallengeAnswerRecord;

    if (question.kind === "choice") {
      const chosen = question.choices.find((c) => c.id === selectedChoice);
      if (!chosen) {
        setInputError("Pilih salah satu jawaban terlebih dahulu.");
        return;
      }
      const correctChoice = question.choices.find((c) => c.id === question.correctId)!;
      const isCorrect = chosen.id === question.correctId;
      const trimmedNote = shortNote.trim();
      const rubric = question.optionalNotePrompt && trimmedNote ? evaluateExplanationRubric(trimmedNote) : null;

      record = {
        questionId: question.id,
        typeName: question.typeName,
        userAnswerLabel: chosen.label,
        correctAnswerLabel: correctChoice.label,
        isCorrect,
        feedback: question.explanation,
        rubricNote: trimmedNote || undefined,
        rubricHits: rubric?.hits,
      };
    } else {
      const graded = gradeNumericAnswer(numericText, question.expectedValue, question.tolerance);
      if (!graded.valid || graded.value === null) {
        setInputError("Masukkan angka yang valid, misalnya 0,40 atau -0,25.");
        return;
      }
      record = {
        questionId: question.id,
        typeName: question.typeName,
        userAnswerLabel: `${formatNumber(graded.value, question.positionUnit === "m" ? 2 : 0)} ${question.unitLabel}`,
        correctAnswerLabel: `${formatNumber(question.expectedValue, 2)} ${question.unitLabel}`,
        isCorrect: graded.isCorrect,
        feedback: question.explanation,
      };
    }

    setInputError(null);
    submitQuizAnswer(record);
  };

  const goNext = () => {
    if (safeIndex < questions.length - 1) {
      setQuizIndex(safeIndex + 1);
    } else {
      completeQuiz();
      window.location.hash = href("hasil");
    }
  };

  return (
    <div className="challenge">
      <div className="challenge__meta">
        <p className="active-data">
          <SourceBadge source={dataset.source} />{" "}
          {hidePresetName ? "Skenario gerak (tersembunyi sampai Prediksi Gerak dijawab)" : dataset.label.replace("Data Simulasi: ", "")}
          {", "}
          {analysis.points.length} sampel valid ({analysis.unit}).
        </p>
        <p className="challenge__progress" role="status">
          <strong>
            Pertanyaan {safeIndex + 1} dari {questions.length}
          </strong>{" "}
          · {question.typeName} · Skor sementara: {score.correct} dari {answeredList.length} dijawab
        </p>
      </div>

      {question.kind === "choice" && question.showPositionChart && (
        <div className="challenge__chart">
          <TimeSeriesChart
            title="Grafik posisi–waktu dari data aktif"
            seriesName="Posisi"
            yLabel={`Posisi (${analysis.unit})`}
            unit={analysis.unit}
            color="#1646c4"
            tMax={tMax}
            showDots={analysis.points.length <= 120}
            points={analysis.points.map((p) => ({ t: p.t, value: p.position }))}
          />
        </div>
      )}

      {question.kind === "numeric" && (
        <div className="table-wrap challenge__points">
          <table>
            <caption>Dua titik data dari hasil pengamatan</caption>
            <thead>
              <tr>
                <th scope="col">Titik</th>
                <th scope="col">Waktu t (s)</th>
                <th scope="col">Posisi ({question.positionUnit})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Titik A (awal)</td>
                <td>{question.pointA.tText}</td>
                <td>{question.pointA.xText}</td>
              </tr>
              <tr>
                <td>Titik B (akhir)</td>
                <td>{question.pointB.tText}</td>
                <td>{question.pointB.xText}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <form className="predict challenge__form" onSubmit={handleSubmit}>
        {question.kind === "choice" ? (
          <fieldset disabled={Boolean(existingRecord)}>
            <legend>{question.prompt}</legend>
            {question.hint && <p className="hint">{question.hint}</p>}
            {question.choices.map((choice) => (
              <label key={choice.id}>
                <input
                  type="radio"
                  name={`q-${question.id}`}
                  value={choice.id}
                  checked={
                    existingRecord ? existingRecord.userAnswerLabel === choice.label : selectedChoice === choice.id
                  }
                  onChange={() => setSelectedChoice(choice.id)}
                />
                <span>{choice.label}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <div className="sheet challenge__numeric">
            <p className="question">{question.prompt}</p>
            {question.hint && <p className="hint">{question.hint}</p>}
            <label className="numeric-input">
              <span>Jawaban Anda ({question.unitLabel})</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="Contoh: 0,40"
                disabled={Boolean(existingRecord)}
                value={existingRecord ? existingRecord.userAnswerLabel.replace(` ${question.unitLabel}`, "") : numericText}
                onChange={(e) => setNumericText(e.target.value)}
              />
            </label>
          </div>
        )}

        {question.kind === "choice" && question.optionalNotePrompt && (
          <div className="challenge__note-box">
            <label>
              <span>{question.optionalNotePrompt}</span>
              <textarea
                rows={3}
                disabled={Boolean(existingRecord)}
                value={existingRecord ? existingRecord.rubricNote ?? "" : shortNote}
                onChange={(e) => setShortNote(e.target.value)}
                placeholder="Contoh: Hasil sesuai prediksi karena grafik posisi melengkung ke atas dan kecepatan bertambah dari data awal ke akhir..."
              />
            </label>
          </div>
        )}

        {inputError && (
          <p className="notice" role="alert">
            {inputError}
          </p>
        )}

        {!existingRecord && (
          <div className="button-row">
            <button type="submit" className="button">
              Periksa jawaban
            </button>
          </div>
        )}
      </form>

      {existingRecord && (
        <div
          className={`feedback ${existingRecord.isCorrect ? "feedback--ok" : "feedback--bad"}`}
          role="status"
        >
          <p>
            <strong>{existingRecord.isCorrect ? "Jawaban tepat." : "Belum tepat."}</strong>{" "}
            {!existingRecord.isCorrect && (
              <>
                Jawaban yang tepat: <strong>{existingRecord.correctAnswerLabel}</strong>.
              </>
            )}
          </p>
          <p>{existingRecord.feedback}</p>
          {existingRecord.rubricNote && (
            <p className="hint">
              Rubrik penjelasan singkat: terpenuhi {existingRecord.rubricHits?.length ?? 0} dari 3 unsur
              {existingRecord.rubricHits && existingRecord.rubricHits.length > 0
                ? ` (${existingRecord.rubricHits.join("; ")})`
                : " — coba sebutkan besaran gerak, bukti grafik/angka, dan kaitannya dengan prediksi"}
              .
            </p>
          )}
        </div>
      )}

      <div className="button-row challenge__nav">
        <button
          type="button"
          className="button button--secondary"
          disabled={safeIndex === 0}
          onClick={() => setQuizIndex(Math.max(0, safeIndex - 1))}
        >
          Sebelumnya
        </button>

        {existingRecord ? (
          <button type="button" className="button" onClick={goNext}>
            {safeIndex < questions.length - 1 ? "Pertanyaan berikutnya" : "Lihat Hasil & Refleksi"}
          </button>
        ) : (
          safeIndex < questions.length - 1 && (
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setQuizIndex(safeIndex + 1)}
            >
              Lewati dulu
            </button>
          )
        )}

        {allAnswered && safeIndex < questions.length - 1 && (
          <a className="button" href={href("hasil")} onClick={() => completeQuiz()}>
            Buka Hasil &amp; Refleksi
          </a>
        )}

        {answeredList.length > 0 && (
          <button type="button" className="button button--secondary" onClick={resetQuiz}>
            Ulangi kuis
          </button>
        )}
      </div>
    </div>
  );
}
