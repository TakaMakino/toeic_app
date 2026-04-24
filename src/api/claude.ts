import Anthropic from "@anthropic-ai/sdk";
import type { Question, QuizMode } from "../types";

const client = new Anthropic({
  apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY,
  dangerouslyAllowBrowser: true,
});

const SYSTEM_PROMPT = `You are a TOEIC exam expert creating practice questions for Japanese learners targeting 600-800+ scores.

For vocabulary questions: Create Part 5 style fill-in-the-blank sentences using TOEIC-frequency business vocabulary.
For grammar questions: Test parts of speech, verb tense, voice (active/passive), prepositions, conjunctions, and other TOEIC-common grammar patterns.

Rules:
- The blank in the question is represented by ___
- Choices must be formatted exactly as: "A. word", "B. word", "C. word", "D. word"
- The answer field must be exactly one of: "A", "B", "C", or "D"
- The explanation must be in Japanese and explain why the correct answer is right

You must respond with ONLY a valid JSON object in this exact format:
{
  "question": "sentence with ___ for the blank",
  "choices": ["A. word1", "B. word2", "C. word3", "D. word4"],
  "answer": "B",
  "explanation": "日本語の解説"
}`;

export async function generateQuestion(mode: QuizMode): Promise<Question> {
  const modeLabel =
    mode === "vocabulary"
      ? "vocabulary (Part 5 fill-in-the-blank using business/TOEIC vocabulary)"
      : "grammar (testing tense, voice, parts of speech, or prepositions)";

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 512,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Generate a new TOEIC ${modeLabel} question. Respond with JSON only.`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from API");
  }

  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Invalid response format from API");
  }

  return JSON.parse(jsonMatch[0]) as Question;
}
