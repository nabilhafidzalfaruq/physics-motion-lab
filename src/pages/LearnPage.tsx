import { useState } from "react";
import { CONCEPTS } from "../features/learn/concepts";
import { MotionSimulator, type Prediction } from "../features/learn/MotionSimulator";
import { scenarioMotion, type ScenarioId } from "../features/learn/simulation";

export function LearnPage() {
  const [tab, setTab] = useState<"konsep" | "simulasi">("konsep");
  const [activeId, setActiveId] = useState(CONCEPTS[0].id);
  const [motion, setMotion] = useState(() => scenarioMotion("faster"));
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const concept = CONCEPTS.find((c) => c.id === activeId) ?? CONCEPTS[0];

  const trySimulation = (scenario: ScenarioId) => {
    setMotion(scenarioMotion(scenario));
    setPrediction(null);
    setTab("simulasi");
  };

  return (
    <>
      <h1>Belajar</h1>
      <div className="segmented segmented--tabs" role="group" aria-label="Bagian">
        <button type="button" aria-pressed={tab === "konsep"} onClick={() => setTab("konsep")}>
          Konsep
        </button>
        <button type="button" aria-pressed={tab === "simulasi"} onClick={() => setTab("simulasi")}>
          Simulasi gerak
        </button>
      </div>

      {tab === "konsep" ? (
        <div className="learn">
          <ul className="topics">
            {CONCEPTS.map((c) => (
              <li key={c.id}>
                <button type="button" aria-pressed={c.id === concept.id} onClick={() => setActiveId(c.id)}>
                  {c.title}
                </button>
              </li>
            ))}
          </ul>

          <article className="sheet" aria-live="polite">
            <h2>{concept.title}</h2>
            <p>{concept.idea}</p>
            {concept.formula && (
              <div className="formula">
                <p className="formula__expr">{concept.formula.expression}</p>
                <p>{concept.formula.units}</p>
              </div>
            )}
            <p>
              <strong>Contoh.</strong> {concept.example}
            </p>
            <button type="button" className="button button--secondary" onClick={() => trySimulation(concept.scenario)}>
              Coba di simulasi
            </button>
          </article>
        </div>
      ) : (
        <MotionSimulator motion={motion} prediction={prediction} onMotionChange={setMotion} onPredictionChange={setPrediction} />
      )}
    </>
  );
}
