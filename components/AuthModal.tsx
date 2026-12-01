"use client";

import React from "react";
import { X } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { AuthPanel } from "./AuthPanel";

export function AuthModal() {
  const { authModalOpen, authModalReason, closeAuthModal } = useQuizCraft();

  if (!authModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-[0_24px_60px_-15px_rgba(23,32,51,0.28)] backdrop-blur-md qc-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-0 h-36 w-56 rounded-full bg-blue-100/70 blur-2xl"
        />

        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in window"
          className="absolute right-4 top-4 z-10 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <AuthPanel reason={authModalReason} />
      </div>
    </div>
  );
}
