"use client";

import Link from "next/link";
import {
  Clock,
  HelpCircle,
  Bookmark,
  ArrowRight,
  Users,
  Award,
} from "lucide-react";
import { PublicQuiz, Quiz } from "@/lib/types";
import { DIFFICULTY_STYLES, SUBJECT_STYLES } from "@/lib/subjects";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { getInitials } from "./Navbar";

interface QuizCardProps {
  quiz: PublicQuiz | Quiz;
  bestScore?: number | null;
}

export function QuizCard({ quiz, bestScore }: QuizCardProps) {
  const { savedQuizIds, toggleSaveQuiz } = useQuizCraft();
  const subjectStyle = SUBJECT_STYLES[quiz.subject];
  const diffStyle = DIFFICULTY_STYLES[quiz.difficulty];
  const isSaved = savedQuizIds.includes(quiz.id);

  return (
    <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 qc-card qc-card-interactive">
      {/* Subtle subject glow in top-right corner */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${subjectStyle.softGlow} opacity-80 transition-opacity duration-300 group-hover:opacity-100`}
      />

      <div>
        {/* Top badges */}
        <div className="relative mb-3.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subjectStyle.badgeBg} ${subjectStyle.badgeText} ${subjectStyle.badgeBorder}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${subjectStyle.accentDot}`} />
              {quiz.subject}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${diffStyle.bg} ${diffStyle.text} ${diffStyle.border}`}
            >
              {quiz.difficulty}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleSaveQuiz(quiz.id)}
            aria-label={isSaved ? "Remove from saved quizzes" : "Save quiz for later"}
            title={isSaved ? "Saved" : "Save for later"}
            className={`rounded-full p-2 transition-all cursor-pointer ${
              isSaved
                ? "bg-amber-50 text-amber-500 ring-1 ring-amber-200"
                : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-amber-400" : ""}`} />
          </button>
        </div>

        {/* Title & description */}
        <Link href={`/quiz/${quiz.id}`} className="block">
          <h3 className="text-lg font-bold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-[#2B59FF]">
            {quiz.title}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {quiz.description}
        </p>

        {/* Creator line */}
        <div className="mt-4 flex items-center gap-2.5">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${quiz.creator.avatarColor}`}
          >
            {getInitials(quiz.creator.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800">
              {quiz.creator.name}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {quiz.creator.role}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom meta & CTA */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
            {quiz.questions.length}{" "}
            {quiz.questions.length === 1 ? "question" : "questions"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            ~{quiz.estimatedMinutes} min
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {quiz.attemptsCount} taken
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          {bestScore !== null && bestScore !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Award className="h-3.5 w-3.5" />
              Best: {bestScore}%
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-400">
              {quiz.attemptsCount > 0
                ? `Avg score ${quiz.averageScore}%`
                : "Be the first to try!"}
            </span>
          )}

          <Link
            href={`/quiz/${quiz.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-all group-hover:bg-[#2B59FF] group-hover:shadow-[0_8px_18px_-6px_rgba(43,89,255,0.5)]"
          >
            <span>{bestScore !== null && bestScore !== undefined ? "Retake" : "Attempt"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
