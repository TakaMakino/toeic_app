import { useState, useCallback } from "react";
import type { AppPhase, QuizMode } from "./types";
import { generateQuestion } from "./api/claude";

const CHOICE_LABELS = ["A", "B", "C", "D"];

const CHOICE_COLORS = {
  default: "bg-white border-gray-200 hover:border-blue-400 hover:bg-blue-50",
  correct: "bg-green-50 border-green-500 text-green-800",
  incorrect: "bg-red-50 border-red-400 text-red-800",
  missed: "bg-green-50 border-green-300 text-green-700",
};

export default function App() {
  const [mode, setMode] = useState<QuizMode>("vocabulary");
  const [phase, setPhase] = useState<AppPhase>({ kind: "idle" });
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const startQuestion = useCallback(async (quizMode: QuizMode) => {
    setPhase({ kind: "loading" });
    try {
      const question = await generateQuestion(quizMode);
      setPhase({ kind: "question", question });
    } catch (err) {
      const message = err instanceof Error ? err.message : "APIエラーが発生しました";
      setPhase({ kind: "error", message });
    }
  }, []);

  const handleModeChange = (newMode: QuizMode) => {
    setMode(newMode);
    setPhase({ kind: "idle" });
  };

  const handleAnswer = (selected: string) => {
    if (phase.kind !== "question") return;
    const isCorrect = selected === phase.question.answer;
    setScore((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
    }));
    setPhase({ kind: "answered", question: phase.question, selected, isCorrect });
  };

  const handleNext = () => startQuestion(mode);

  const getChoiceStyle = (label: string) => {
    if (phase.kind !== "answered") return CHOICE_COLORS.default;
    const { selected, question } = phase;
    if (label === selected && label === question.answer) return CHOICE_COLORS.correct;
    if (label === selected && label !== question.answer) return CHOICE_COLORS.incorrect;
    if (label === question.answer) return CHOICE_COLORS.missed;
    return "bg-white border-gray-200 opacity-50";
  };

  const question = phase.kind === "question" || phase.kind === "answered"
    ? phase.question
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800">TOEIC学習アプリ</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">
              正答率:{" "}
              <span className="font-semibold text-gray-800">
                {score.total > 0
                  ? `${score.correct}/${score.total}問`
                  : "—"}
              </span>
            </span>
            {score.total > 0 && (
              <span
                className={`text-sm font-bold px-2 py-0.5 rounded-full ${
                  score.correct / score.total >= 0.7
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-100 text-orange-700"
                }`}
              >
                {Math.round((score.correct / score.total) * 100)}%
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Mode Selector */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden mb-8 bg-white shadow-sm">
          {(["vocabulary", "grammar"] as QuizMode[]).map((m) => (
            <button
              key={m}
              onClick={() => handleModeChange(m)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                mode === m
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {m === "vocabulary" ? "📝 語彙ドリル" : "📐 文法ドリル"}
            </button>
          ))}
        </div>

        {/* Content Area */}
        {phase.kind === "idle" && (
          <div className="text-center py-16">
            <p className="text-gray-500 mb-6">
              {mode === "vocabulary" ? "語彙" : "文法"}問題を生成して練習を始めましょう
            </p>
            <button
              onClick={() => startQuestion(mode)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors shadow-sm"
            >
              スタート
            </button>
          </div>
        )}

        {phase.kind === "loading" && (
          <div className="text-center py-16">
            <div className="inline-block w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
            <p className="text-gray-500">問題を生成中...</p>
          </div>
        )}

        {phase.kind === "error" && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-700 font-medium mb-2">エラーが発生しました</p>
            <p className="text-red-500 text-sm mb-4">{phase.message}</p>
            <button
              onClick={() => startQuestion(mode)}
              className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 py-2 rounded-lg transition-colors"
            >
              再試行
            </button>
          </div>
        )}

        {question && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Question */}
            <div className="p-6 border-b border-gray-100">
              <span className="inline-block text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded mb-3">
                {mode === "vocabulary" ? "語彙" : "文法"}
              </span>
              <p className="text-gray-800 text-lg leading-relaxed font-medium">
                {question.question}
              </p>
            </div>

            {/* Choices */}
            <div className="p-6 grid gap-3">
              {question.choices.map((choice, i) => {
                const label = CHOICE_LABELS[i];
                const style = getChoiceStyle(label);
                const isClickable = phase.kind === "question";
                return (
                  <button
                    key={label}
                    onClick={() => isClickable && handleAnswer(label)}
                    disabled={!isClickable}
                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all text-sm font-medium ${style} ${
                      isClickable ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            {/* Feedback */}
            {phase.kind === "answered" && (
              <div
                className={`mx-6 mb-6 p-4 rounded-lg border ${
                  phase.isCorrect
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}
              >
                <p
                  className={`font-semibold mb-2 ${
                    phase.isCorrect ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {phase.isCorrect ? "✓ 正解！" : `✗ 不正解 — 正解は ${phase.question.answer}`}
                </p>
                <p className="text-gray-700 text-sm leading-relaxed">
                  {phase.question.explanation}
                </p>
              </div>
            )}

            {/* Next Button */}
            {phase.kind === "answered" && (
              <div className="px-6 pb-6">
                <button
                  onClick={handleNext}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors"
                >
                  次の問題へ →
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
