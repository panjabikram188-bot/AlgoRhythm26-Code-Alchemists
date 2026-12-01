import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";
import { sanitizeQuestions } from "@/lib/server/validation";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id, questionId } = await params;

  try {
    const body = (await req.json()) as {
      prompt?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    };

    const outcome = await mutateDb((db) => {
      const quiz = db.quizzes.find((q) => q.id === id);
      if (!quiz) return { status: 404 as const, error: "Quiz not found." };
      if (quiz.creator.id !== current.id) {
        return {
          status: 403 as const,
          error: "Forbidden: only the quiz creator can edit questions.",
        };
      }

      const qIdx = quiz.questions.findIndex((q) => q.id === questionId);
      if (qIdx === -1) {
        return { status: 404 as const, error: "Question not found." };
      }

      const merged = {
        ...quiz.questions[qIdx],
        ...body,
        id: questionId,
      };
      const validated = sanitizeQuestions([merged], quiz.status === "published");
      if (!validated.ok) {
        return { status: 400 as const, error: validated.error };
      }

      quiz.questions[qIdx] = validated.questions[0];
      return { status: 200 as const, question: quiz.questions[qIdx], quiz };
    });

    if (outcome.status !== 200) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json({
      question: outcome.question,
      quiz: outcome.quiz,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid question payload." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; questionId: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id, questionId } = await params;

  const outcome = await mutateDb((db) => {
    const quiz = db.quizzes.find((q) => q.id === id);
    if (!quiz) return { status: 404 as const, error: "Quiz not found." };
    if (quiz.creator.id !== current.id) {
      return {
        status: 403 as const,
        error: "Forbidden: only the quiz creator can delete questions.",
      };
    }

    if (quiz.status === "published" && quiz.questions.length <= 1) {
      return {
        status: 400 as const,
        error: "A published quiz must have at least 1 question.",
      };
    }

    const nextQuestions = quiz.questions.filter((q) => q.id !== questionId);
    if (nextQuestions.length === quiz.questions.length) {
      return { status: 404 as const, error: "Question not found." };
    }

    quiz.questions = nextQuestions;
    return { status: 200 as const, quiz };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json({ quiz: outcome.quiz });
}
