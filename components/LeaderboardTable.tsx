"use client";

import React from "react";
import { Clock, Medal, Trophy } from "lucide-react";
import { LeaderboardEntry } from "@/lib/types";
import { getInitials } from "./Navbar";

export function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function LeaderboardTable({
  entries,
  currentUserId,
  title = "Quiz Leaderboard",
  subtitle = "Ranked by highest score, with fastest completion time as tie-breaker.",
}: {
  entries: LeaderboardEntry[];
  currentUserId?: string | null;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-[26px] p-5 sm:p-6 qc-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>{title}</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          {entries.length} {entries.length === 1 ? "submission" : "submissions"}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
          No submitted attempts yet. Be the first to set the benchmark!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-3">Rank</th>
                <th className="py-2.5 px-3">Participant</th>
                <th className="py-2.5 px-3">Score</th>
                <th className="py-2.5 px-3">Time Taken</th>
                <th className="py-2.5 pl-3 text-right">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry) => {
                const isMe = currentUserId && entry.userId === currentUserId;
                const submittedDate = new Date(
                  entry.submittedAt
                ).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <tr
                    key={entry.attemptId}
                    className={
                      isMe ? "bg-blue-50/60 font-medium" : "hover:bg-slate-50/70"
                    }
                  >
                    <td className="py-3 pr-3">
                      {entry.rank <= 3 ? (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                            entry.rank === 1
                              ? "bg-amber-100 text-amber-800"
                              : entry.rank === 2
                                ? "bg-slate-200 text-slate-800"
                                : "bg-orange-100 text-orange-800"
                          }`}
                        >
                          <Medal className="mr-0.5 h-3 w-3" />
                          {entry.rank}
                        </span>
                      ) : (
                        <span className="pl-2 text-xs font-bold text-slate-500">
                          #{entry.rank}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${entry.avatarColor}`}
                        >
                          {getInitials(entry.participantName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {entry.participantName}
                            {isMe && (
                              <span className="ml-1.5 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-[#2B59FF]">
                                You
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          entry.scorePercent >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : entry.scorePercent >= 50
                              ? "bg-blue-50 text-[#2B59FF]"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {entry.scorePercent}% ({entry.correctCount}/
                        {entry.totalQuestions})
                      </span>
                    </td>

                    <td className="py-3 px-3 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {formatDuration(entry.timeSpentSeconds)}
                      </span>
                    </td>

                    <td className="py-3 pl-3 text-right text-xs text-slate-500">
                      {submittedDate}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
