import {
  Area,
  CartesianGrid,
  ComposedChart,
  Label,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { niceScale } from "../lib/chartScale";
import { formatNumber, formatTick } from "../lib/format";

type Props = {
  title: string;
  seriesName: string;
  yLabel: string;
  unit: string;
  color: string;
  points: { t: number; value: number }[];
  /** Penanda posisi waktu sekarang */
  current?: { t: number; value: number };
  /** Arsir luas antara grafik dan sumbu nol sampai waktu sekarang */
  shadeToCurrent?: boolean;
  /** Ujung sumbu waktu; bawaan: waktu titik terakhir */
  tMax?: number;
  /** Tandai tiap titik data (untuk data pengamatan) */
  showDots?: boolean;
};

export function TimeSeriesChart({ title, seriesName, yLabel, unit, color, points, current, shadeToCurrent, tMax, showDots }: Props) {
  const { domain, ticks } = niceScale(points.map((p) => p.value));
  const end = tMax ?? (points.length ? points[points.length - 1].t : 1);
  const timeTicks = niceScale([0, end], 4).ticks.filter((t) => t <= end);
  const data = points.map((p) => ({
    ...p,
    shade: shadeToCurrent && current && p.t <= current.t + 1e-9 ? p.value : null,
  }));

  return (
    <figure className="chart">
      <figcaption>
        <strong>{title}</strong>
        <span className="chart__legend">
          <i style={{ background: color }} aria-hidden="true" />
          {seriesName} ({unit})
        </span>
      </figcaption>
      <div role="img" aria-label={`${title}. Nilainya tersedia sebagai angka atau tabel di halaman ini.`}>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 22, left: 4 }}>
            <CartesianGrid stroke="#e3e9f2" />
            <XAxis dataKey="t" type="number" domain={[0, end]} ticks={timeTicks} tickFormatter={formatTick} stroke="#46536f">
              <Label value="Waktu t (s)" position="insideBottom" offset={-16} fill="#14213d" />
            </XAxis>
            <YAxis domain={domain} ticks={ticks} tickFormatter={formatTick} stroke="#46536f" width={62}>
              <Label value={yLabel} angle={-90} position="insideLeft" fill="#14213d" style={{ textAnchor: "middle" }} />
            </YAxis>
            <ReferenceLine y={0} stroke="#14213d" />
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const p = active ? (payload?.[0]?.payload as { t: number; value: number } | undefined) : undefined;
                return p ? (
                  <div className="chart__tip">
                    t = {formatNumber(p.t, 1)} s
                    <br />
                    {seriesName}: {formatNumber(p.value)} {unit}
                  </div>
                ) : null;
              }}
            />
            {shadeToCurrent && (
              <Area dataKey="shade" type="linear" stroke="none" fill={color} fillOpacity={0.18} isAnimationActive={false} activeDot={false} />
            )}
            <Line dataKey="value" type="linear" stroke={color} strokeWidth={showDots ? 2 : 3} dot={showDots ? { r: 3, fill: color, strokeWidth: 0 } : false} isAnimationActive={false} />
            {current && <ReferenceDot x={current.t} y={current.value} r={6} fill={color} stroke="#fff" strokeWidth={2} />}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
