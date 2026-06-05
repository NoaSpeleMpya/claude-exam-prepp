"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { QuizQuestion } from "@/lib/questions";
import { EXAM_PASS_THRESHOLD, computeScaledScore } from "@/lib/statistics";
import { scenarioLabel } from "@/lib/topics";
import { EXAM_DURATION_SECONDS } from "./examReducer";
import styles from "./ExamResults.module.css";

interface Props {
  questions: QuizQuestion[];
  answers: Record<string, string>;
  scenarios: string[];
  timeUsed: number;
  timedOut: boolean;
  onRetake: () => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

export default function ExamResults({
  questions,
  answers,
  scenarios,
  timeUsed,
  timedOut,
  onRetake,
}: Props) {
  const [selectedQuestion, setSelectedQuestion] = useState<QuizQuestion | null>(null);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedQuestion(null);
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const score = questions.filter((q) => answers[q.id] === q.correctAnswer).length;
  const total = questions.length;
  const scaledScore = computeScaledScore(score, total);
  const passed = scaledScore >= EXAM_PASS_THRESHOLD;

  let qOffset = 0;
  const scenarioBreakdown = scenarios.map((slug) => {
    const qs = questions.filter((q) => q.scenario === slug);
    const correct = qs.filter((q) => answers[q.id] === q.correctAnswer).length;
    const row = {
      slug,
      correct,
      total: qs.length,
      pct: qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0,
      qs,
      qOffset,
    };
    qOffset += qs.length;
    return row;
  });

  return (
    <div className={styles.results}>
      {timedOut && (
        <p className={styles.timeoutBanner}>
          Time expired -- the exam was automatically submitted.
        </p>
      )}

      {/* Score hero: score+badge left, meta right */}
      <div className={styles.scoreHero}>
        <div className={styles.scoreLeft}>
          <div className={styles.scaledScore}>{scaledScore}</div>
          <span className={`${styles.passBadge} ${passed ? styles.passBadgePass : styles.passBadgeFail}`}>
            {passed ? "Pass" : "Fail"}
          </span>
        </div>
        <div className={styles.scoreMeta}>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Raw Score</span>
            <span className={styles.metaValue}>{score} / {total}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Pass Threshold</span>
            <span className={styles.metaValue}>{EXAM_PASS_THRESHOLD}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Time Used</span>
            <span className={styles.metaValue}>{formatTime(timeUsed)} / {formatTime(EXAM_DURATION_SECONDS)}</span>
          </div>
        </div>
      </div>

      {/* Per-scenario name + question boxes */}
      <div className={styles.breakdownSection}>
        <p className={styles.breakdownTitle}>Per-Scenario Breakdown</p>
        <div className={styles.scenarioRows}>
          {scenarioBreakdown.map((row) => (
            <div key={row.slug} className={styles.scenarioRow}>
              <span className={styles.scenarioName}>{scenarioLabel(row.slug)}</span>
              <span className={styles.scenarioScore}>{row.correct} / {row.total}</span>
              <div className={styles.questionGrid}>
                {row.qs.map((q, i) => {
                  const correct = answers[q.id] === q.correctAnswer;
                  return (
                    <button
                      key={q.id}
                      className={`${styles.questionBox} ${correct ? styles.questionBoxCorrect : styles.questionBoxWrong}`}
                      onClick={() => setSelectedQuestion(q)}
                      aria-label={`Question ${row.qOffset + i + 1}: ${correct ? "correct" : "incorrect"}`}
                    >
                      {row.qOffset + i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.actions}>
        <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={onRetake}>
          Retake Exam
        </button>
        <Link href="/quiz/exam" className={`${styles.btn} ${styles.btnSecondary}`}>
          Back to Quizzes
        </Link>
      </div>

      {selectedQuestion && (() => {
        const idx = questions.indexOf(selectedQuestion);
        const userAnswer = answers[selectedQuestion.id];
        return (
          <div className={styles.modalOverlay} onClick={() => setSelectedQuestion(null)}>
            <div className={styles.detailModal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <span className={styles.modalTitle}>Question {idx + 1}</span>
                <button className={styles.modalClose} onClick={() => setSelectedQuestion(null)}>&#x2715;</button>
              </div>
              <p className={styles.detailQuestion}>{selectedQuestion.questionText}</p>
              <ul className={styles.detailOptions}>
                {selectedQuestion.options.map((o) => {
                  const isAnswer = o.letter === selectedQuestion.correctAnswer;
                  const isSelected = o.letter === userAnswer && !isAnswer;
                  return (
                    <li
                      key={o.letter}
                      className={`${styles.detailOption}${isAnswer ? " " + styles.detailOptionCorrect : isSelected ? " " + styles.detailOptionWrong : ""}`}
                    >
                      <strong>{o.letter}</strong> {o.text}
                    </li>
                  );
                })}
              </ul>
              <p className={styles.detailExplanation}>{selectedQuestion.explanation}</p>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
