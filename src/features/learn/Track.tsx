import { formatNumber, formatTick } from "../../lib/format";
import { positionAt, velocityAt, type Motion } from "../../lib/physics/kinematics";
import { trackBound } from "./simulation";

/** Lintasan satu dimensi. Titik jejak dibuat setiap 0,5 s. */
export function Track({ motion, time }: { motion: Motion; time: number }) {
  const bound = trackBound(motion);
  const left = (x: number) => `${((x + bound) / (2 * bound)) * 100}%`;
  const x = positionAt(motion, time);
  const v = velocityAt(motion, time);
  const direction = Math.abs(v) < 0.05 ? 0 : Math.sign(v);
  const trail = Array.from({ length: Math.floor(time * 2 + 1e-9) + 1 }, (_, i) => positionAt(motion, i / 2));
  const ticks = [-1, -0.5, 0, 0.5, 1].map((f) => f * bound);

  return (
    <div
      className="track"
      role="img"
      aria-label={`Lintasan. Benda di posisi ${formatNumber(x)} meter, posisi awal ${formatNumber(motion.x0)} meter. Arah positif ke kanan.`}
    >
      <p className="track__direction">Arah positif ke kanan →</p>
      <div className="track__lane">
        {trail.map((p, i) => (
          <span key={i} className="track__dot" style={{ left: left(p) }} />
        ))}
        <span className="track__start" style={{ left: left(motion.x0) }} />
        <span className="track__object" style={{ left: left(x) }}>
          {direction !== 0 && <span className={`track__arrow track__arrow--${direction > 0 ? "right" : "left"}`} />}
        </span>
      </div>
      <div className="track__ruler">
        {ticks.map((m) => (
          <span key={m} style={{ left: left(m) }}>
            {formatTick(m)} m
          </span>
        ))}
      </div>
      <p className="track__key">
        <span className="track__key-start" /> posisi awal <span className="track__key-object" /> benda (panah = arah
        kecepatan) <span className="track__key-dot" /> jejak tiap 0,5 s
      </p>
    </div>
  );
}
