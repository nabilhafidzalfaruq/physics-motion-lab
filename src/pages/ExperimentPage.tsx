import { useDataset } from "../components/DatasetContext";
import { DatasetView } from "../components/DatasetView";
import { SourceBadge } from "../components/SourceBadge";
import { PREDICTION_OPTIONS, type MotionPrediction } from "../features/challenge/quizEngine";
import { CameraExperiment } from "../features/tracker/CameraExperiment";
import { createSampleDataset, MOTION_PRESETS } from "../lib/data/sampleDatasets";
import { analyzeDataset } from "../lib/physics/measurements";
import { href } from "../lib/routes";

export function ExperimentPage() {
  const { dataset, setDataset, prediction, setPrediction } = useDataset();
  const usable = dataset !== null && analyzeDataset(dataset).summary !== null;

  return (
    <>
      <h1>Eksperimen</h1>
      <p className="lead">Kumpulkan data posisi benda terhadap waktu.</p>

      <section aria-labelledby="prediksi-awal">
        <h2 id="prediksi-awal">Prediksi sebelum eksperimen (opsional)</h2>
        <p>Pilih perkiraan jenis gerak benda sebelum merekam atau mengambil data, lalu uji di modul Tantangan.</p>
        <div className="segmented" role="group" aria-label="Prediksi gerak sebelum eksperimen">
          {PREDICTION_OPTIONS.filter((o) => o.id !== "rest").map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={prediction === option.id}
              onClick={() => setPrediction(prediction === option.id ? null : (option.id as MotionPrediction))}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="mode-kamera">
        <h2 id="mode-kamera">Pelacakan lewat kamera</h2>
        <CameraExperiment />
      </section>

      <section aria-labelledby="mode-simulasi">
        <h2 id="mode-simulasi">Data contoh tanpa kamera</h2>
        <p>Ambil data contoh dengan memilih jenis geraknya. Data ini dihitung dari rumus gerak, bukan hasil pengukuran.</p>
        <div className="segmented" role="group" aria-label="Ambil data contoh">
          {MOTION_PRESETS.map((preset) => (
            <button
              key={preset.kind}
              type="button"
              aria-pressed={dataset?.label === createSampleDataset(preset.kind).label}
              onClick={() => setDataset(createSampleDataset(preset.kind))}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="data-aktif">
        <h2 id="data-aktif">Data aktif</h2>
        {dataset ? (
          <>
            <p className="active-data" role="status">
              <SourceBadge source={dataset.source} /> {dataset.samples.length} sampel.
            </p>
            <DatasetView key={`${dataset.label}-${dataset.createdAt}`} dataset={dataset} />
            {usable && (
              <a className="button" href={href("tantangan")}>
                Gunakan data ini untuk Tantangan
              </a>
            )}
          </>
        ) : (
          <p className="empty">Belum ada data. Rekam dengan kamera atau pilih salah satu data contoh.</p>
        )}
      </section>
    </>
  );
}
