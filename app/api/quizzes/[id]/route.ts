import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb, toPublicQuiz } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";
import {
  RawQuizPayload,
  sanitizeQuestions,
  validateQuizMetadata,
} from "@/lib/server/validation";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const mode = req.nextUrl.searchParams.get("mode");
  const db = await readDb();
  const quiz = db.quizzes.find((q) => q.id === id);

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  if (mode === "edit") {
    const current = await getSessionUser();
    if (!current) {
      return NextResponse.json(
        { error: "Sign in to edit quizzes." },
        { status: 401 }
      );
    }
    if (quiz.creator.id !== current.id) {
      return NextResponse.json(
        { error: "Forbidden: only the quiz creator can edit this quiz." },
        { status: 403 }
      );
    }
    return NextResponse.json({ quiz });
  }

  // Participants can ONLY view/attempt published quizzes; never expose correct answers
  if (quiz.status !== "published") {
    return NextResponse.json(
      { error: "This quiz is currently a draft and not open to participants." },
      { status: 403 }
    );
  }

  return NextResponse.json({ quiz: toPublicQuiz(quiz) });
}

export async function PATCH(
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
    const body = (await req.json()) as RawQuizPayload;

    const outcome = await mutateDb((db) => {
      const quiz = db.quizzes.find((q) => q.id === id);
      if (!quiz) return { status: 404 as const, error: "Quiz not found." };

      if (quiz.creator.id !== current.id) {
        return {
          status: 403 as const,
          error: "Forbidden: only the quiz creator can edit their own quiz.",
        };
      }

      // Allow status-only toggle when only status is provided
      const keys = Object.keys(body);
      if (keys.length === 1 && (body.status === "published" || body.status === "draft")) {
        if (body.status === "published") {
          const check = sanitizeQuestions(quiz.questions, true);
          if (!check.ok) {
            return { status: 400 as const, error: check.error };
          }
        }
        quiz.status = body.status;
        return { status: 200 as const, quiz };
      }

      const meta = validateQuizMetadata({
        title: body.title ?? quiz.title,
        description: body.description ?? quiz.description,
        subject: body.subject ?? quiz.subject,
        difficulty: body.difficulty ?? quiz.difficulty,
        estimatedMinutes: body.estimatedMinutes ?? quiz.estimatedMinutes,
        status: body.status ?? quiz.status,
      });

      if (!meta.ok) {
        return { status: 400 as const, error: meta.error };
      }

      const qRes = sanitizeQuestions(
        body.questions ?? quiz.questions,
        meta.status === "published"
      );
      if (!qRes.ok) {
        return { status: 400 as const, error: qRes.error };
      }

      quiz.title = meta.title;
      quiz.description = meta.description;
      quiz.subject = meta.subject;
      quiz.difficulty = meta.difficulty;
      quiz.estimatedMinutes = meta.estimatedMinutes;
      quiz.status = meta.status;
      quiz.questions = qRes.questions;

      return { status: 200 as const, quiz };
    });

    if (outcome.status !== 200) {
      return NextResponse.json(
        { error: outcome.error },
        { status: outcome.status }
      );
    }

    return NextResponse.json({ quiz: outcome.quiz });
  } catch {
    return NextResponse.json(
      { error: "Unable to update quiz." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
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

  const outcome = await mutateDb((db) => {
    const idx = db.quizzes.findIndex((q) => q.id === id);
    if (idx === -1) return { status: 404 as const, error: "Quiz not found." };

    if (db.quizzes[idx].creator.id !== current.id) {
      return {
        status: 403 as const,
        error: "Forbidden: only the quiz creator can delete their own quiz.",
      };
    }

    db.quizzes.splice(idx, 1);
    for (const uid of Object.keys(db.savedByUser)) {
      db.savedByUser[uid] = db.savedByUser[uid].filter((qid) => qid !== id);
    }
    return { status: 200 as const };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json({ ok: true });
}
