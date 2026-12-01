"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  DifficultyLevel,
  EvaluatedAttemptResult,
  LeaderboardEntry,
  PublicQuiz,
  Quiz,
  QuizAnalyticsData,
  QuizAttempt,
  QuizQuestion,
  SubjectCategory,
  UserProfile,
} from "@/lib/types";

export interface CreateQuizInput {
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  status: "published" | "draft";
  questions: QuizQuestion[];
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: string;
  bio: string;
  avatarColor?: string;
}

type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

interface QuizCraftContextValue {
  quizzes: PublicQuiz[];
  myQuizzes: Quiz[];
  currentUser: UserProfile | null;
  demoAccounts: UserProfile[];
  attempts: QuizAttempt[];
  savedQuizIds: string[];
  isReady: boolean;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  refreshData: () => Promise<void>;
  registerAccount: (input: RegisterInput) => Promise<ApiResult<UserProfile>>;
  signInAccount: (
    email: string,
    password: string
  ) => Promise<ApiResult<UserProfile>>;
  switchDemoAccount: (userId: string) => Promise<ApiResult<UserProfile>>;
  signOut: () => Promise<void>;
  updateProfile: (
    updates: Partial<Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">>
  ) => Promise<ApiResult<UserProfile>>;
  saveQuiz: (
    input: CreateQuizInput,
    existingQuizId?: string
  ) => Promise<ApiResult<Quiz>>;
  fetchQuizForEdit: (quizId: string) => Promise<ApiResult<Quiz>>;
  fetchPublicQuiz: (quizId: string) => Promise<ApiResult<PublicQuiz>>;
  deleteQuiz: (quizId: string) => Promise<ApiResult<void>>;
  toggleQuizStatus: (quiz: Quiz) => Promise<ApiResult<Quiz>>;
  startQuizAttempt: (
    quizId: string
  ) => Promise<ApiResult<{ attempt: QuizAttempt; quiz: PublicQuiz }>>;
  submitQuizAttempt: (
    attemptId: string,
    answers: Array<{ questionId: string; selectedIndex: number | null }>
  ) => Promise<ApiResult<EvaluatedAttemptResult>>;
  fetchAttemptResult: (
    attemptId: string
  ) => Promise<ApiResult<EvaluatedAttemptResult>>;
  fetchQuizLeaderboard: (
    quizId: string
  ) => Promise<ApiResult<LeaderboardEntry[]>>;
  fetchQuizAnalytics: (
    quizId: string
  ) => Promise<ApiResult<QuizAnalyticsData>>;
  toggleSaveQuiz: (quizId: string) => Promise<void>;
}

const QuizCraftContext = createContext<QuizCraftContextValue | undefined>(
  undefined
);

async function parseJsonSafe<T>(res: Response): Promise<T & { error?: string }> {
  try {
    return (await res.json()) as T & { error?: string };
  } catch {
    return {} as T & { error?: string };
  }
}

