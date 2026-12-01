"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { EvaluatedAttemptResult, LeaderboardEntry } from "@/lib/types";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { formatDuration, LeaderboardTable } from "./LeaderboardTable";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export function AttemptResultsView({
  result,
  leaderboard,
  onRetake,
}: {
  result: EvaluatedAttemptResult;
  leaderboard: LeaderboardEntry[];
  onRetake?: () => void;
}) {
  const { currentUser, savedQuizIds, toggleSaveQuiz } = useQuizCraft();
  const [reviewFilter, setReviewFilter] = useState<"all" | "missed">("all");

  const { attempt, quiz, reviews } = result;
  const isSaved = savedQuizIds.includes(quiz.id);

  const incorrectCount =
    attempt.incorrectCount ??
    reviews.filter((r) => r.selectedIndex !== null && !r.isCorrect).length;
  const unansweredCount =
    attempt.unansweredCount ??
    reviews.filter((r) => r.selectedIndex === null).length;

  const feedbackMessage =
    attempt.scorePercent >= 90
      ? "Outstanding mastery! You nailed almost every detail."
      : attempt.scorePercent >= 70
        ? "Great work! A very solid score—review any highlighted notes below."
        : attempt.scorePercent >= 50
          ? "Good effort! Checking the explanations below will help lock in the rest."
          : "Every practice run builds confidence—review the correct answers below!";

  const visibleReviews = reviews
    .map((review, index) => ({ review, index }))
    .filter(({ review }) =>
      reviewFilter === "missed" ? !review.isCorrect : true
    );

  const submittedTimestamp = new Date(
    attempt.submittedAt ?? attempt.completedAt
  ).toLocaleString();

  return (
    <div className="mx-auto max-w-3xl px-4 py-9 sm:px-6 qc-enter space-y-7">
      {/* Score & Summary Card */}
      <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-100/75 blur-2xl"
        />

        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Backend Evaluation Complete</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
              {feedbackMessage}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>Submitted {submittedTimestamp}</span>
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center justify-center rounded-3xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 to-white px-7 py-5 text-center shadow-xs">
            <span className="text-4xl font-extrabold tracking-tight text-[#2B59FF]">
              {attempt.scorePercent}%
            </span>
            <span className="mt-1 text-xs font-semibold text-slate-600">
              {attempt.correctCount} / {attempt.totalQuestions} Correct
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Time: {formatDuration(attempt.timeSpentSeconds)}
            </span>
          </div>
        </div>

        {/* Correct / Incorrect / Skipped Summary Tiles */}
        <div className="relative mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/75 p-3 text-center">
            <p className="text-xl font-extrabold text-emerald-700">
              {attempt.correctCount}
            </p>
            <p className="text-xs font-semibold text-emerald-800">Correct</p>
          </div>
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/75 p-3 text-center">
            <p className="text-xl font-extrabold text-rose-700">
              {incorrectCount}
            </p>
            <p className="text-xs font-semibold text-rose-800">Incorrect</p>
          </div>
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3 text-center">
            <p className="text-xl font-extrabold text-amber-700">
              {unansweredCount}
            </p>
            <p className="text-xs font-semibold text-amber-800">Unanswered</p>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          {onRetake ? (
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New Attempt</span>
            </button>
          ) : (
            <Link
              href={`/quiz/${quiz.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Try Again</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => toggleSaveQuiz(quiz.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              isSaved
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? "fill-amber-400 text-amber-500" : ""}`}
            />
            <span>{isSaved ? "Saved" : "Save Quiz"}</span>
          </button>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>Dashboard</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2B59FF] hover:underline sm:ml-auto"
          >
            <span>Available Quizzes</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Leaderboard */}
      <LeaderboardTable
        entries={leaderboard}
        currentUserId={currentUser?.id}
      />

      {/* Answer Breakdown */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Correct &amp; Incorrect Answer Summary
          </h2>

          <div className="inline-flex rounded-full border border-slate-200 bg-white/85 p-1">
            <button
              type="button"
              onClick={() => setReviewFilter("all")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                reviewFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter("missed")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                reviewFilter === "missed"
                  ? "bg-rose-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Incorrect / Skipped ({reviews.length - attempt.correctCount})
            </button>
          </div>
        </div>

        {visibleReviews.length === 0 ? (
          <div className="rounded-3xl p-8 text-center qc-card">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
            <p className="mt-2 text-base font-bold text-slate-900">
              Perfect score—no missed questions!
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Switch back to &ldquo;All&rdquo; to review every question and
              explanation.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleReviews.map(({ review, index }) => {
              const pickedIdx = review.selectedIndex;
              const isCorrect = review.isCorrect;

              return (
                <div
                  key={review.questionId}
                  className="rounded-3xl p-5 sm:p-6 qc-card"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Question {index + 1}
                    </span>

                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        {pickedIdx === null ? "Unanswered" : "Incorrect"}
                      </span>
                    )}
                  </div>

                  <p className="text-base font-bold text-slate-900">
                    {review.prompt}
                  </p>

                  <div className="mt-4 space-y-2">
                    {review.options.map((opt, optIdx) => {
                      const isRightOption = optIdx === review.correctIndex;
                      const isUserPick = optIdx === pickedIdx;

                      let rowStyle =
                        "border-slate-200/80 bg-white/70 text-slate-700";
                      if (isRightOption) {
                        rowStyle =
                          "border-emerald-300 bg-emerald-50/85 text-emerald-950 font-semibold";
                      } else if (isUserPick && !isRightOption) {
                        rowStyle =
                          "border-rose-300 bg-rose-50/85 text-rose-900";
                      }

                      return (
                        <div
                          key={`${review.questionId}-rev-${optIdx}`}
                          className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-sm ${rowStyle}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80 text-xs font-bold text-slate-700">
                              {OPTION_LETTERS[optIdx]}
                            </span>
                            <span>{opt}</span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
                            {isUserPick && !isRightOption && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">
                                Your pick
                              </span>
                            )}
                            {isRightOption && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                {isUserPick ? "Your pick ✓" : "Correct answer"}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {review.explanation && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs leading-relaxed text-slate-700">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div>
                        <span className="font-bold text-slate-900">
                          Study Note:{" "}
                        </span>
                        {review.explanation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
