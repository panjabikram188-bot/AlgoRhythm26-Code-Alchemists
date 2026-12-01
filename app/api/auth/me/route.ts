import { NextRequest, NextResponse } from "next/server";
import { AVATAR_COLORS } from "@/lib/subjects";
import { mutateDb, readDb, stripPassword } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

const DEMO_IDS = new Set(["user-aarav", "user-maya", "user-riya"]);

export async function GET() {
  const db = await readDb();
  const current = await getSessionUser();
  const demoAccounts = db.users
    .filter((u) => DEMO_IDS.has(u.id))
    .map(stripPassword);

  return NextResponse.json({
    user: current ? stripPassword(current) : null,
    savedQuizIds: current ? (db.savedByUser[current.id] ?? []) : [],
    demoAccounts,
  });
}

export async function PATCH(req: NextRequest) {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      role?: string;
      bio?: string;
      avatarColor?: string;
    };

    const updatedUser = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === current.id);
      if (!target) return null;

      if (body.name?.trim()) target.name = body.name.trim();
      if (body.role?.trim()) target.role = body.role.trim();
      if (typeof body.bio === "string") target.bio = body.bio.trim();
      if (body.avatarColor && AVATAR_COLORS.includes(body.avatarColor)) {
        target.avatarColor = body.avatarColor;
      }

      for (const quiz of db.quizzes) {
        if (quiz.creator.id === target.id) {
          quiz.creator = {
            id: target.id,
            name: target.name,
            role: target.role,
            avatarColor: target.avatarColor,
          };
        }
      }

      return stripPassword(target);
    });

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: updatedUser });
  } catch {
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 400 }
    );
  }
}
