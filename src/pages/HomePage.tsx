import { TickerTape } from "../components/TickerTape";
import { CameraStatusPanel } from "../features/tracker/CameraStatusPanel";
import { FLOW, href } from "../lib/routes";

export function HomePage() {
  return (
    <>
      <section className="hero">
        <h1>Amati geraknya, ukur, lalu buktikan.</h1>
        <p className="lead">
          Laboratorium digital untuk mempelajari gerak lurus: dari konsep, ke data posisi terhadap waktu, sampai kuis
          dari data itu.
        </p>
        <a className="button" href={href("belajar")}>
          Mulai belajar
        </a>
        <TickerTape />
      </section>

      <section aria-labelledby="alur">
        <h2 id="alur">Alur sesi</h2>
        <ol className="steps">
          {FLOW.map((step, i) => (
            <li key={step.id}>
              <a href={href(step.id)}>
                <span className="steps__num">{i + 1}</span>
                <span className="steps__name">{step.id === "hasil" ? "Hasil & Refleksi" : step.name}</span>
                <span className="steps__task">{step.task}</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="kamera">
        <h2 id="kamera">Sebelum memakai kamera</h2>
        <p>
          Eksperimen kamera memerlukan izin Anda dan harus dibuka lewat HTTPS atau localhost. Tanpa kamera, sesi tetap
          dapat dijalankan dengan Data Simulasi.
        </p>
        <CameraStatusPanel />
      </section>
    </>
  );
}
