"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { AuthPanel } from "@/components/AuthPanel";

export default function LoginPage() {
  const router = useRouter();
  const { currentUser } = useQuizCraft();

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 qc-enter">
      <div className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        {currentUser ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Signed in as {currentUser.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{currentUser.email}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/"
                className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Available Quizzes
              </Link>
            </div>
          </div>
        ) : (
          <AuthPanel onAuthenticated={() => router.push("/dashboard")} />
        )}
      </div>
    </div>
  );
}
