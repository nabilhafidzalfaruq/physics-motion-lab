import { useState } from "react";
import { createSampleDataset, getPreset, MOTION_PRESETS } from "../lib/data/sampleDatasets";
import type { MotionKind } from "../types/motion";

const TAPE_LENGTH_M = 1.6;
// Tiga jenis dasar saja: titik gerak bolak-balik akan saling menimpa.
const TAPE_PRESETS = MOTION_PRESETS.slice(0, 3);

/**
 * Pita pewaktu ketik: satu titik setiap 0,1 s. Titik muncul sesuai urutan waktu,
 * sehingga jarak antar titik memperlihatkan jenis geraknya.
 */
export function TickerTape() {
  const [kind, setKind] = useState<MotionKind>("accelerating");
  const { summary } = getPreset(kind);
  const { samples } = createSampleDataset(kind);

  return (
    <figure className="tape">
      <div className="segmented" role="group" aria-label="Jenis gerak pada pita">
        {TAPE_PRESETS.map((preset) => (
          <button
            key={preset.kind}
            type="button"
            aria-pressed={preset.kind === kind}
            onClick={() => setKind(preset.kind)}
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="tape__strip" role="img" aria-label={`Pita titik simulasi. ${summary}`}>
        <div className="tape__track" key={kind}>
          {samples.map((s) => (
            <span
              key={s.timestampMs}
              className="tape__dot"
              style={{
                left: `${(s.positionMeters! / TAPE_LENGTH_M) * 100}%`,
                animationDelay: `${s.elapsedSeconds}s`,
              }}
            />
          ))}
        </div>
        <div className="tape__ruler" aria-hidden="true">
          {[0, 0.4, 0.8, 1.2, 1.6].map((m) => (
            <span key={m} style={{ left: `${(m / TAPE_LENGTH_M) * 100}%` }}>
              {m.toLocaleString("id-ID")} m
            </span>
          ))}
        </div>
      </div>

      <figcaption>
        <strong>{summary}</strong> Data Simulasi, satu titik setiap 0,1 s, gerak ke kanan.
      </figcaption>
    </figure>
  );
}
