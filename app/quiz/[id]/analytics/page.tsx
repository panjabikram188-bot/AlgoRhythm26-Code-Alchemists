"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Clock,
  Eye,
  LogIn,
  PenLine,
  Trophy,
  Users,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { QuizAnalyticsData } from "@/lib/types";
import { SUBJECT_STYLES } from "@/lib/subjects";
import { getInitials } from "@/components/Navbar";
import { formatDuration, LeaderboardTable } from "@/components/LeaderboardTable";

export default function QuizAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const { currentUser, isReady, fetchQuizAnalytics, openAuthModal } =
    useQuizCraft();

  const [data, setData] = useState<QuizAnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "participants" | "leaderboard" | "questions"
  >("participants");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      const res = await fetchQuizAnalytics(params.id);
      if (!active) return;

      if (!res.ok) {
        setError(res.error);
        setData(null);
      } else {
        setData(res.data);
      }
      setLoading(false);
    }

    if (isReady) {
      void load();
    }
    return () => {
      active = false;
    };
  }, [params.id, isReady, currentUser?.id, fetchQuizAnalytics]);

  if (loading || !isReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="rounded-3xl p-8 text-center qc-card">
          <p className="text-sm font-medium text-slate-500">
            Loading quiz analytics...
          </p>
        </div>
      </div>
    );
  }

  if (!data || error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            Analytics Restricted
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {error ?? "Only the quiz creator can view participant analytics."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!currentUser && (
              <button
                type="button"
                onClick={() =>
                  openAuthModal("Sign in as the quiz creator to view analytics.")
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6] cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            )}
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { quiz, summary, participants, leaderboard, questionStats } = data;
  const subStyle = SUBJECT_STYLES[quiz.subject];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 qc-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#2B59FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/create?edit=${quiz.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Edit Quiz &amp; Questions</span>
          </Link>
          {quiz.status === "published" && (
            <Link
              href={`/quiz/${quiz.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2B59FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2147D6]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Open Quiz</span>
            </Link>
          )}
        </div>
      </div>

      {/* Header & KPI Tiles */}
      <section className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Quiz Analytics</span>
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subStyle.badgeBg} ${subStyle.badgeText} ${subStyle.badgeBorder}`}
          >
            {quiz.subject}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              quiz.status === "published"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            {quiz.status === "published" ? "Published" : "Draft"}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {quiz.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{quiz.description}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-2xl bg-slate-50/85 p-4">
            <p className="text-xs font-semibold text-slate-500">
              Total Attempts
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {summary.totalAttempts}
            </p>
          </div>
          <div className="rounded-2xl bg-blue-50/75 p-4">
            <p className="text-xs font-semibold text-[#2B59FF]">Participants</p>
            <p className="mt-1 text-2xl font-extrabold text-[#2B59FF]">
              {summary.uniqueParticipants}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/75 p-4">
            <p className="text-xs font-semibold text-emerald-700">
              Average Score
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {summary.totalAttempts > 0 ? `${summary.averageScore}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-4">
            <p className="text-xs font-semibold text-amber-800">
              Highest Score
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">
              {summary.totalAttempts > 0 ? `${summary.highestScore}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-indigo-50/75 p-4 col-span-2 sm:col-span-1">
            <p className="text-xs font-semibold text-indigo-700">Avg Time</p>
            <p className="mt-1 text-2xl font-extrabold text-indigo-700">
              {summary.totalAttempts > 0
                ? formatDuration(summary.averageTimeSeconds)
                : "—"}
            </p>
          </div>
        </div>
      </section>

      {/* Analytics Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-full border border-slate-200/85 bg-white/85 p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("participants")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
            activeTab === "participants"
              ? "bg-[#2B59FF] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Participant Results ({participants.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("leaderboard")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
            activeTab === "leaderboard"
              ? "bg-[#2B59FF] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span>Leaderboard</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("questions")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
            activeTab === "questions"
              ? "bg-[#2B59FF] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Question Accuracy ({questionStats.length})</span>
        </button>
      </div>

      {/* TAB 1: PARTICIPANT-RESULTS TABLE */}
      {activeTab === "participants" && (
        <section className="rounded-[26px] p-5 sm:p-6 qc-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Participant Results Table
              </h2>
              <p className="text-xs text-slate-500">
                Most recent submitted attempts first. Inspect any participant&apos;s
                evaluated answers.
              </p>
            </div>
          </div>

          {participants.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-sm text-slate-500">
              No participants have submitted an attempt on this quiz yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Participant</th>
                    <th className="py-3 px-3">Leaderboard Rank</th>
                    <th className="py-3 px-3">Score</th>
                    <th className="py-3 px-3">Correct / Total</th>
                    <th className="py-3 px-3">Time Taken</th>
                    <th className="py-3 px-3">Submitted At</th>
                    <th className="py-3 pl-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((row) => (
                    <tr key={row.attemptId} className="hover:bg-slate-50/75">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${row.avatarColor}`}
                          >
                            {getInitials(row.participantName)}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {row.participantName}
                            </p>
                            {row.participantEmail && (
                              <p className="text-[11px] text-slate-500">
                                {row.participantEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-xs font-bold text-slate-700">
                        #{row.rank}
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            row.scorePercent >= 80
                              ? "bg-emerald-50 text-emerald-700"
                              : row.scorePercent >= 50
                                ? "bg-blue-50 text-[#2B59FF]"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {row.scorePercent}%
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-xs font-semibold text-slate-700">
                        {row.correctCount} / {row.totalQuestions}
                      </td>

                      <td className="py-3.5 px-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {formatDuration(row.timeSpentSeconds)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-xs text-slate-500">
                        {new Date(row.submittedAt).toLocaleString()}
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        <Link
                          href={`/results/${row.attemptId}`}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: LEADERBOARD */}
      {activeTab === "leaderboard" && (
        <LeaderboardTable
          entries={leaderboard}
          currentUserId={currentUser?.id}
          title="Quiz Leaderboard"
          subtitle="Ranked by highest score, using fastest submission/completion time as tie-breaker."
        />
      )}

      {/* TAB 3: QUESTION ACCURACY */}
      {activeTab === "questions" && (
        <section className="space-y-3">
          {questionStats.map((qs, idx) => (
            <div key={qs.questionId} className="rounded-3xl p-5 qc-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Question {idx + 1}
                </span>
                <span className="text-xs font-bold text-slate-700">
                  {qs.correctRate}% correct ({qs.correctCount}/{qs.totalResponses}
                  )
                </span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {qs.prompt}
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#2B59FF] transition-all"
                  style={{ width: `${qs.correctRate}%` }}
                />
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
