export interface QuestionResult {
  id: string;
  domain: number;
  correct: boolean;
}

export interface ScenarioAttempt {
  type: "scenario";
  scenario: string;
  score: number;
  total: number;
  timestamp: number;
  questionResults?: QuestionResult[];
}

export interface DomainAttempt {
  type: "domain";
  domain: number;
  score: number;
  total: number;
  timestamp: number;
  questionResults?: QuestionResult[];
}

export interface ExamAttempt {
  type: "exam";
  scenarios: string[];
  score: number;
  total: number;
  scaledScore: number;
  timeUsed: number;
  timestamp: number;
  questionResults?: QuestionResult[];
}

export type AnyAttempt = ScenarioAttempt | DomainAttempt | ExamAttempt;

const STORAGE_KEY = "quiz_attempts_v2";

export function saveAttempt(attempt: AnyAttempt): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getAttempts();
    existing.push(attempt);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // localStorage unavailable or quota exceeded
  }
}

export function getAttempts(): AnyAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AnyAttempt[]) : [];
  } catch {
    return [];
  }
}

export function clearAttempts(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function computeScaledScore(score: number, total: number): number {
  return Math.round(100 + (score / total) * 900);
}

export const EXAM_PASS_THRESHOLD = 720;
