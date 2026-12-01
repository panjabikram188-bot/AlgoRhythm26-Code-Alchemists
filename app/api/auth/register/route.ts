import { NextRequest, NextResponse } from "next/server";
import { AVATAR_COLORS } from "@/lib/subjects";
import {
  hashPassword,
  mutateDb,
  StoredUser,
  stripPassword,
} from "@/lib/server/db";
import { attachSessionCookie } from "@/lib/server/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
      bio?: string;
      avatarColor?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const role = body.role?.trim() || "Curious Learner";
    const bio =
      body.bio?.trim() || "Enjoying community quizzes and sharing study sets.";
    const avatarColor =
      body.avatarColor && AVATAR_COLORS.includes(body.avatarColor)
        ? body.avatarColor
        : AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email address are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const result = await mutateDb((db) => {
      const exists = db.users.some((u) => u.email.toLowerCase() === email);
      if (exists) {
        return { conflict: true as const };
      }

      const newUser: StoredUser = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        email,
        role,
        bio,
        avatarColor,
        joinedAt: new Date().toISOString().slice(0, 10),
        passwordHash: hashPassword(password),
      };

      db.users.unshift(newUser);
      return {
        conflict: false as const,
        user: stripPassword(newUser),
        secret: db.sessionSecret,
      };
    });

    if (result.conflict) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const response = NextResponse.json({ user: result.user }, { status: 201 });
    attachSessionCookie(response, result.user.id, result.secret);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to register account right now." },
      { status: 400 }
    );
  }
}
