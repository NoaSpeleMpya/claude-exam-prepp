import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "./page.module.css";
import QuizClient from "@/features/quiz/QuizClient";
import { getQuestionsByScenario } from "@/lib/questions";
import { SCENARIOS, scenarioLabel } from "@/lib/topics";

export function generateStaticParams() {
  return SCENARIOS.map((scenario) => ({ scenario }));
}

export default async function ScenarioQuizPage({
  params,
}: {
  params: Promise<{ scenario: string }>;
}) {
  const { scenario } = await params;

  if (!SCENARIOS.includes(scenario)) {
    notFound();
  }

  const questions = getQuestionsByScenario(scenario);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.heading}>
          Quiz: <span className={styles.scenario}>{scenarioLabel(scenario)}</span>
        </h1>
        <Link href="/quiz/scenarios" className={styles.back}>
          &larr; All Scenarios
        </Link>
      </div>
      <QuizClient
        questions={questions}
        attemptMeta={{ type: "scenario", scenario }}
      />
    </div>
  );
}
