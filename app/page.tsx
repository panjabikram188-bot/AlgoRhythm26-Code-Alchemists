"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  PenLine,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { SUBJECT_LIST } from "@/lib/subjects";
import { DifficultyLevel, SubjectCategory } from "@/lib/types";
import { QuizCard } from "@/components/QuizCard";

export default function HomePage() {
  const { quizzes, currentUser, attempts, savedQuizIds } = useQuizCraft();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<
    SubjectCategory | "All"
  >("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    DifficultyLevel | "All"
  >("All");
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "quickest">(
    "popular"
  );

  const publishedQuizzes = useMemo(
    () => quizzes.filter((q) => q.status === "published"),
    [quizzes]
  );

  // Map best attempt score for the active user per quiz
  const bestScoreByQuiz = useMemo(() => {
    const map = new Map<string, number>();
    const activeUserId = currentUser?.id ?? "guest";
    for (const attempt of attempts) {
      if (attempt.userId !== activeUserId) continue;
      const existing = map.get(attempt.quizId);
      if (existing === undefined || attempt.scorePercent > existing) {
        map.set(attempt.quizId, attempt.scorePercent);
      }
    }
    return map;
  }, [attempts, currentUser]);

  const userAttempts = useMemo(() => {
    if (!currentUser) return [];
    return attempts.filter((a) => a.userId === currentUser.id);
  }, [attempts, currentUser]);

  const userAvgScore = useMemo(() => {
    if (userAttempts.length === 0) return null;
    const total = userAttempts.reduce((acc, a) => acc + a.scorePercent, 0);
    return Math.round(total / userAttempts.length);
  }, [userAttempts]);

  const featuredQuiz = useMemo(() => {
    return (
      publishedQuizzes.find((q) => q.featured) ?? publishedQuizzes[0] ?? null
    );
  }, [publishedQuizzes]);

  const filteredQuizzes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = publishedQuizzes.filter((quiz) => {
      if (selectedSubject !== "All" && quiz.subject !== selectedSubject) {
        return false;
      }
      if (
        selectedDifficulty !== "All" &&
        quiz.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      if (!query) return true;
      return (
        quiz.title.toLowerCase().includes(query) ||
        quiz.description.toLowerCase().includes(query) ||
        quiz.subject.toLowerCase().includes(query) ||
        quiz.creator.name.toLowerCase().includes(query)
      );
    });

    if (sortBy === "popular") {
      return [...list].sort((a, b) => b.attemptsCount - a.attemptsCount);
    }
    if (sortBy === "quickest") {
      return [...list].sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    publishedQuizzes,
    searchQuery,
    selectedSubject,
    selectedDifficulty,
    sortBy,
  ]);

  const firstName = currentUser?.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Warm Community Welcome Header */}
      <section className="relative overflow-hidden rounded-[28px] border border-slate-200/85 bg-white/80 p-6 shadow-[0_12px_40px_-18px_rgba(43,89,255,0.14)] backdrop-blur-md sm:p-8">
        {/* Subtle diffused light orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-16 h-52 w-52 rounded-full bg-blue-100/75 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-12 h-48 w-64 rounded-full bg-amber-100/65 blur-3xl"
        />

        <div className="relative grid items-center gap-7 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1 text-xs font-semibold text-[#2B59FF]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Community Study Hub</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {firstName
                ? `Welcome back, ${firstName}. Ready to learn something new?`
                : "Learn together, one thoughtful quiz at a time."}
            </h1>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">
              Attempt multiple-choice quizzes shared by classmates and mentors
              for instant evaluation and clear explanations—or craft and publish
              your own in minutes.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#quiz-library"
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6]"
              >
                <Compass className="h-4 w-4" />
                <span>Available Quizzes</span>
              </a>

              <Link
                href="/create"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-all hover:border-blue-200 hover:bg-blue-50/40 hover:text-[#2B59FF]"
              >
                <PenLine className="h-4 w-4" />
                <span>Create a Quiz</span>
              </Link>
            </div>
          </div>

          {/* Right side: Personal Study Snapshot + Community Spotlight */}
          <div className="space-y-3 lg:col-span-5">
            {currentUser && (
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Your Study Notebook
                  </span>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B59FF] hover:underline"
                  >
                    <span>Open Dashboard</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl bg-slate-50/90 px-2 py-2.5">
                    <p className="text-lg font-bold text-slate-900">
                      {userAttempts.length}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      Completed
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/75 px-2 py-2.5">
                    <p className="text-lg font-bold text-emerald-700">
                      {userAvgScore !== null ? `${userAvgScore}%` : "—"}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700/80">
                      Avg Score
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 px-2 py-2.5">
                    <p className="text-lg font-bold text-amber-700">
                      {savedQuizIds.length}
                    </p>
                    <p className="text-[11px] font-medium text-amber-800/80">
                      Saved
                    </p>
                  </div>
                </div>
              </div>
            )}

            {featuredQuiz && (
              <Link
                href={`/quiz/${featuredQuiz.id}`}
                className="group block rounded-2xl border border-blue-200/70 bg-gradient-to-br from-blue-50/80 via-white/90 to-amber-50/50 p-4 transition-all hover:border-blue-300 hover:shadow-[0_12px_28px_-12px_rgba(43,89,255,0.24)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B59FF]">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <span>Community Pick</span>
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {featuredQuiz.questions.length} Qs • ~
                    {featuredQuiz.estimatedMinutes} min
                  </span>
                </div>
                <p className="mt-1.5 text-base font-bold text-slate-900 group-hover:text-[#2B59FF] transition-colors">
                  {featuredQuiz.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                  By {featuredQuiz.creator.name} • {featuredQuiz.attemptsCount}{" "}
                  students tried this
                </p>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Search & Subject Filters */}
      <section id="quiz-library" className="mt-9">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white/75 p-4 backdrop-blur-sm sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quizzes by topic, title, or creator..."
                className="w-full rounded-2xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
              />
            </div>

            {/* Difficulty & Sort */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-600">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                <select
                  aria-label="Filter by difficulty level"
                  value={selectedDifficulty}
                  onChange={(e) =>
                    setSelectedDifficulty(
                      e.target.value as DifficultyLevel | "All"
                    )
                  }
                  className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="All">All Levels</option>
                  <option value="Starter">Starter</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Challenge">Challenge</option>
                </select>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-600">
                <span>Sort:</span>
                <select
                  aria-label="Sort quizzes"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "popular" | "newest" | "quickest"
                    )
                  }
                  className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="popular">Most Popular</option>
                  <option value="newest">Newest First</option>
                  <option value="quickest">Quickest</option>
                </select>
              </div>
            </div>
          </div>

          {/* Subject Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSubject("All")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedSubject === "All"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              All Subjects
            </button>
            {SUBJECT_LIST.map((subject) => {
              const active = selectedSubject === subject;
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => setSelectedSubject(subject)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.55)]"
                      : "border border-slate-200/80 bg-white text-slate-600 hover:border-blue-200 hover:text-[#2B59FF]"
                  }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count Header */}
        <div className="mt-6 mb-4 flex items-center justify-between px-1">
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            {selectedSubject === "All"
              ? "Community Quizzes"
              : `${selectedSubject} Quizzes`}
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {filteredQuizzes.length}{" "}
            {filteredQuizzes.length === 1 ? "quiz available" : "quizzes available"}
          </span>
        </div>

        {/* Quiz Grid */}
        {filteredQuizzes.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                bestScore={bestScoreByQuiz.get(quiz.id) ?? null}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              No quizzes matched your filter
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Try clearing your search or picking another subject—or create a
              brand-new quiz for the community!
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedSubject("All");
                  setSelectedDifficulty("All");
                }}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
              <Link
                href="/create"
                className="rounded-full bg-[#2B59FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2147D6]"
              >
                Create This Quiz
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Calm 3-Step Community Guide */}
      <section className="mt-12 rounded-3xl border border-slate-200/80 bg-white/75 p-6 backdrop-blur-sm sm:p-7">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Made for calm, rewarding practice
            </h2>
            <p className="text-xs text-slate-500">
              Whether you are revising for class or sharing notes with friends.
            </p>
          </div>
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B59FF] hover:underline"
          >
            <span>Share your first quiz</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-[#2B59FF]">
              1
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Pick a topic you like
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Browse quizzes across science, math, history, and more—each made
              by fellow learners and mentors.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-700">
              2
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Answer without pressure
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Move smoothly between questions, mark tricky ones for review, and
              hide the timer whenever you want calm focus.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Get instant results & notes
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              See your score right away along with every correct answer and a
              short explanation to help it stick.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
