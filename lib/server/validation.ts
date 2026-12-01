import {
  DifficultyLevel,
  QuizQuestion,
  SubjectCategory,
} from "@/lib/types";
import { SUBJECT_LIST } from "@/lib/subjects";

const VALID_DIFFICULTIES: DifficultyLevel[] = [
  "Starter",
  "Intermediate",
  "Challenge",
];

export interface RawQuizPayload {
  title?: string;
  description?: string;
  subject?: SubjectCategory;
  difficulty?: DifficultyLevel;
  estimatedMinutes?: number;
  status?: "published" | "draft";
  questions?: Array<{
    id?: string;
    prompt?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string;
  }>;
}

export function sanitizeQuestions(
  rawQuestions: RawQuizPayload["questions"],
  strictForPublish: boolean
): { ok: true; questions: QuizQuestion[] } | { ok: false; error: string } {
  if (!Array.isArray(rawQuestions)) {
    return { ok: false, error: "Questions must be an array." };
  }

  if (strictForPublish && rawQuestions.length === 0) {
    return {
      ok: false,
      error: "Add at least one multiple-choice question before publishing.",
    };
  }

  const sanitized: QuizQuestion[] = [];
  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i];
    const prompt = q.prompt?.trim() ?? "";
    const options = Array.isArray(q.options)
      ? q.options.map((opt) => String(opt ?? "").trim())
      : [];

    if (strictForPublish && !prompt) {
      return {
        ok: false,
        error: `Question ${i + 1} needs a prompt before publishing.`,
      };
    }

    if (options.length < 2 || options.length > 4) {
      return {
        ok: false,
        error: `Question ${i + 1} must have between 2 and 4 answer choices.`,
      };
    }

    if (strictForPublish && options.some((opt) => !opt)) {
      return {
        ok: false,
        error: `Question ${i + 1} cannot have empty answer choices when publishing.`,
      };
    }

    const correctIndex =
      typeof q.correctIndex === "number" && Number.isInteger(q.correctIndex)
        ? q.correctIndex
        : 0;

    if (correctIndex < 0 || correctIndex >= options.length) {
      return {
        ok: false,
        error: `Question ${i + 1} has an invalid correct answer index.`,
      };
    }

    sanitized.push({
      id:
        q.id?.trim() ||
        `q-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      prompt: prompt || "Untitled question",
      options: options.map((o, idx) => o || `Choice ${idx + 1}`),
      correctIndex,
      explanation: q.explanation?.trim() || undefined,
    });
  }

  return { ok: true, questions: sanitized };
}

export function validateQuizMetadata(body: RawQuizPayload) {
  const status: "published" | "draft" =
    body.status === "published" ? "published" : "draft";
  const title = body.title?.trim() ?? "";
  const description = body.description?.trim() ?? "";

  if (!title) {
    return { ok: false as const, error: "Quiz title is required." };
  }
  if (status === "published" && !description) {
    return {
      ok: false as const,
      error: "Please add a short description before publishing.",
    };
  }

  const subject: SubjectCategory =
    body.subject && SUBJECT_LIST.includes(body.subject)
      ? body.subject
      : "Science";
  const difficulty: DifficultyLevel =
    body.difficulty && VALID_DIFFICULTIES.includes(body.difficulty)
      ? body.difficulty
      : "Starter";
  const estimatedMinutes = Math.max(
    1,
    Math.min(180, Math.round(Number(body.estimatedMinutes) || 4))
  );

  return {
    ok: true as const,
    status,
    title,
    description: description || "Community practice quiz.",
    subject,
    difficulty,
    estimatedMinutes,
  };
}