export function QuizCraftProvider({ children }: { children: React.ReactNode }) {
  const [quizzes, setQuizzes] = useState<PublicQuiz[]>([]);
  const [myQuizzes, setMyQuizzes] = useState<Quiz[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<UserProfile[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [savedQuizIds, setSavedQuizIds] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const [meRes, pubRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/quizzes", { cache: "no-store" }),
      ]);

      const meData = await parseJsonSafe<{
        user: UserProfile | null;
        savedQuizIds: string[];
        demoAccounts: UserProfile[];
      }>(meRes);

      const pubData = await parseJsonSafe<{ quizzes: PublicQuiz[] }>(pubRes);

      setCurrentUser(meData.user ?? null);
      setSavedQuizIds(meData.savedQuizIds ?? []);
      setDemoAccounts(meData.demoAccounts ?? []);
      setQuizzes(pubData.quizzes ?? []);

      if (meData.user) {
        const [mineRes, attRes] = await Promise.all([
          fetch("/api/quizzes?scope=mine", { cache: "no-store" }),
          fetch("/api/attempts", { cache: "no-store" }),
        ]);
        const mineData = await parseJsonSafe<{ quizzes: Quiz[] }>(mineRes);
        const attData = await parseJsonSafe<{ attempts: QuizAttempt[] }>(
          attRes
        );
        setMyQuizzes(mineData.quizzes ?? []);
        setAttempts(attData.attempts ?? []);
      } else {
        setMyQuizzes([]);
        setAttempts([]);
      }
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const registerAccount = useCallback(
    async (input: RegisterInput): Promise<ApiResult<UserProfile>> => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await parseJsonSafe<{ user: UserProfile }>(res);
      if (!res.ok || !data.user) {
        return {
          ok: false,
          error: data.error ?? "Unable to create account.",
          status: res.status,
        };
      }
      await refreshData();
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true, data: data.user };
    },
    [refreshData]
  );

  const signInAccount = useCallback(
    async (
      email: string,
      password: string
    ): Promise<ApiResult<UserProfile>> => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseJsonSafe<{ user: UserProfile }>(res);
      if (!res.ok || !data.user) {
        return {
          ok: false,
          error: data.error ?? "Invalid credentials.",
          status: res.status,
        };
      }
      await refreshData();
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true, data: data.user };
    },
    [refreshData]
  );

  const switchDemoAccount = useCallback(
    async (userId: string): Promise<ApiResult<UserProfile>> => {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await parseJsonSafe<{ user: UserProfile }>(res);
      if (!res.ok || !data.user) {
        return {
          ok: false,
          error: data.error ?? "Unable to switch account.",
          status: res.status,
        };
      }
      await refreshData();
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true, data: data.user };
    },
    [refreshData]
  );

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshData();
  }, [refreshData]);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">
      >
    ): Promise<ApiResult<UserProfile>> => {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await parseJsonSafe<{ user: UserProfile }>(res);
      if (!res.ok || !data.user) {
        return {
          ok: false,
          error: data.error ?? "Unable to update profile.",
          status: res.status,
        };
      }
      await refreshData();
      return { ok: true, data: data.user };
    },
    [refreshData]
  );

  const saveQuiz = useCallback(
    async (
      input: CreateQuizInput,
      existingQuizId?: string
    ): Promise<ApiResult<Quiz>> => {
      const url = existingQuizId
        ? `/api/quizzes/${existingQuizId}`
        : "/api/quizzes";
      const method = existingQuizId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await parseJsonSafe<{ quiz: Quiz }>(res);
      if (!res.ok || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to save quiz.",
          status: res.status,
        };
      }
      await refreshData();
      return { ok: true, data: data.quiz };
    },
    [refreshData]
  );

  const fetchQuizForEdit = useCallback(
    async (quizId: string): Promise<ApiResult<Quiz>> => {
      const res = await fetch(`/api/quizzes/${quizId}?mode=edit`, {
        cache: "no-store",
      });
      const data = await parseJsonSafe<{ quiz: Quiz }>(res);
      if (!res.ok || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to load quiz for editing.",
          status: res.status,
        };
      }
      return { ok: true, data: data.quiz };
    },
    []
  );

  const fetchPublicQuiz = useCallback(
    async (quizId: string): Promise<ApiResult<PublicQuiz>> => {
      const res = await fetch(`/api/quizzes/${quizId}`, { cache: "no-store" });
      const data = await parseJsonSafe<{ quiz: PublicQuiz }>(res);
      if (!res.ok || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Quiz unavailable.",
          status: res.status,
        };
      }
      return { ok: true, data: data.quiz };
    },
    []
  );

  const deleteQuiz = useCallback(
    async (quizId: string): Promise<ApiResult<void>> => {
      const res = await fetch(`/api/quizzes/${quizId}`, { method: "DELETE" });
      const data = await parseJsonSafe<Record<string, never>>(res);
      if (!res.ok) {
        return {
          ok: false,
          error: data.error ?? "Unable to delete quiz.",
          status: res.status,
        };
      }
      await refreshData();
      return { ok: true, data: undefined };
    },
    [refreshData]
  );

  const toggleQuizStatus = useCallback(
    async (quiz: Quiz): Promise<ApiResult<Quiz>> => {
      const nextStatus = quiz.status === "published" ? "draft" : "published";
      const res = await fetch(`/api/quizzes/${quiz.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await parseJsonSafe<{ quiz: Quiz }>(res);
      if (!res.ok || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to update quiz status.",
          status: res.status,
        };
      }
      await refreshData();
      return { ok: true, data: data.quiz };
    },
    [refreshData]
  );

  const startQuizAttempt = useCallback(
    async (
      quizId: string
    ): Promise<ApiResult<{ attempt: QuizAttempt; quiz: PublicQuiz }>> => {
      const res = await fetch(`/api/quizzes/${quizId}/attempts`, {
        method: "POST",
      });
      const data = await parseJsonSafe<{
        attempt: QuizAttempt;
        quiz: PublicQuiz;
      }>(res);
      if (!res.ok || !data.attempt || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to start quiz attempt.",
          status: res.status,
        };
      }
      return { ok: true, data: { attempt: data.attempt, quiz: data.quiz } };
    },
    []
  );

  const submitQuizAttempt = useCallback(
    async (
      attemptId: string,
      answers: Array<{ questionId: string; selectedIndex: number | null }>
    ): Promise<ApiResult<EvaluatedAttemptResult>> => {
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await parseJsonSafe<EvaluatedAttemptResult>(res);
      if (!res.ok || !data.attempt || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to submit attempt.",
          status: res.status,
        };
      }
      await refreshData();
      return { ok: true, data };
    },
    [refreshData]
  );

  const fetchAttemptResult = useCallback(
    async (attemptId: string): Promise<ApiResult<EvaluatedAttemptResult>> => {
      const res = await fetch(`/api/attempts/${attemptId}`, {
        cache: "no-store",
      });
      const data = await parseJsonSafe<EvaluatedAttemptResult>(res);
      if (!res.ok || !data.attempt || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to load attempt results.",
          status: res.status,
        };
      }
      return { ok: true, data };
    },
    []
  );

  const fetchQuizLeaderboard = useCallback(
    async (quizId: string): Promise<ApiResult<LeaderboardEntry[]>> => {
      const res = await fetch(`/api/quizzes/${quizId}/leaderboard`, {
        cache: "no-store",
      });
      const data = await parseJsonSafe<{ leaderboard: LeaderboardEntry[] }>(
        res
      );
      if (!res.ok || !data.leaderboard) {
        return {
          ok: false,
          error: data.error ?? "Unable to load leaderboard.",
          status: res.status,
        };
      }
      return { ok: true, data: data.leaderboard };
    },
    []
  );

  const fetchQuizAnalytics = useCallback(
    async (quizId: string): Promise<ApiResult<QuizAnalyticsData>> => {
      const res = await fetch(`/api/quizzes/${quizId}/analytics`, {
        cache: "no-store",
      });
      const data = await parseJsonSafe<QuizAnalyticsData>(res);
      if (!res.ok || !data.quiz) {
        return {
          ok: false,
          error: data.error ?? "Unable to load quiz analytics.",
          status: res.status,
        };
      }
      return { ok: true, data };
    },
    []
  );

  const toggleSaveQuiz = useCallback(
    async (quizId: string) => {
      if (!currentUser) {
        openAuthModal("Sign in to bookmark quizzes to your dashboard.");
        return;
      }
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId }),
      });
      const data = await parseJsonSafe<{ savedQuizIds: string[] }>(res);
      if (res.ok && Array.isArray(data.savedQuizIds)) {
        setSavedQuizIds(data.savedQuizIds);
      }
    },
    [currentUser, openAuthModal]
  );

  return (
    <QuizCraftContext.Provider
      value={{
        quizzes,
        myQuizzes,
        currentUser,
        demoAccounts,
        attempts,
        savedQuizIds,
        isReady,
        authModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        refreshData,
        registerAccount,
        signInAccount,
        switchDemoAccount,
        signOut,
        updateProfile,
        saveQuiz,
        fetchQuizForEdit,
        fetchPublicQuiz,
        deleteQuiz,
        toggleQuizStatus,
        startQuizAttempt,
        submitQuizAttempt,
        fetchAttemptResult,
        fetchQuizLeaderboard,
        fetchQuizAnalytics,
        toggleSaveQuiz,
      }}
    >
      {children}
    </QuizCraftContext.Provider>
  );
}

export function useQuizCraft() {
  const ctx = useContext(QuizCraftContext);
  if (!ctx) {
    throw new Error("useQuizCraft must be used within QuizCraftProvider");
  }
  return ctx;
}
