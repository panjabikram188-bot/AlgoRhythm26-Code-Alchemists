"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  HelpCircle,
  LayoutList,
  LogIn,
  Square,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { DIFFICULTY_STYLES, SUBJECT_STYLES } from "@/lib/subjects";
import {
  EvaluatedAttemptResult,
  LeaderboardEntry,
  PublicQuiz,
  QuizAttempt,
} from "@/lib/types";
import { getInitials } from "./Navbar";
import { LeaderboardTable } from "./LeaderboardTable";
import { AttemptResultsView } from "./AttemptResultsView";

const OPTION_LETTERS = ["A", "B", "C", "D"];

function formatSeconds(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizAttemptView() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const attemptParamId = searchParams.get("attempt");

  const {
    currentUser,
    isReady,
    fetchPublicQuiz,
    fetchAttemptResult,
    fetchQuizLeaderboard,
  } = useQuizCraft();

  const [quiz, setQuiz] = useState<PublicQuiz | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [preloadedResult, setPreloadedResult] =
    useState<EvaluatedAttemptResult | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);

      if (attemptParamId) {
        const res = await fetchAttemptResult(attemptParamId);
        if (!active) return;
        if (res.ok && res.data.quiz.id === params.id) {
          setPreloadedResult(res.data);
          setQuiz(res.data.quiz);
          const lb = await fetchQuizLeaderboard(params.id);
          if (active && lb.ok) setLeaderboard(lb.data);
          setLoading(false);
          return;
        }
      }

      const [quizRes, lbRes] = await Promise.all([
        fetchPublicQuiz(params.id),
        fetchQuizLeaderboard(params.id),
      ]);
      if (!active) return;

      if (!quizRes.ok) {
        setLoadError(quizRes.error);
        setQuiz(null);
      } else {
        setQuiz(quizRes.data);
      }

      if (lbRes.ok) {
        setLeaderboard(lbRes.data);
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
    params.id,
    attemptParamId,
    isReady,
    currentUser?.id,
    fetchPublicQuiz,
    fetchAttemptResult,
    fetchQuizLeaderboard,
  ]);

  if (loading || !isReady) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-3xl p-8 text-center qc-card">
          <p className="text-sm font-medium text-slate-500">
            Loading quiz room...
          </p>
        </div>
      </div>
    );
  }

  if (!quiz || loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            {loadError?.includes("draft")
              ? "Quiz Not Published Yet"
              : "Quiz Unavailable"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {loadError ??
              "This quiz may have been removed or unpublished by its creator."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Available Quizzes</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <QuizAttemptSession
      key={`${quiz.id}-${preloadedResult?.attempt.id ?? "fresh"}`}
      initialQuiz={quiz}
      initialLeaderboard={leaderboard}
      preloadedResult={preloadedResult}
    />
  );
}

function QuizAttemptSession({
  initialQuiz,
  initialLeaderboard,
  preloadedResult,
}: {
  initialQuiz: PublicQuiz;
  initialLeaderboard: LeaderboardEntry[];
  preloadedResult: EvaluatedAttemptResult | null;
}) {
  const {
    attempts,
    currentUser,
    savedQuizIds,
    openAuthModal,
    toggleSaveQuiz,
    startQuizAttempt,
    submitQuizAttempt,
    fetchQuizLeaderboard,
  } = useQuizCraft();

  const [quiz, setQuiz] = useState<PublicQuiz>(initialQuiz);
  const [leaderboard, setLeaderboard] =
    useState<LeaderboardEntry[]>(initialLeaderboard);
  const [phase, setPhase] = useState<"intro" | "active" | "results">(
    preloadedResult ? "results" : "intro"
  );
  const [displayMode, setDisplayMode] = useState<"single" | "list">("single");
  const [activeAttempt, setActiveAttempt] = useState<QuizAttempt | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>(
    () => new Array(initialQuiz.questions.length).fill(null)
  );
  const [flaggedIndices, setFlaggedIndices] = useState<number[]>([]);
  const [calmHideTimer, setCalmHideTimer] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [evaluatedResult, setEvaluatedResult] =
    useState<EvaluatedAttemptResult | null>(preloadedResult);

  // Elapsed timer during active quiz
  useEffect(() => {
    if (phase !== "active") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Keyboard shortcuts in single-question mode
  useEffect(() => {
    if (phase !== "active" || displayMode !== "single" || confirmOpen) return;
    const activeQuestion = quiz.questions[currentIndex];
    if (!activeQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      const letterIdx = OPTION_LETTERS.indexOf(key);
      const numIdx = ["1", "2", "3", "4"].indexOf(e.key);
      const chosenIdx = letterIdx !== -1 ? letterIdx : numIdx;

      if (chosenIdx >= 0 && chosenIdx < activeQuestion.options.length) {
        setSelectedAnswers((prev) => {
          const next = [...prev];
          next[currentIndex] = chosenIdx;
          return next;
        });
      } else if (
        e.key === "ArrowRight" &&
        currentIndex < quiz.questions.length - 1
      ) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, displayMode, confirmOpen, quiz, currentIndex]);

  const subjectStyle = SUBJECT_STYLES[quiz.subject];
  const diffStyle = DIFFICULTY_STYLES[quiz.difficulty];
  const isSaved = savedQuizIds.includes(quiz.id);

  const previousBest = (() => {
    if (!currentUser) return null;
    const matching = attempts.filter(
      (a) => a.quizId === quiz.id && a.userId === currentUser.id
    );
    if (matching.length === 0) return null;
    return Math.max(...matching.map((m) => m.scorePercent));
  })();

  const handleStartQuiz = async () => {
    if (!currentUser) {
      openAuthModal(
        "Sign in or register first so your attempt, answers, and timestamp are saved securely."
      );
      return;
    }

    setStarting(true);
    setActionError(null);
    const res = await startQuizAttempt(quiz.id);
    setStarting(false);

    if (!res.ok) {
      setActionError(res.error);
      return;
    }

    setQuiz(res.data.quiz);
    setActiveAttempt(res.data.attempt);
    setSelectedAnswers(new Array(res.data.quiz.questions.length).fill(null));
    setFlaggedIndices([]);
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setEvaluatedResult(null);
    setConfirmOpen(false);
    setPhase("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
      return next;
    });
  };

  const toggleFlag = (idx: number) => {
    setFlaggedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const answeredCount = selectedAnswers.filter((v) => v !== null).length;
  const unansweredCount = quiz.questions.length - answeredCount;

  const handleConfirmSubmit = async () => {
    if (!activeAttempt || submitting) return;
    setSubmitting(true);
    setActionError(null);

    const payload = quiz.questions.map((q, idx) => ({
      questionId: q.id,
      selectedIndex: selectedAnswers[idx] ?? null,
    }));

    const res = await submitQuizAttempt(activeAttempt.id, payload);
    setSubmitting(false);

    if (!res.ok) {
      setActionError(res.error);
      setConfirmOpen(false);
      return;
    }

    setEvaluatedResult(res.data);
    setConfirmOpen(false);
    setPhase("results");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const lb = await fetchQuizLeaderboard(quiz.id);
    if (lb.ok) setLeaderboard(lb.data);
  };

  /* -------------------- PHASE 1: INTRO CARD -------------------- */
  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#2B59FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Available Quizzes</span>
        </Link>

        {actionError && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft qc-enter">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br ${subjectStyle.softGlow}`}
          />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${subjectStyle.badgeBg} ${subjectStyle.badgeText} ${subjectStyle.badgeBorder}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${subjectStyle.accentDot}`}
                  />
                  {quiz.subject}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${diffStyle.bg} ${diffStyle.text} ${diffStyle.border}`}
                >
                  {quiz.difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleSaveQuiz(quiz.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSaved
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isSaved ? "fill-amber-400 text-amber-500" : ""}`}
                />
                <span>{isSaved ? "Saved" : "Save for Later"}</span>
              </button>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600">
              {quiz.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white ${quiz.creator.avatarColor}`}
                >
                  {getInitials(quiz.creator.name)}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Created by {quiz.creator.name}
                  </p>
                  <p className="text-xs text-slate-500">{quiz.creator.role}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-[#2B59FF]" />
                  {quiz.questions.length} Questions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-500" />~
                  {quiz.estimatedMinutes} min
                </span>
                {previousBest !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-1 text-emerald-700">
                    <Award className="h-3.5 w-3.5" />
                    Your Best: {previousBest}%
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/45 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Calm Study Mode
                </p>
                <p className="text-xs text-slate-600">
                  Your attempt time is recorded on the server for leaderboard
                  tie-breaking, and you can hide the visible clock anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCalmHideTimer((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  calmHideTimer
                    ? "border-blue-300 bg-[#2B59FF] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {calmHideTimer ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Timer Hidden</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Timer Visible</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Correct answers stay hidden until after you confirm submission.
              </p>
              {currentUser ? (
                <button
                  type="button"
                  disabled={starting}
                  onClick={handleStartQuiz}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
                >
                  <span>{starting ? "Starting Attempt..." : "Start Quiz"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      "Sign in or create an account to attempt this quiz and record your score."
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In to Start Quiz</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <LeaderboardTable
          entries={leaderboard}
          currentUserId={currentUser?.id}
        />
      </div>
    );
  }

  /* -------------------- PHASE 2: ACTIVE QUIZ ROOM -------------------- */
  if (phase === "active") {
    const activeQuestion = quiz.questions[currentIndex];
    const progressPercent = Math.round(
      ((answeredCount || 0) / Math.max(1, quiz.questions.length)) * 100
    );

    const renderQuestionCard = (
      question: PublicQuiz["questions"][number],
      qIdx: number
    ) => {
      const selectedOption = selectedAnswers[qIdx] ?? null;
      const isFlagged = flaggedIndices.includes(qIdx);

      return (
        <div
          key={question.id}
          id={`quiz-question-${qIdx}`}
          className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft qc-enter"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Question {qIdx + 1} of {quiz.questions.length}
            </span>

            <button
              type="button"
              onClick={() => toggleFlag(qIdx)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                isFlagged
                  ? "border-amber-300 bg-amber-50 text-amber-700"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              <Flag
                className={`h-3.5 w-3.5 ${isFlagged ? "fill-amber-400" : ""}`}
              />
              <span>{isFlagged ? "Marked to review" : "Mark to review"}</span>
            </button>
          </div>

          <h2 className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
            {question.prompt}
          </h2>

          <div className="mt-6 space-y-3">
            {question.options.map((optionText, optIdx) => {
              const isSelected = selectedOption === optIdx;
              return (
                <button
                  key={`${question.id}-opt-${optIdx}`}
                  type="button"
                  onClick={() => handleSelectOption(qIdx, optIdx)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "qc-option-selected"
                      : "border-slate-200/90 bg-white/85 hover:border-blue-200 hover:bg-blue-50/35"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                        isSelected
                          ? "bg-[#2B59FF] text-white"
                          : "bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-[#2B59FF]"
                      }`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="text-sm font-medium leading-snug text-slate-800 sm:text-base">
                      {optionText}
                    </span>
                  </div>

                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? "border-[#2B59FF] bg-[#2B59FF] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    };

    return (
      <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        {actionError && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Top Bar: View Toggle + Timer + Answered Progress */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-slate-200 bg-white/85 p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setDisplayMode("single")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                displayMode === "single"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Square className="h-3.5 w-3.5" />
              <span>One at a time</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                displayMode === "list"
                  ? "bg-[#2B59FF] text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>All as list</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCalmHideTimer((v) => !v)}
              title="Toggle timer visibility"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900 cursor-pointer"
            >
              {calmHideTimer ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                  <span>Calm Mode</span>
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-[#2B59FF]" />
                  <span>{formatSeconds(elapsedSeconds)}</span>
                </>
              )}
            </button>

            <span className="rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-[#2B59FF]">
              {answeredCount} of {quiz.questions.length} answered
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-5 overflow-hidden rounded-full bg-slate-200/75 p-0.5">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-[#2B59FF] to-[#5B82FF] shadow-[0_0_12px_rgba(43,89,255,0.45)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Question Jump Pills */}
        <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
          {quiz.questions.map((q, idx) => {
            const answered = selectedAnswers[idx] !== null;
            const current = displayMode === "single" && idx === currentIndex;
            const flagged = flaggedIndices.includes(idx);

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  if (displayMode === "single") {
                    setCurrentIndex(idx);
                  } else {
                    document
                      .getElementById(`quiz-question-${idx}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }
                }}
                aria-label={`Go to question ${idx + 1}`}
                className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all cursor-pointer ${
                  current
                    ? "bg-[#2B59FF] text-white shadow-[0_0_0_4px_rgba(43,89,255,0.16)]"
                    : answered
                      ? "border border-blue-200 bg-blue-50 text-[#2B59FF]"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                }`}
              >
                {idx + 1}
                {flagged && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-amber-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Question Display: Single or List */}
        {displayMode === "single" ? (
          <div>
            {activeQuestion && renderQuestionCard(activeQuestion, currentIndex)}

            <div className="mt-5 flex items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white/85 px-5 py-4 shadow-xs">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span className="hidden text-xs text-slate-400 sm:inline">
                Tip: Press A–D or 1–4 to pick quickly
              </span>

              <div className="flex items-center gap-2.5">
                {currentIndex < quiz.questions.length - 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((i) =>
                        Math.min(quiz.questions.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-[#2B59FF] cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Submit Quiz</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {quiz.questions.map((q, idx) => renderQuestionCard(q, idx))}

            <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white/95 px-5 py-4 shadow-[0_14px_36px_-12px_rgba(23,32,51,0.2)] backdrop-blur-md">
              <div className="text-xs font-semibold text-slate-600">
                {answeredCount} of {quiz.questions.length} questions answered
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Submit Quiz</span>
              </button>
            </div>
          </div>
        )}

        {/* Confirmation Modal BEFORE Submission (Always asked!) */}
        {confirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-submit-title"
          >
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl qc-enter">
              <h3
                id="confirm-submit-title"
                className="text-lg font-extrabold text-slate-900"
              >
                Confirm Quiz Submission?
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Once submitted, your answers will be evaluated on the server and
                this attempt cannot be submitted again.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 text-center">
                <div>
                  <p className="text-xl font-extrabold text-[#2B59FF]">
                    {answeredCount}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    Answered
                  </p>
                </div>
                <div>
                  <p
                    className={`text-xl font-extrabold ${
                      unansweredCount > 0
                        ? "text-amber-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {unansweredCount}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    Unanswered
                  </p>
                </div>
              </div>

              {unansweredCount > 0 && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900">
                  <span>
                    You have {unansweredCount} unanswered{" "}
                    {unansweredCount === 1 ? "question" : "questions"}.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const firstBlank = selectedAnswers.findIndex(
                        (a) => a === null
                      );
                      if (firstBlank !== -1) {
                        if (displayMode === "single") {
                          setCurrentIndex(firstBlank);
                        } else {
                          document
                            .getElementById(`quiz-question-${firstBlank}`)
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                        }
                      }
                      setConfirmOpen(false);
                    }}
                    className="shrink-0 font-bold text-amber-800 underline cursor-pointer"
                  >
                    Jump to blank
                  </button>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOpen(false)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Review Answers
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmSubmit}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2B59FF] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {submitting ? "Evaluating..." : "Confirm & Submit"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* -------------------- PHASE 3: RESULTS -------------------- */
  if (!evaluatedResult) return null;

  return (
    <AttemptResultsView
      result={evaluatedResult}
      leaderboard={leaderboard}
      onRetake={() => {
        setPhase("intro");
        setEvaluatedResult(null);
      }}
    />
  );
}
