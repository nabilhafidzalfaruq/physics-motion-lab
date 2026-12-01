export type FrameResult = { x: number; y: number; confidence: number } | null;

export type QualityLevel = "good" | "unstable" | "lost";

/** Penilaian mutu dari sejumlah frame terakhir. */
export function assessQuality(recent: FrameResult[], frameWidth: number): QualityLevel {
  if (recent.length === 0 || recent.slice(-5).every((r) => r === null)) return "lost";
  const found = recent.filter((r) => r !== null);
  const confidence = found.reduce((sum, r) => sum + r.confidence, 0) / found.length;
  // lompatan besar antar frame berurutan menandakan tracking pindah ke benda lain
  const jumped = recent.some((r, i) => {
    const previous = recent[i - 1];
    return !!r && !!previous && Math.hypot(r.x - previous.x, r.y - previous.y) > frameWidth * 0.2;
  });
  return found.length / recent.length < 0.8 || confidence < 0.6 || jumped ? "unstable" : "good";
}
