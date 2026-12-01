import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";
import { sanitizeQuestions } from "@/lib/server/validation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { id } = await params;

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
          error: "Forbidden: only the quiz creator can add questions.",
        };
      }

      const validated = sanitizeQuestions([body], quiz.status === "published");
      if (!validated.ok) {
        return { status: 400 as const, error: validated.error };
      }

      const added = validated.questions[0];
      quiz.questions.push(added);
      return { status: 201 as const, question: added, quiz };
    });

    if (outcome.status !== 201) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json(
      { question: outcome.question, quiz: outcome.quiz },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid question payload." },
      { status: 400 }
    );
  }
}
