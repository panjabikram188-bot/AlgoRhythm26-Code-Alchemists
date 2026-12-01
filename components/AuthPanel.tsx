"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { AVATAR_COLORS } from "@/lib/subjects";
import { getInitials } from "./Navbar";

interface AuthPanelProps {
  reason?: string | null;
  onAuthenticated?: () => void;
}

export function AuthPanel({ reason, onAuthenticated }: AuthPanelProps) {
  const {
    registerAccount,
    signInAccount,
    switchDemoAccount,
    demoAccounts,
  } = useQuizCraft();

  const [tab, setTab] = useState<"register" | "signin">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("High School Student");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg("Please enter your name and email address to get started.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Please choose a password of at least 6 characters.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const res = await registerAccount({
      name,
      email,
      password,
      role,
      bio,
      avatarColor,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setBio("");
    onAuthenticated?.();
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Please enter your email address and password.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const res = await signInAccount(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setEmail("");
    setPassword("");
    onAuthenticated?.();
  };

  const handleDemoSwitch = async (userId: string) => {
    setSubmitting(true);
    setErrorMsg(null);
    const res = await switchDemoAccount(userId);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    onAuthenticated?.();
  };

  return (
    <div>
      <div className="relative mb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>QuizCraft Community</span>
        </div>
        <h2
          id="auth-modal-title"
          className="text-xl font-bold tracking-tight text-slate-900"
        >
          {tab === "register"
            ? "Create your QuizCraft account"
            : "Sign in to QuizCraft"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {reason ??
            "Create quizzes, manage questions, attempt published quizzes, and track verified results."}
        </p>
      </div>

      {/* Mode switch pills */}
      <div className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-100/90 p-1">
        <button
          type="button"
          onClick={() => {
            setTab("signin");
            setErrorMsg(null);
          }}
          className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
            tab === "signin"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("register");
            setErrorMsg(null);
          }}
          className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
            tab === "register"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Register
        </button>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {tab === "register" ? (
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Riya Sharma"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya@school.edu"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                I am a...
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              >
                <option>High School Student</option>
                <option>College Student</option>
                <option>Teacher / Mentor</option>
                <option>Study Group Host</option>
                <option>Lifelong Learner</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Badge Color
              </label>
              <div className="flex h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    aria-label={`Select color ${color}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-full ${color} text-white transition-transform hover:scale-110 cursor-pointer`}
                  >
                    {avatarColor === color && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Favorite Subjects{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g., Astronomy, Biology & Geometry"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
          >
            <span>{submitting ? "Creating Account..." : "Create My Account"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleSignIn} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Demo password: quizcraft123"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
          >
            <span>{submitting ? "Signing In..." : "Sign In"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {demoAccounts.length > 0 && (
            <div className="pt-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Quick Demo Accounts (password: quizcraft123)
              </p>
              <div className="space-y-2">
                {demoAccounts.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoSwitch(member.id)}
                    className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left transition-all hover:border-blue-200 hover:bg-blue-50/50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${member.avatarColor}`}
                      >
                        {getInitials(member.name)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {member.role} • {member.email}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#2B59FF]">
                      Use
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
