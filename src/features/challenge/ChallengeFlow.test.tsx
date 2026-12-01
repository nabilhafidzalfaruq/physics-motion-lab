import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DatasetProvider } from "../../components/DatasetContext";
import { createSampleDataset } from "../../lib/data/sampleDatasets";
import { ChallengePage } from "../../pages/ChallengePage";
import { ExperimentPage } from "../../pages/ExperimentPage";
import { HomePage } from "../../pages/HomePage";
import { LearnPage } from "../../pages/LearnPage";
import { ResultPage } from "../../pages/ResultPage";
import { ChallengeQuiz } from "./ChallengeQuiz";

describe("render seluruh halaman alur utama", () => {
  it("halaman Beranda, Belajar, Eksperimen, Tantangan, dan Hasil dapat dirender tanpa error", () => {
    const html = renderToStaticMarkup(
      <DatasetProvider>
        <HomePage />
        <LearnPage />
        <ExperimentPage />
        <ChallengePage />
        <ResultPage />
      </DatasetProvider>,
    );
    expect(html).toContain("Amati geraknya, ukur, lalu buktikan.");
    expect(html).toContain("Eksperimen");
    expect(html).toContain("Tantangan");
    expect(html).toContain("Hasil &amp; Refleksi");
    expect(html).not.toContain("Belum tersedia");
  });

  it("ChallengeQuiz merender pertanyaan pertama dengan progres dan menyembunyikan nama skenario simulasi", () => {
    const sim = createSampleDataset("accelerating");
    const html = renderToStaticMarkup(
      <DatasetProvider>
        <ChallengeQuiz dataset={sim} />
      </DatasetProvider>,
    );
    expect(html).toContain("Pertanyaan 1 dari 5");
    expect(html).toContain("Prediksi Gerak");
    expect(html).toContain("Data Simulasi");
    expect(html).not.toContain("dipercepat</");
  });
});
