"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, PenLine, UserCircle2, LogIn, Sparkles } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useQuizCraft } from "@/context/QuizCraftContext";

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Navbar() {
  const pathname = usePathname();
  const { currentUser, openAuthModal } = useQuizCraft();

  const navItems = [
    { href: "/", label: "Available Quizzes", icon: Compass },
    { href: "/dashboard", label: "Dashboard", icon: UserCircle2 },
    { href: "/create", label: "Create Quiz", icon: PenLine },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/" || pathname.startsWith("/quiz");
    if (href === "/dashboard") {
      return pathname.startsWith("/dashboard") || pathname.startsWith("/account");
    }
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/75 qc-glass-nav">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2B59FF]/40"
        >
          <BrandMark />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/75 p-1 shadow-xs md:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.55)]"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right account / action area */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/create"
            className="hidden items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/70 px-3.5 py-1.5 text-xs font-semibold text-[#2B59FF] transition-all hover:bg-blue-100/75 sm:inline-flex md:hidden"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>New Quiz</span>
          </Link>

          {currentUser ? (
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/85 py-1 pl-1.5 pr-3.5 shadow-xs transition-all hover:border-blue-200 hover:shadow-[0_6px_18px_-8px_rgba(43,89,255,0.28)]"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${currentUser.avatarColor}`}
              >
                {getInitials(currentUser.name)}
              </span>
              <span className="hidden max-w-[120px] truncate text-sm font-semibold text-slate-800 sm:inline">
                {currentUser.name}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile compact navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center justify-around border-t border-slate-200/60 bg-white/80 px-2 py-1.5 md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-blue-50 text-[#2B59FF]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
