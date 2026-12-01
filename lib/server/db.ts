import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  AttemptAnswer,
  LeaderboardEntry,
  PublicQuiz,
  QuestionReview,
  Quiz,
  QuizAttempt,
  UserProfile,
} from "@/lib/types";
import {
  DEMO_USERS,
  INITIAL_ATTEMPTS,
  INITIAL_QUIZZES,
} from "@/lib/seed-data";

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface DatabaseSchema {
  sessionSecret: string;
  users: StoredUser[];
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  savedByUser: Record<string, string[]>;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "quizcraft-db.json");

let writeQueue: Promise<unknown> = Promise.resolve();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function stripPassword(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...profile } = user;
  void _ignored;
  return profile;
}

/**
 * Strips correct answers and post-submission explanations before a quiz is submitted.
 */
export function toPublicQuiz(quiz: Quiz): PublicQuiz {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    subject: quiz.subject,
    difficulty: quiz.difficulty,
    estimatedMinutes: quiz.estimatedMinutes,
    creator: quiz.creator,
    questionCount: quiz.questions.length,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: [...q.options],
    })),
    createdAt: quiz.createdAt,
    attemptsCount: quiz.attemptsCount,
    averageScore: quiz.averageScore,
    status: quiz.status,
    featured: quiz.featured,
  };
}

export function buildQuestionReviews(
  quiz: Quiz,
  answers: AttemptAnswer[]
): QuestionReview[] {
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  return quiz.questions.map((q) => {
    const rec = answerMap.get(q.id);
    const selectedIndex = rec?.selectedIndex ?? null;
    const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;
    return {
      questionId: q.id,
      prompt: q.prompt,
      options: [...q.options],
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });
}

/**
 * Ranks submitted attempts by score descending, then fastest completion time,
 * then earliest submission timestamp as tie-breakers.
 */
export function buildLeaderboard(
  attempts: QuizAttempt[],
  users: StoredUser[],
  quizId: string
): LeaderboardEntry[] {
  const userMap = new Map(users.map((u) => [u.id, u]));
  const submitted = attempts.filter(
    (a) => a.quizId === quizId && (a.status ?? "submitted") === "submitted"
  );

  const sorted = [...submitted].sort((a, b) => {
    if (b.scorePercent !== a.scorePercent) {
      return b.scorePercent - a.scorePercent;
    }
    if (a.timeSpentSeconds !== b.timeSpentSeconds) {
      return a.timeSpentSeconds - b.timeSpentSeconds;
    }
    const aTime = a.submittedAt ?? a.completedAt;
    const bTime = b.submittedAt ?? b.completedAt;
    return aTime.localeCompare(bTime);
  });

  return sorted.map((att, index) => {
    const user = userMap.get(att.userId);
    return {
      rank: index + 1,
      attemptId: att.id,
      userId: att.userId,
      participantName: att.participantName ?? user?.name ?? "Participant",
      participantEmail: att.participantEmail ?? user?.email,
      avatarColor:
        att.participantAvatarColor ?? user?.avatarColor ?? "bg-blue-600",
      scorePercent: att.scorePercent,
      correctCount: att.correctCount,
      totalQuestions: att.totalQuestions,
      timeSpentSeconds: att.timeSpentSeconds,
      submittedAt: att.submittedAt ?? att.completedAt,
    };
  });
}

function createInitialDatabase(): DatabaseSchema {
  const defaultDemoHash = hashPassword("quizcraft123");
  const extraUsers: StoredUser[] = [
    ...DEMO_USERS.map((u) => ({
      ...u,
      passwordHash: defaultDemoHash,
    })),
    {
      id: "user-riya",
      name: "Riya Sharma",
      email: "riya.sharma@studyhall.edu",
      role: "College Student",
      bio: "Testing science and computing quizzes with friends.",
      avatarColor: "bg-indigo-600",
      joinedAt: "2026-10-05",
      passwordHash: defaultDemoHash,
    },
  ];

  const userLookup = new Map(extraUsers.map((u) => [u.id, u]));

  const normalizedAttempts: QuizAttempt[] = INITIAL_ATTEMPTS.map((att) => {
    const user = userLookup.get(att.userId);
    const incorrectCount = att.answers.filter(
      (a) => a.selectedIndex !== null && !a.isCorrect
    ).length;
    const unansweredCount = att.answers.filter(
      (a) => a.selectedIndex === null
    ).length;
    return {
      ...att,
      participantName: user?.name ?? "Participant",
      participantEmail: user?.email,
      participantAvatarColor: user?.avatarColor ?? "bg-blue-600",
      status: "submitted",
      incorrectCount,
      unansweredCount,
      startedAt: att.completedAt,
      submittedAt: att.completedAt,
    };
  });

  normalizedAttempts.push({
    id: "att-seed-3",
    quizId: "quiz-cells-life",
    quizTitle: "Inside the Living Cell",
    subject: "Science",
    userId: "user-riya",
    participantName: "Riya Sharma",
    participantEmail: "riya.sharma@studyhall.edu",
    participantAvatarColor: "bg-indigo-600",
    status: "submitted",
    scorePercent: 80,
    correctCount: 4,
    incorrectCount: 1,
    unansweredCount: 0,
    totalQuestions: 5,
    timeSpentSeconds: 78,
    startedAt: "2026-11-28T09:00:00Z",
    submittedAt: "2026-11-28T09:01:18Z",
    completedAt: "2026-11-28T09:01:18Z",
    answers: [
      { questionId: "q-cell-1", selectedIndex: 1, isCorrect: true },
      { questionId: "q-cell-2", selectedIndex: 0, isCorrect: true },
      { questionId: "q-cell-3", selectedIndex: 1, isCorrect: true },
      { questionId: "q-cell-4", selectedIndex: 2, isCorrect: false },
      { questionId: "q-cell-5", selectedIndex: 1, isCorrect: true },
    ],
  });

  return {
    sessionSecret: crypto.randomBytes(32).toString("hex"),
    users: extraUsers,
    quizzes: INITIAL_QUIZZES.map((q) => ({
      ...q,
      questions: q.questions.map((ques) => ({
        ...ques,
        options: [...ques.options],
      })),
    })),
    attempts: normalizedAttempts,
    savedByUser: {
      "user-aarav": ["quiz-everyday-logic"],
    },
  };
}

async function readOrInitDb(): Promise<DatabaseSchema> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.quizzes)) {
      return parsed;
    }
  } catch {
    // Database does not exist yet or is empty; initialize below
  }

  const initial = createInitialDatabase();
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
  return initial;
}

export async function readDb(): Promise<DatabaseSchema> {
  return readOrInitDb();
}

export async function mutateDb<T>(
  fn: (db: DatabaseSchema) => Promise<T> | T
): Promise<T> {
  const operation = writeQueue.then(async () => {
    const db = await readOrInitDb();
    const result = await fn(db);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmpPath, DB_PATH);
    return result;
  });

  writeQueue = operation.then(
    () => undefined,
    () => undefined
  );
  return operation;
}
