import { NextResponse } from "next/server";
import { readDb } from "@/lib/server/db";
import { getSessionUser } from "@/lib/server/auth";

export async function GET() {
  const current = await getSessionUser();
  if (!current) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const db = await readDb();
  const attempts = db.attempts.filter(
    (a) => a.userId === current.id && (a.status ?? "submitted") === "submitted"
  );

  return NextResponse.json({ attempts });
}
