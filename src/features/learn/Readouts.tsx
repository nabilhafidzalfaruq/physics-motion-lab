import { formatNumber } from "../../lib/format";
import {
  averageAcceleration,
  averageSpeed,
  averageVelocity,
  displacement,
  distanceTravelled,
  positionAt,
  velocityAt,
  type Motion,
} from "../../lib/physics/kinematics";

const show = (value: number | null, unit: string) => (value === null ? "–" : `${formatNumber(value)} ${unit}`);

function Group({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="readouts__group">
      <h3>{title}</h3>
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Readouts({ motion, time }: { motion: Motion; time: number }) {
  const x = positionAt(motion, time);
  const v = velocityAt(motion, time);
  const dx = displacement(motion.x0, x);
  const distance = distanceTravelled(motion, time);

  return (
    <div className="readouts">
      <Group
        title="Vektor (punya arah, bertanda)"
        rows={[
          ["Posisi x", show(x, "m")],
          ["Perpindahan Δx = x − x₀", show(dx, "m")],
          ["Kecepatan saat ini v", show(v, "m/s")],
          ["Kecepatan rata-rata Δx/Δt", show(averageVelocity(dx, time), "m/s")],
          ["Percepatan rata-rata Δv/Δt", show(averageAcceleration(v - motion.v0, time), "m/s²")],
        ]}
      />
      <Group
        title="Skalar (hanya besar, tanpa arah)"
        rows={[
          ["Jarak tempuh", show(distance, "m")],
          ["Kelajuan saat ini |v|", show(Math.abs(v), "m/s")],
          ["Kelajuan rata-rata jarak/Δt", show(averageSpeed(distance, time), "m/s")],
        ]}
      />
    </div>
  );
}
