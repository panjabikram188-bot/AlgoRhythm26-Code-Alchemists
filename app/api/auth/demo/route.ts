import { NextRequest, NextResponse } from "next/server";
import { readDb, stripPassword } from "@/lib/server/db";
import { attachSessionCookie } from "@/lib/server/auth";

const DEMO_ACCOUNT_IDS = new Set(["user-aarav", "user-maya", "user-riya"]);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { userId?: string };
    const userId = body.userId?.trim() ?? "";

    if (!DEMO_ACCOUNT_IDS.has(userId)) {
      return NextResponse.json(
        { error: "Quick switch is only enabled for built-in demo accounts." },
        { status: 403 }
      );
    }

    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      return NextResponse.json(
        { error: "Demo account not found." },
        { status: 404 }
      );
    }

    const response = NextResponse.json({
      user: stripPassword(user),
      savedQuizIds: db.savedByUser[user.id] ?? [],
    });
    attachSessionCookie(response, user.id, db.sessionSecret);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to switch demo account." },
      { status: 400 }
    );
  }
}
