export type RouteId = "beranda" | "belajar" | "eksperimen" | "tantangan" | "hasil";

export const FLOW: readonly { id: Exclude<RouteId, "beranda">; name: string; task: string }[] = [
  { id: "belajar", name: "Belajar", task: "Pahami posisi, perpindahan, kecepatan, percepatan, dan grafiknya." },
  { id: "eksperimen", name: "Eksperimen", task: "Kumpulkan data posisi terhadap waktu." },
  { id: "tantangan", name: "Tantangan", task: "Jawab soal yang dibuat dari data eksperimen." },
  { id: "hasil", name: "Hasil", task: "Tinjau data, keterbatasan, dan refleksi." },
];

export function parseRoute(hash: string): RouteId {
  const id = hash.replace(/^#\/?/, "");
  return FLOW.some((step) => step.id === id) ? (id as RouteId) : "beranda";
}

export const href = (id: RouteId) => (id === "beranda" ? "#/" : `#/${id}`);
