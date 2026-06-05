"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { QuizQuestion } from "@/lib/questions";
import styles from "./QuizResults.module.css";

interface Props {
  questions: QuizQuestion[];
  answers: Record<string, string>;
  onReset: () => void;
}

export default function QuizResults({ questions, answers, onReset }: Props) {
  const [selectedQuestion, setSelectedQuestion] = useState<QuizQuestion | null>(null);
  const [correctOpen, setCorrectOpen] = useState(false);
  const [incorrectOpen, setIncorrectOpen] = useState(false);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedQuestion(null);
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const score = questions.filter((q) => answers[q.id] === q.correctAnswer).length;
  const total = questions.length;
  const pct = Math.round((score / total) * 100);

  const correctQuestions = questions.filter((q) => answers[q.id] === q.correctAnswer);
  const incorrectQuestions = questions.filter((q) => answers[q.id] !== q.correctAnswer);

  function renderResultItem(q: QuizQuestion) {
    const selected = answers[q.id];
    const isCorrect = selected === q.correctAnswer;
    const selectedOption = q.options.find((o) => o.letter === selected);
    const correctOption = q.options.find((o) => o.letter === q.correctAnswer);
    const globalIdx = questions.indexOf(q);
    return (
      <li
        key={q.id}
        className={`${styles.resultItem} ${isCorrect ? styles.resultCorrect : styles.resultWrong}`}
      >
        <div className={styles.resultQuestion}>
          <span className={styles.resultNum}>Q{globalIdx + 1}.</span> {q.questionText}
        </div>
        <div className={styles.resultMeta}>
          <span className={isCorrect ? styles.iconCorrect : styles.iconWrong}>
            {isCorrect ? "✓" : "✗"}
          </span>
          <span>
            Your answer: <strong>{selected}</strong> - {selectedOption?.text}
          </span>
        </div>
        {!isCorrect && (
          <div className={styles.resultCorrectAnswer}>
            Correct: <strong>{q.correctAnswer}</strong> - {correctOption?.text}
          </div>
        )}
        <p className={styles.resultExplanation}>{q.explanation}</p>
      </li>
    );
  }

  return (
    <div className={styles.results}>
      <div className={styles.resultsTop}>
        <div className={styles.scoreBlock}>
          <div className={styles.scoreNumber}>{score}/{total}</div>
          <p className={styles.scoreLabel}>{pct}% correct</p>
        </div>

        <div className={styles.questionBoxGrid}>
          {questions.map((q, i) => {
            const isCorrect = answers[q.id] === q.correctAnswer;
            return (
              <button
                key={q.id}
                className={`${styles.questionBox} ${isCorrect ? styles.questionBoxCorrect : styles.questionBoxWrong}`}
                onClick={() => setSelectedQuestion(q)}
                aria-label={`Question ${i + 1}: ${isCorrect ? "correct" : "incorrect"}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.collapseSection}>
        <button
          className={`${styles.collapseHeader} ${styles.collapseHeaderWrong}`}
          onClick={() => setIncorrectOpen((v) => !v)}
        >
          <span>Incorrect ({total - score})</span>
          <span className={`${styles.chevron}${incorrectOpen ? " " + styles.chevronOpen : ""}`}>▸</span>
        </button>
        {incorrectOpen && (
          <ol className={styles.resultsList}>
            {incorrectQuestions.map((q) => renderResultItem(q))}
          </ol>
        )}
      </div>

      <div className={styles.collapseSection}>
        <button
          className={`${styles.collapseHeader} ${styles.collapseHeaderCorrect}`}
          onClick={() => setCorrectOpen((v) => !v)}
        >
          <span>Correct ({score})</span>
          <span className={`${styles.chevron}${correctOpen ? " " + styles.chevronOpen : ""}`}>▸</span>
        </button>
        {correctOpen && (
          <ol className={styles.resultsList}>
            {correctQuestions.map((q) => renderResultItem(q))}
          </ol>
        )}
      </div>

      <div className={styles.scoreActions}>
        <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={onReset}>
          Try Again
        </button>
        <Link href="/quiz" className={`${styles.btn} ${styles.btnSecondary}`}>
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
                <button className={styles.modalClose} onClick={() => setSelectedQuestion(null)}>x</button>
              </div>
              <p className={styles.detailQuestion}>{selectedQuestion.questionText}</p>
              <ul className={styles.detailOptions}>
                {selectedQuestion.options.map((o) => {
                  const isAnswer = o.letter === selectedQuestion.correctAnswer;
                  const isSelected = o.letter === userAnswer && !isAnswer;
                  const optClass = isAnswer
                    ? styles.detailOptionCorrect
                    : isSelected
                    ? styles.detailOptionWrong
                    : "";
                  return (
                    <li key={o.letter} className={`${styles.detailOption}${optClass ? " " + optClass : ""}`}>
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
