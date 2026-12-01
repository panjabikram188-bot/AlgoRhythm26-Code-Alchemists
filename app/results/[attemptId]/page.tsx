"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { EvaluatedAttemptResult, LeaderboardEntry } from "@/lib/types";
import { AttemptResultsView } from "@/components/AttemptResultsView";

export default function ResultsPage() {
  const params = useParams<{ attemptId: string }>();
  const { isReady, currentUser, fetchAttemptResult, fetchQuizLeaderboard } =
    useQuizCraft();

  const [result, setResult] = useState<EvaluatedAttemptResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const res = await fetchAttemptResult(params.attemptId);
      if (!active) return;

      if (!res.ok) {
        setError(res.error);
        setLoading(false);
        return;
      }

      setResult(res.data);
      const lb = await fetchQuizLeaderboard(res.data.quiz.id);
      if (active && lb.ok) {
        setLeaderboard(lb.data);
      }
      setLoading(false);
    }

    if (isReady) {
      void load();
    }
    return () => {
      active = false;
    };
  }, [
    params.attemptId,
    isReady,
    currentUser?.id,
    fetchAttemptResult,
    fetchQuizLeaderboard,
  ]);

  if (loading || !isReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-3xl p-8 text-center qc-card">
          <p className="text-sm font-medium text-slate-500">
            Loading attempt results...
          </p>
        </div>
      </div>
    );
  }

  if (!result || error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            Results Unavailable
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {error ?? "We could not load this quiz attempt."}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return <AttemptResultsView result={result} leaderboard={leaderboard} />;
}
