import { NextRequest, NextResponse } from "next/server";
import { buildQuestionReviews, readDb, toPublicQuiz } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Please sign in to view attempt results." },
      { status: 401 }
    );
  }

  const { attemptId } = await params;
  const db = await readDb();
  const attempt = db.attempts.find((a) => a.id === attemptId);

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }

  const quiz = db.quizzes.find((q) => q.id === attempt.quizId);
  if (!quiz) {
    return NextResponse.json(
      { error: "Associated quiz no longer exists." },
      { status: 404 }
    );
  }

  const isOwner = attempt.userId === current.id;
  const isQuizCreator = quiz.creator.id === current.id;
  if (!isOwner && !isQuizCreator) {
    return NextResponse.json(
      { error: "Forbidden: you do not have access to this attempt." },
      { status: 403 }
    );
  }

  if ((attempt.status ?? "submitted") !== "submitted") {
    return NextResponse.json(
      { error: "Attempt has not been submitted yet. Correct answers are hidden." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    attempt,
    quiz: toPublicQuiz(quiz),
    reviews: buildQuestionReviews(quiz, attempt.answers),
  });
}
