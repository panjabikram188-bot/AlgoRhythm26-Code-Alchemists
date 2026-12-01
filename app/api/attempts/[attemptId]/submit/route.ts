import { NextRequest, NextResponse } from "next/server";
import { AttemptAnswer } from "@/lib/types";
import {
  buildQuestionReviews,
  mutateDb,
  toPublicQuiz,
} from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

interface SubmitPayload {
  answers?: Array<{ questionId: string; selectedIndex: number | null }>;
  selectedIndices?: Array<number | null>;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Authentication required to submit quiz answers." },
      { status: 401 }
    );
  }

  const { attemptId } = await params;

  try {
    const body = (await req.json()) as SubmitPayload;

    const outcome = await mutateDb((db) => {
      const attempt = db.attempts.find((a) => a.id === attemptId);
      if (!attempt) {
        return { status: 404 as const, error: "Quiz attempt not found." };
      }

      if (attempt.userId !== current.id) {
        return {
          status: 403 as const,
          error: "Forbidden: you can only submit your own quiz attempt.",
        };
      }

      // Prevent duplicate submissions for the same attempt
      if (attempt.status === "submitted") {
        return {
          status: 409 as const,
          error: "This attempt has already been submitted and cannot be resubmitted.",
        };
      }

      const quiz = db.quizzes.find((q) => q.id === attempt.quizId);
      if (!quiz) {
        return { status: 404 as const, error: "Quiz not found." };
      }

      if (quiz.status !== "published") {
        return {
          status: 403 as const,
          error: "Only published quizzes can be submitted.",
        };
      }

      // Map submitted answers against the quiz's questions and evaluate strictly on backend
      const answerByQuestionId = new Map<string, number | null>();
      if (Array.isArray(body.answers)) {
        for (const item of body.answers) {
          if (item && typeof item.questionId === "string") {
            const val =
              typeof item.selectedIndex === "number" &&
              Number.isInteger(item.selectedIndex)
                ? item.selectedIndex
                : null;
            answerByQuestionId.set(item.questionId, val);
          }
        }
      }

      const evaluatedAnswers: AttemptAnswer[] = quiz.questions.map(
        (question, index) => {
          let picked: number | null = null;
          if (answerByQuestionId.has(question.id)) {
            picked = answerByQuestionId.get(question.id) ?? null;
          } else if (Array.isArray(body.selectedIndices)) {
            const raw = body.selectedIndices[index];
            picked =
              typeof raw === "number" && Number.isInteger(raw) ? raw : null;
          }

          if (
            picked !== null &&
            (picked < 0 || picked >= question.options.length)
          ) {
            picked = null;
          }

          return {
            questionId: question.id,
            selectedIndex: picked,
            isCorrect: picked !== null && picked === question.correctIndex,
          };
        }
      );

      const correctCount = evaluatedAnswers.filter((a) => a.isCorrect).length;
      const unansweredCount = evaluatedAnswers.filter(
        (a) => a.selectedIndex === null
      ).length;
      const incorrectCount =
        evaluatedAnswers.length - correctCount - unansweredCount;
      const totalQuestions = quiz.questions.length;
      const scorePercent =
        totalQuestions > 0
          ? Math.round((correctCount / totalQuestions) * 100)
          : 0;

      const submittedAt = new Date().toISOString();
      const startedMs = attempt.startedAt
        ? Date.parse(attempt.startedAt)
        : Date.now() - 1000;
      const submittedMs = Date.parse(submittedAt);
      const timeSpentSeconds = Math.max(
        1,
        Math.round((submittedMs - startedMs) / 1000)
      );

      attempt.status = "submitted";
      attempt.answers = evaluatedAnswers;
      attempt.correctCount = correctCount;
      attempt.incorrectCount = incorrectCount;
      attempt.unansweredCount = unansweredCount;
      attempt.totalQuestions = totalQuestions;
      attempt.scorePercent = scorePercent;
      attempt.submittedAt = submittedAt;
      attempt.completedAt = submittedAt;
      attempt.timeSpentSeconds = timeSpentSeconds;

      // Update aggregate stats on the quiz
      const nextAttemptsCount = quiz.attemptsCount + 1;
      const nextAverage = Math.round(
        (quiz.averageScore * quiz.attemptsCount + scorePercent) /
          nextAttemptsCount
      );
      quiz.attemptsCount = nextAttemptsCount;
      quiz.averageScore = nextAverage;

      return {
        status: 200 as const,
        attempt,
        quiz: toPublicQuiz(quiz),
        reviews: buildQuestionReviews(quiz, evaluatedAnswers),
      };
    });

    if (outcome.status !== 200) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json({
      attempt: outcome.attempt,
      quiz: outcome.quiz,
      reviews: outcome.reviews,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to evaluate quiz submission." },
      { status: 400 }
    );
  }
}
