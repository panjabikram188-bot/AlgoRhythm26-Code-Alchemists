import { NextRequest, NextResponse } from "next/server";
import { buildLeaderboard, readDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await readDb();
  const quiz = db.quizzes.find((q) => q.id === id);

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  if (quiz.status !== "published") {
    const current = await getSessionUser();
    if (!current || quiz.creator.id !== current.id) {
      return NextResponse.json(
        { error: "Leaderboard is only available for published quizzes." },
        { status: 403 }
      );
    }
  }

  const leaderboard = buildLeaderboard(db.attempts, db.users, quiz.id);
  return NextResponse.json({ leaderboard });
}
