import data from "@/data/questions.json";
export { SCENARIOS, SCENARIO_LABELS, scenarioLabel } from "@/lib/topics";

export interface Question {
  id: string;
  scenario: string;
  domain: number;
  question: string;
  options: [string, string, string, string];
  correctAnswer: "A" | "B" | "C" | "D";
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  scenario: string;
  domain: number;
  questionText: string;
  options: { letter: "A" | "B" | "C" | "D"; text: string }[];
  correctAnswer: "A" | "B" | "C" | "D";
  explanation: string;
}

const LETTERS = ["A", "B", "C", "D"] as const;

function toQuizQuestion(q: Question): QuizQuestion {
  return {
    id: q.id,
    scenario: q.scenario,
    domain: q.domain,
    questionText: q.question,
    options: q.options.map((text, i) => ({ letter: LETTERS[i], text })),
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
  };
}

export function getQuestionsByScenario(scenario: string): QuizQuestion[] {
  return (data.questions as Question[])
    .filter((q) => q.scenario === scenario)
    .map(toQuizQuestion);
}

export function getQuestionsByDomain(domain: number): QuizQuestion[] {
  return (data.questions as Question[])
    .filter((q) => q.domain === domain)
    .map(toQuizQuestion);
}

export function getQuestionsByScenarios(slugs: string[]): QuizQuestion[] {
  const slugSet = new Set(slugs);
  return (data.questions as Question[])
    .filter((q) => slugSet.has(q.scenario))
    .map(toQuizQuestion);
}
