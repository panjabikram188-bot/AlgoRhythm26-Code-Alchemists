import { NextRequest, NextResponse } from "next/server";
import { buildLeaderboard, readDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Please sign in to view quiz analytics." },
      { status: 401 }
    );
  }

  const { id } = await params;
  const db = await readDb();
  const quiz = db.quizzes.find((q) => q.id === id);

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  if (quiz.creator.id !== current.id) {
    return NextResponse.json(
      { error: "Forbidden: only the quiz creator can view quiz analytics." },
      { status: 403 }
    );
  }

  const submittedAttempts = db.attempts.filter(
    (a) => a.quizId === quiz.id && (a.status ?? "submitted") === "submitted"
  );

  const leaderboard = buildLeaderboard(db.attempts, db.users, quiz.id);
  const participants = [...submittedAttempts]
    .sort((a, b) =>
      (b.submittedAt ?? b.completedAt).localeCompare(
        a.submittedAt ?? a.completedAt
      )
    )
    .map((att, index) => {
      const user = db.users.find((u) => u.id === att.userId);
      const lbEntry = leaderboard.find((l) => l.attemptId === att.id);
      return {
        rank: lbEntry?.rank ?? index + 1,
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

  const totalAttempts = submittedAttempts.length;
  const uniqueParticipants = new Set(submittedAttempts.map((a) => a.userId)).size;
  const scores = submittedAttempts.map((a) => a.scorePercent);
  const averageScore =
    totalAttempts > 0
      ? Math.round(scores.reduce((s, v) => s + v, 0) / totalAttempts)
      : 0;
  const highestScore = totalAttempts > 0 ? Math.max(...scores) : 0;
  const lowestScore = totalAttempts > 0 ? Math.min(...scores) : 0;
  const averageTimeSeconds =
    totalAttempts > 0
      ? Math.round(
          submittedAttempts.reduce((s, a) => s + a.timeSpentSeconds, 0) /
            totalAttempts
        )
      : 0;

  const questionStats = quiz.questions.map((question) => {
    let correctCount = 0;
    let totalResponses = 0;
    for (const att of submittedAttempts) {
      const ans = att.answers.find((a) => a.questionId === question.id);
      if (ans) {
        totalResponses += 1;
        if (ans.isCorrect) correctCount += 1;
      }
    }
    return {
      questionId: question.id,
      prompt: question.prompt,
      correctCount,
      totalResponses,
      correctRate:
        totalResponses > 0
          ? Math.round((correctCount / totalResponses) * 100)
          : 0,
    };
  });

  return NextResponse.json({
    quiz,
    summary: {
      totalAttempts,
      uniqueParticipants,
      averageScore,
      highestScore,
      lowestScore,
      averageTimeSeconds,
    },
    participants,
    leaderboard,
    questionStats,
  });
}
