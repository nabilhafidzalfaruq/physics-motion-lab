import { useMemo } from "react";
import { useDataset } from "../components/DatasetContext";
import { DatasetView } from "../components/DatasetView";
import { computeQuizScore, predictionLabel } from "../features/challenge/quizEngine";
import { ActiveDatasetNote } from "../features/results/ActiveDatasetNote";
import { formatNumber } from "../lib/format";
import { analyzeDataset, MOTION_TYPE_LABELS } from "../lib/physics/measurements";
import { href } from "../lib/routes";

export function ResultPage() {
  const { dataset, prediction, quiz, resetQuiz, reflection, setReflection } = useDataset();

  const analysis = useMemo(
    () => (dataset ? analyzeDataset(dataset, { smooth: dataset.source === "camera" }) : null),
    [dataset],
  );

  const answers = Object.values(quiz.answers);
  const totalQuestions = 5;
  const score = computeQuizScore(answers, totalQuestions);
  const decimals = analysis?.unit === "m" ? 2 : 0;

  return (
    <>
      <h1>Hasil &amp; Refleksi</h1>
      <p className="lead">Ringkasan skor Tantangan, data eksperimen, kesimpulan fisika, dan refleksi kelas.</p>
      <ActiveDatasetNote />

      <section aria-labelledby="skor-kuis">
        <h2 id="skor-kuis">Skor Tantangan</h2>
        {answers.length > 0 ? (
          <>
            <dl className="stats stats--live">
              <div>
                <dt>Skor kuis</dt>
                <dd>
                  {score.correct} / {score.total} ({score.percent}%)
                </dd>
              </div>
              <div>
                <dt>Pertanyaan dijawab</dt>
                <dd>
                  {answers.length} dari {totalQuestions}
                </dd>
              </div>
            </dl>

            <h3>Ringkasan jawaban</h3>
            <ol className="result-answers">
              {answers.map((item) => (
                <li key={item.questionId} className={`feedback ${item.isCorrect ? "feedback--ok" : "feedback--bad"}`}>
                  <p>
                    <strong>{item.typeName}:</strong>{" "}
                    <span>{item.isCorrect ? "Tepat" : "Belum tepat"}</span>
                  </p>
                  <p>
                    Jawaban Anda: <strong>{item.userAnswerLabel}</strong>
                    {!item.isCorrect && (
                      <>
                        {" "}
                        · Jawaban tepat: <strong>{item.correctAnswerLabel}</strong>
                      </>
                    )}
                  </p>
                  <p>{item.feedback}</p>
                  {item.rubricNote && (
                    <p className="hint">
                      Catatan penjelasan Anda: “{item.rubricNote}” (terpenuhi {item.rubricHits?.length ?? 0} dari 3
                      unsur rubrik).
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="empty">
            Belum ada jawaban kuis pada sesi ini. <a href={href("tantangan")}>Kerjakan Tantangan terlebih dahulu</a>.
          </p>
        )}
      </section>

      {dataset && analysis && (
        <>
          <section aria-labelledby="ringkasan-data">
            <h2 id="ringkasan-data">Data eksperimen yang dipakai</h2>
            <DatasetView dataset={dataset} />
          </section>

          <section aria-labelledby="kesimpulan-konsep">
            <h2 id="kesimpulan-konsep">Kesimpulan konsep fisika</h2>
            {analysis.summary ? (
              <div className="sheet">
                <p>
                  Berdasarkan data aktif (
                  {analysis.observedMotion ? MOTION_TYPE_LABELS[analysis.observedMotion] : "pola gerak teramati"}),
                  selama <strong>{formatNumber(analysis.summary.duration, 2)} s</strong> benda mengalami perpindahan{" "}
                  <strong>
                    {formatNumber(analysis.summary.displacement, decimals)} {analysis.unit}
                  </strong>{" "}
                  dan menempuh jarak total{" "}
                  <strong>
                    {formatNumber(analysis.summary.distance, decimals)} {analysis.unit}
                  </strong>
                  .
                </p>
                <ul className="plain-list">
                  <li>
                    <strong>Jarak vs perpindahan:</strong> Jarak adalah panjang seluruh lintasan (selalu ≥ 0), sedangkan
                    perpindahan adalah perubahan posisi <code>Δx = x_akhir − x_awal</code> yang memiliki arah (+/−).
                  </li>
                  <li>
                    <strong>Kelajuan vs kecepatan:</strong> Kelajuan rata-rata (
                    {formatNumber(analysis.summary.averageSpeed, decimals)} {analysis.unit}/s) memakai jarak total,
                    sedangkan kecepatan rata-rata ({formatNumber(analysis.summary.averageVelocity, decimals)}{" "}
                    {analysis.unit}/s) memakai perpindahan.
                  </li>
                  <li>
                    <strong>Satuan &amp; kalibrasi:</strong>{" "}
                    {analysis.unit === "m"
                      ? dataset.source === "simulation"
                        ? "Data Simulasi dihitung langsung dalam meter (m)."
                        : "Data kamera sudah dikalibrasi sehingga posisi dan kecepatan dinyatakan dalam meter (m) dan m/s."
                      : "Data kamera belum dikalibrasi sehingga semua hasil dinyatakan dalam piksel (px), bukan meter."}
                  </li>
                </ul>
              </div>
            ) : (
              <p className="empty">Data belum cukup untuk menyimpulkan besaran gerak.</p>
            )}
          </section>
        </>
      )}

      <section aria-labelledby="batas">
        <h2 id="batas">Catatan kualitas &amp; keterbatasan data</h2>
        {analysis && analysis.issues.length > 0 && (
          <ul className="notice">
            {analysis.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
        <p>
          {dataset?.source === "simulation"
            ? "Data Simulasi menggunakan model ideal tanpa gesekan, tanpa pembulatan piksel, dan tanpa gangguan cahaya. Untuk menguji keterbatasan alat ukur nyata, lakukan perekaman dengan kamera."
            : "Hasil ukur dari kamera selalu mengandung ketidakpastian. Sudut dan perspektif kamera, kamera yang bergeser, pencahayaan, benda yang tertutup (occlusion), ketelitian kalibrasi penggaris, pembulatan piksel, dan frame rate dapat memengaruhi hasil."}
        </p>
      </section>

      <section aria-labelledby="refleksi">
        <h2 id="refleksi">Refleksi</h2>
        {prediction && (
          <p>
            Prediksi awal Anda: <strong>{predictionLabel(prediction)}</strong>.
          </p>
        )}
        <p className="question">
          Apakah hasil eksperimen sesuai prediksi? Jika tidak, apa kemungkinan penyebabnya?
        </p>
        <div className="predict">
          <fieldset>
            <legend>Kesesuaian hasil dengan prediksi</legend>
            {(
              [
                ["ya", "Ya, hasil eksperimen sesuai prediksi"],
                ["sebagian", "Sebagian sesuai, ada sedikit perbedaan pada grafik/angka"],
                ["tidak", "Tidak sesuai prediksi"],
              ] as const
            ).map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="reflection-match"
                  value={value}
                  checked={reflection.matchesPrediction === value}
                  onChange={() => setReflection({ ...reflection, matchesPrediction: value })}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <label className="reflection-box">
            <span>Catatan refleksi Anda (tersimpan selama sesi berlangsung)</span>
            <textarea
              rows={3}
              value={reflection.note}
              onChange={(e) => setReflection({ ...reflection, note: e.target.value })}
              placeholder="Tuliskan alasan mengapa hasil sesuai atau berbeda (misalnya pengaruh gesekan, sudut kamera, kalibrasi, atau gerak benda tidak seragam)..."
            />
          </label>
        </div>

        <div className="button-row">
          <button
            type="button"
            className="button"
            onClick={() => {
              resetQuiz();
              window.location.hash = href("tantangan");
            }}
          >
            Ulangi kuis
          </button>
          <a className="button button--secondary" href={href("eksperimen")}>
            Kembali ke eksperimen
          </a>
        </div>
      </section>
    </>
  );
}
