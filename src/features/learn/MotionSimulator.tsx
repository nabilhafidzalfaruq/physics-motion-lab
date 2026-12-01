import { useMemo } from "react";
import { TimeSeriesChart } from "../../components/TimeSeriesChart";
import { formatNumber } from "../../lib/format";
import { classifyMotion, positionAt, velocityAt, type Motion, type MotionCharacter } from "../../lib/physics/kinematics";
import { PredictionQuestion } from "./PredictionQuestion";
import { Readouts } from "./Readouts";
import { buildSeries, CONTROLS, explainMotion, motionKey, PREDICTION_OPTIONS, SCENARIOS, SIM_DURATION_S } from "./simulation";
import { Track } from "./Track";
import { useSimClock } from "./useSimClock";

export type Prediction = { key: string; choice: MotionCharacter };

type Props = {
  motion: Motion;
  prediction: Prediction | null;
  onMotionChange: (motion: Motion) => void;
  onPredictionChange: (prediction: Prediction | null) => void;
};

export function MotionSimulator({ motion, prediction, onMotionChange, onPredictionChange }: Props) {
  const clock = useSimClock(SIM_DURATION_S);
  const series = useMemo(() => buildSeries(motion), [motion]);
  const actual = classifyMotion(motion, SIM_DURATION_S);
  // Hasil prediksi hanya berlaku untuk parameter yang ditebak.
  const answered = prediction?.key === motionKey(motion);

  const chooseScenario = (next: Motion) => {
    clock.seek(0);
    onPredictionChange(null); // kasus baru: prediksi dulu
    onMotionChange(next);
  };

  const submit = (choice: MotionCharacter) => {
    onPredictionChange({ key: motionKey(motion), choice });
    clock.seek(0);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) clock.play();
  };

  return (
    <div className="sim">
      <div className="segmented" role="group" aria-label="Skenario">
        {SCENARIOS.map((s) => (
          <button key={s.id} type="button" aria-pressed={motionKey(s.motion) === motionKey(motion)} onClick={() => chooseScenario(s.motion)}>
            {s.name}
          </button>
        ))}
      </div>

      <div className="sliders">
        {CONTROLS.map((c) => (
          <label key={c.key}>
            <span>
              {c.label}
              <output>
                {formatNumber(motion[c.key], 1)} {c.unit}
              </output>
            </span>
            <input
              type="range"
              min={c.min}
              max={c.max}
              step={c.step}
              value={motion[c.key]}
              aria-valuetext={`${formatNumber(motion[c.key], 1)} ${c.unit}`}
              onChange={(e) => {
                clock.seek(0);
                onMotionChange({ ...motion, [c.key]: Number(e.target.value) });
              }}
            />
          </label>
        ))}
      </div>

      {prediction === null ? (
        <PredictionQuestion key={motionKey(motion)} onSubmit={submit} />
      ) : (
        <>
          {answered ? (
            <div className={`feedback feedback--${prediction.choice === actual ? "ok" : "bad"}`} role="status">
              <p>
                <strong>{prediction.choice === actual ? "Prediksi Anda tepat." : "Prediksi Anda belum tepat."}</strong>{" "}
                Gerak yang terjadi: {PREDICTION_OPTIONS.find((o) => o.id === actual)!.text.toLowerCase()}.
              </p>
              <p>{explainMotion(motion)}</p>
            </div>
          ) : (
            <div className="feedback" role="status">
              <p>Nilai sudah diubah. Grafik dan animasi mengikuti nilai baru.</p>
              <button type="button" className="button button--secondary" onClick={() => chooseScenario({ ...motion })}>
                Prediksi gerak dengan nilai ini
              </button>
            </div>
          )}

          <Track motion={motion} time={clock.time} />

          <div className="playbar">
            <button type="button" className="button" onClick={clock.playing ? clock.pause : clock.play}>
              {clock.playing ? "Jeda" : "Putar"}
            </button>
            <button type="button" className="button button--secondary" onClick={() => clock.seek(0)}>
              Ke awal
            </button>
            <label>
              <span>
                Waktu t = <output>{formatNumber(clock.time)} s</output>
              </span>
              <input type="range" min={0} max={SIM_DURATION_S} step={0.1} value={clock.time} onChange={(e) => clock.seek(Number(e.target.value))} />
            </label>
          </div>

          <Readouts motion={motion} time={clock.time} />

          <div className="charts">
            <TimeSeriesChart
              title="Grafik posisi–waktu"
              seriesName="Posisi x"
              yLabel="Posisi x (m)"
              unit="m"
              color="#1646c4"
              points={series.map((p) => ({ t: p.t, value: p.x }))}
              current={{ t: clock.time, value: positionAt(motion, clock.time) }}
            />
            <TimeSeriesChart
              title="Grafik kecepatan–waktu"
              seriesName="Kecepatan v"
              yLabel="Kecepatan v (m/s)"
              unit="m/s"
              color="#c2410c"
              points={series.map((p) => ({ t: p.t, value: p.v }))}
              current={{ t: clock.time, value: velocityAt(motion, clock.time) }}
              shadeToCurrent
            />
          </div>
          <p className="hint">
            Kemiringan grafik posisi–waktu adalah kecepatan. Luas arsiran pada grafik kecepatan–waktu (di bawah nol
            bernilai negatif) adalah perpindahan.
          </p>
        </>
      )}
    </div>
  );
}
