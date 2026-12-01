import { NextRequest, NextResponse } from "next/server";
import { QuizAttempt } from "@/lib/types";
import { mutateDb, toPublicQuiz } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Please sign in or register to attempt this quiz." },
      { status: 401 }
    );
  }

  const { id } = await params;

  const outcome = await mutateDb((db) => {
    const quiz = db.quizzes.find((q) => q.id === id);
    if (!quiz) {
      return { status: 404 as const, error: "Quiz not found." };
    }

    if (quiz.status !== "published") {
      return {
        status: 403 as const,
        error: "Only published quizzes can be attempted by participants.",
      };
    }

    if (quiz.questions.length === 0) {
      return {
        status: 400 as const,
        error: "This quiz has no questions available yet.",
      };
    }

    const nowIso = new Date().toISOString();
    const attempt: QuizAttempt = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      quizId: quiz.id,
      quizTitle: quiz.title,
      subject: quiz.subject,
      userId: current.id,
      participantName: current.name,
      participantEmail: current.email,
      participantAvatarColor: current.avatarColor,
      status: "in_progress",
      scorePercent: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: quiz.questions.length,
      totalQuestions: quiz.questions.length,
      timeSpentSeconds: 0,
      startedAt: nowIso,
      submittedAt: null,
      completedAt: nowIso,
      answers: [],
    };

    db.attempts.unshift(attempt);
    return {
      status: 201 as const,
      attempt,
      quiz: toPublicQuiz(quiz),
    };
  });

  if (outcome.status !== 201) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json(
    { attempt: outcome.attempt, quiz: outcome.quiz },
    { status: 201 }
  );
}
