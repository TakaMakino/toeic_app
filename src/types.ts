export type QuizMode = "vocabulary" | "grammar";

export interface Question {
  question: string;
  choices: string[];
  answer: string;
  explanation: string;
}

export type AppPhase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "question"; question: Question }
  | { kind: "answered"; question: Question; selected: string; isCorrect: boolean }
  | { kind: "error"; message: string };
