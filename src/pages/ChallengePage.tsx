import { useEffect, useMemo } from "react";
import { useDataset } from "../components/DatasetContext";
import { ChallengeQuiz } from "../features/challenge/ChallengeQuiz";
import { createSampleDataset, MOTION_PRESETS } from "../lib/data/sampleDatasets";
import { analyzeDataset } from "../lib/physics/measurements";
import { href } from "../lib/routes";

export function ChallengePage() {
  const { dataset, setDataset } = useDataset();
  const fallback = useMemo(() => createSampleDataset("accelerating"), []);
  const activeDataset = dataset ?? fallback;

  useEffect(() => {
    if (!dataset) {
      setDataset(fallback);
    }
  }, [dataset, fallback, setDataset]);

  const usable = analyzeDataset(activeDataset).points.length >= 3;

  return (
    <>
      <h1>Tantangan</h1>
      <p className="lead">Kuis berbasis data eksperimen atau Data Simulasi.</p>

      {usable ? (
        <ChallengeQuiz dataset={activeDataset} />
      ) : (
        <div className="notice" role="alert">
          <p>
            <strong>Data belum memenuhi syarat kuis.</strong> Diperlukan minimal 3 sampel valid agar grafik posisi–waktu
            dan perhitungan kecepatan dapat dibuat.
          </p>
          <div className="button-row">
            <button
              type="button"
              className="button"
              onClick={() => setDataset(createSampleDataset("accelerating"))}
            >
              Gunakan Data Simulasi
            </button>
            <a className="button button--secondary" href={href("eksperimen")}>
              Kembali ke Eksperimen
            </a>
          </div>
        </div>
      )}

      <section aria-labelledby="ganti-data-simulasi">
        <h2 id="ganti-data-simulasi">Uji dengan Data Simulasi lain (tanpa kamera)</h2>
        <p>
          Jika kamera tidak tersedia atau Anda ingin membandingkan jenis gerak lain untuk tantangan Eksperimen Mandiri,
          pilih salah satu Data Simulasi di bawah ini. Mengganti dataset akan memulai ulang kuis.
        </p>
        <div className="segmented" role="group" aria-label="Pilih Data Simulasi untuk Tantangan">
          {MOTION_PRESETS.map((preset) => (
            <button
              key={preset.kind}
              type="button"
              aria-pressed={activeDataset.label === createSampleDataset(preset.kind).label}
              onClick={() => setDataset(createSampleDataset(preset.kind))}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <p>
          Atau <a href={href("eksperimen")}>rekam percobaan kamera baru di halaman Eksperimen</a>.
        </p>
      </section>
    </>
  );
}
