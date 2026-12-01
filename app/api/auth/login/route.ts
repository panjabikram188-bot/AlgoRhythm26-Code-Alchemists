import { NextRequest, NextResponse } from "next/server";
import { readDb, stripPassword, verifyPassword } from "@/lib/server/db";
import { attachSessionCookie } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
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
      { error: "Unable to sign in right now." },
      { status: 400 }
    );
  }
}
