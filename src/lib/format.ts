/** Format angka bergaya Indonesia (koma desimal), tanpa "-0". */
export function formatNumber(value: number, decimals = 2): string {
  const safe = Math.abs(value) < 0.5 * 10 ** -decimals ? 0 : value;
  return safe.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Untuk skala grafik: tanpa nol tambahan di belakang koma. */
export const formatTick = (value: number) => value.toLocaleString("id-ID", { maximumFractionDigits: 2 });
