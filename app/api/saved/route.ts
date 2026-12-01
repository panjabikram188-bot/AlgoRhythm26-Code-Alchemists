import { NextRequest, NextResponse } from "next/server";
import { mutateDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Sign in to bookmark quizzes." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { quizId?: string };
    const quizId = body.quizId?.trim() ?? "";
    if (!quizId) {
      return NextResponse.json(
        { error: "quizId is required." },
        { status: 400 }
      );
    }

    const savedQuizIds = await mutateDb((db) => {
      const existing = db.savedByUser[current.id] ?? [];
      const next = existing.includes(quizId)
        ? existing.filter((id) => id !== quizId)
        : [...existing, quizId];
      db.savedByUser[current.id] = next;
      return next;
    });

    return NextResponse.json({ savedQuizIds });
  } catch {
    return NextResponse.json(
      { error: "Unable to update saved quizzes." },
      { status: 400 }
    );
  }
}
