/** Membuat batas dan garis skala dengan angka bulat; nol selalu ikut ditampilkan. */
export function niceScale(values: number[], targetSteps = 5) {
  let min = Math.min(0, ...values);
  let max = Math.max(0, ...values);
  if (max - min < 1e-9) {
    min -= 1;
    max += 1;
  }
  const rough = (max - min) / targetSteps;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * ([1, 2, 2.5, 5, 10].find((f) => f * power >= rough) ?? 10);
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toFixed(6)));
  return { domain: [ticks[0], ticks[ticks.length - 1]] as [number, number], ticks };
}
