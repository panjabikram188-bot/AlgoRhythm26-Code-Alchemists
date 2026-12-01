export type SubjectCategory =
  | "Science"
  | "Mathematics"
  | "History"
  | "Literature"
  | "Computing"
  | "Geography"
  | "Arts & Culture"
  | "General Knowledge";

export type DifficultyLevel = "Starter" | "Intermediate" | "Challenge";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface PublicQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface QuizCreator {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  creator: QuizCreator;
  questions: QuizQuestion[];
  createdAt: string;
  attemptsCount: number;
  averageScore: number;
  status: "published" | "draft";
  featured?: boolean;
}

export interface PublicQuiz {
  id: string;
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  creator: QuizCreator;
  questions: PublicQuizQuestion[];
  questionCount: number;
  createdAt: string;
  attemptsCount: number;
  averageScore: number;
  status: "published" | "draft";
  featured?: boolean;
}

export interface AttemptAnswer {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export interface QuestionReview {
  questionId: string;
  prompt: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: SubjectCategory;
  userId: string;
  participantName?: string;
  participantEmail?: string;
  participantAvatarColor?: string;
  status?: "in_progress" | "submitted";
  scorePercent: number;
  correctCount: number;
  incorrectCount?: number;
  unansweredCount?: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  startedAt?: string;
  submittedAt?: string | null;
  completedAt: string;
  answers: AttemptAnswer[];
}

export interface EvaluatedAttemptResult {
  attempt: QuizAttempt;
  quiz: PublicQuiz;
  reviews: QuestionReview[];
}

export interface LeaderboardEntry {
  rank: number;
  attemptId: string;
  userId: string;
  participantName: string;
  participantEmail?: string;
  avatarColor: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface QuestionAnalyticsStat {
  questionId: string;
  prompt: string;
  correctCount: number;
  totalResponses: number;
  correctRate: number;
}

export interface QuizAnalyticsData {
  quiz: Quiz;
  summary: {
    totalAttempts: number;
    uniqueParticipants: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    averageTimeSeconds: number;
  };
  participants: LeaderboardEntry[];
  leaderboard: LeaderboardEntry[];
  questionStats: QuestionAnalyticsStat[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarColor: string;
  joinedAt: string;
}
