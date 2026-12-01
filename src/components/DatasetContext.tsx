import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { ChallengeAnswerRecord, MotionPrediction } from "../features/challenge/quizEngine";
import type { MotionDataset } from "../types/motion";

export type QuizState = {
  currentIndex: number;
  answers: Record<string, ChallengeAnswerRecord>;
  completed: boolean;
};

export type ReflectionState = {
  matchesPrediction: "ya" | "sebagian" | "tidak" | "";
  note: string;
};

const INITIAL_QUIZ: QuizState = { currentIndex: 0, answers: {}, completed: false };
const INITIAL_REFLECTION: ReflectionState = { matchesPrediction: "", note: "" };

type DatasetStore = {
  dataset: MotionDataset | null;
  setDataset: (dataset: MotionDataset | null) => void;
  prediction: MotionPrediction | null;
  setPrediction: (prediction: MotionPrediction | null) => void;
  quiz: QuizState;
  submitQuizAnswer: (record: ChallengeAnswerRecord) => void;
  setQuizIndex: (index: number) => void;
  completeQuiz: () => void;
  resetQuiz: () => void;
  reflection: ReflectionState;
  setReflection: (reflection: ReflectionState) => void;
};

const Context = createContext<DatasetStore | null>(null);

/** Dataset aktif, prediksi, skor kuis, dan refleksi selama sesi. Disimpan di memori saja. */
export function DatasetProvider({ children }: { children: ReactNode }) {
  const [dataset, setDatasetState] = useState<MotionDataset | null>(null);
  const [prediction, setPrediction] = useState<MotionPrediction | null>(null);
  const [quiz, setQuiz] = useState<QuizState>(INITIAL_QUIZ);
  const [reflection, setReflection] = useState<ReflectionState>(INITIAL_REFLECTION);

  const setDataset = useCallback((next: MotionDataset | null) => {
    setDatasetState(next);
    setQuiz(INITIAL_QUIZ);
  }, []);

  const submitQuizAnswer = useCallback((record: ChallengeAnswerRecord) => {
    setQuiz((prev) => ({
      ...prev,
      answers: { ...prev.answers, [record.questionId]: record },
    }));
  }, []);

  const setQuizIndex = useCallback((currentIndex: number) => {
    setQuiz((prev) => ({ ...prev, currentIndex }));
  }, []);

  const completeQuiz = useCallback(() => {
    setQuiz((prev) => ({ ...prev, completed: true }));
  }, []);

  const resetQuiz = useCallback(() => {
    setQuiz(INITIAL_QUIZ);
  }, []);

  return (
    <Context.Provider
      value={{
        dataset,
        setDataset,
        prediction,
        setPrediction,
        quiz,
        submitQuizAnswer,
        setQuizIndex,
        completeQuiz,
        resetQuiz,
        reflection,
        setReflection,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useDataset(): DatasetStore {
  const store = useContext(Context);
  if (!store) throw new Error("useDataset harus dipakai di dalam DatasetProvider");
  return store;
}
