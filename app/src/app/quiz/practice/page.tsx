import Link from "next/link";
import styles from "./page.module.css";
import ExamClient from "@/features/exam/ExamClient";
import { getQuestionsByScenarios } from "@/lib/questions";
import { SCENARIOS } from "@/lib/topics";

function pickFourScenarios(): string[] {
  const shuffled = [...SCENARIOS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 4);
}

export default function PracticeExamPage() {
  const scenarios = pickFourScenarios();
  const allQuestions = getQuestionsByScenarios(SCENARIOS);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.heading}>Practice Exam</h1>
        <Link href="/quiz/exam" className={styles.back}>
          &larr; Exam Overview
        </Link>
      </div>
      <ExamClient allQuestions={allQuestions} scenarios={scenarios} />
    </div>
  );
}
