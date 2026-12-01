import { NextRequest, NextResponse } from "next/server";
import { Quiz } from "@/lib/types";
import { mutateDb, readDb, toPublicQuiz } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";
import {
  RawQuizPayload,
  sanitizeQuestions,
  validateQuizMetadata,
} from "@/lib/server/validation";

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get("scope");
  const db = await readDb();

  if (scope === "mine") {
    const current = await getSessionUser();
    if (!current) {
      return NextResponse.json(
        { error: "Authentication required to view your created quizzes." },
        { status: 401 }
      );
    }
    const mine = db.quizzes.filter((q) => q.creator.id === current.id);
    return NextResponse.json({ quizzes: mine });
  }

  // Public Available Quizzes endpoint: ONLY published quizzes, and NEVER expose correct answers
  const published = db.quizzes
    .filter((q) => q.status === "published")
    .map(toPublicQuiz);

  return NextResponse.json({ quizzes: published });
}

export async function POST(req: NextRequest) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Please sign in or register to create a quiz." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as RawQuizPayload;
    const meta = validateQuizMetadata(body);
    if (!meta.ok) {
      return NextResponse.json({ error: meta.error }, { status: 400 });
    }

    const qRes = sanitizeQuestions(
      body.questions ?? [],
      meta.status === "published"
    );
    if (!qRes.ok) {
      return NextResponse.json({ error: qRes.error }, { status: 400 });
    }

    const created = await mutateDb((db) => {
      const newQuiz: Quiz = {
        id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: meta.title,
        description: meta.description,
        subject: meta.subject,
        difficulty: meta.difficulty,
        estimatedMinutes: meta.estimatedMinutes,
        status: meta.status,
        questions: qRes.questions,
        creator: {
          id: current.id,
          name: current.name,
          role: current.role,
          avatarColor: current.avatarColor,
        },
        createdAt: new Date().toISOString().slice(0, 10),
        attemptsCount: 0,
        averageScore: 0,
      };
      db.quizzes.unshift(newQuiz);
      return newQuiz;
    });

    return NextResponse.json({ quiz: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid quiz payload." },
      { status: 400 }
    );
  }
}
