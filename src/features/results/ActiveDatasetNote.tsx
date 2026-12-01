import { useDataset } from "../../components/DatasetContext";
import { SourceBadge } from "../../components/SourceBadge";
import { href } from "../../lib/routes";

export function ActiveDatasetNote() {
  const { dataset } = useDataset();

  if (!dataset) {
    return (
      <p className="empty">
        Belum ada data eksperimen. <a href={href("eksperimen")}>Ambil data di halaman Eksperimen</a>.
      </p>
    );
  }

  return (
    <p className="active-data">
      <SourceBadge source={dataset.source} /> {dataset.label.replace("Data Simulasi: ", "")}, {dataset.samples.length} sampel.
    </p>
  );
}
