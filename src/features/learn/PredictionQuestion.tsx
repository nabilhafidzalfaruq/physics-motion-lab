import { useState } from "react";
import type { MotionCharacter } from "../../lib/physics/kinematics";
import { PREDICTION_OPTIONS, SIM_DURATION_S } from "./simulation";

export function PredictionQuestion({ onSubmit }: { onSubmit: (choice: MotionCharacter) => void }) {
  const [choice, setChoice] = useState<MotionCharacter | null>(null);

  return (
    <form
      className="predict"
      onSubmit={(e) => {
        e.preventDefault();
        if (choice) onSubmit(choice);
      }}
    >
      <fieldset>
        <legend>Prediksi dulu: bagaimana gerak benda selama {SIM_DURATION_S} s dengan nilai di atas?</legend>
        {PREDICTION_OPTIONS.map((option) => (
          <label key={option.id}>
            <input type="radio" name="prediksi" checked={choice === option.id} onChange={() => setChoice(option.id)} />
            {option.text}
          </label>
        ))}
      </fieldset>
      <button type="submit" className="button" disabled={!choice}>
        Kirim prediksi dan lihat geraknya
      </button>
    </form>
  );
}
