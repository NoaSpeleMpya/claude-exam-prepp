"use client";

import { useReducer, useEffect, useRef } from "react";
import QuestionCard from "@/features/quiz/QuestionCard";
import ExamResults from "./ExamResults";
import type { QuizQuestion } from "@/lib/questions";
import { scenarioLabel } from "@/lib/topics";
import { saveAttempt, computeScaledScore } from "@/lib/statistics";
import { examReducer, initialExamState, EXAM_DURATION_SECONDS } from "./examReducer";
import styles from "./ExamClient.module.css";

interface Props {
  allQuestions: QuizQuestion[];
  scenarios: string[];
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function ExamClient({ allQuestions, scenarios }: Props) {
  const [state, dispatch] = useReducer(examReducer, initialExamState);
  const startTimeRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);
  const timeUsedRef = useRef<number>(0);

  // Keep questions in the same order as scenarios so dot offsets align with currentIndex
  const questions = scenarios.flatMap((slug) =>
    allQuestions.filter((q) => q.scenario === slug)
  );

  useEffect(() => {
    const interval = setInterval(() => {
      dispatch({ type: "TICK" });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-submit when time runs out
  useEffect(() => {
    if (state.timeLeft <= 0 && !submittedRef.current) {
      submittedRef.current = true;
      handleSubmit(true);
    }
  });

  if (questions.length === 0) {
    return <p className={styles.empty}>No questions found for the selected scenarios.</p>;
  }

  function handleSubmit(timedOut = false) {
    const timeUsed = Math.min(
      EXAM_DURATION_SECONDS,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    timeUsedRef.current = timeUsed;
    const score = questions.filter((q) => state.answers[q.id] === q.correctAnswer).length;
    const scaledScore = computeScaledScore(score, questions.length);

    saveAttempt({
      type: "exam",
      scenarios: scenarios,
      score,
      total: questions.length,
      scaledScore,
      timeUsed,
      timestamp: Date.now(),
      questionResults: questions.map((q) => ({
        id: q.id,
        domain: q.domain,
        correct: state.answers[q.id] === q.correctAnswer,
      })),
    });

    if (timedOut) {
      dispatch({ type: "TIMEOUT" });
    } else {
      dispatch({ type: "SUBMIT" });
    }
  }

  if (state.showResult) {
    return (
      <ExamResults
        questions={questions}
        answers={state.answers}
        scenarios={scenarios}
        timeUsed={timeUsedRef.current}
        timedOut={state.timedOut}
        onRetake={() => {
          submittedRef.current = false;
          startTimeRef.current = Date.now();
          window.location.reload();
        }}
      />
    );
  }

  const currentQ = questions[state.currentIndex];
  const allAnswered = Object.keys(state.answers).length === questions.length;
  const isWarning = state.timeLeft <= 10 * 60;

  // Build scenario groups with cumulative offsets
  let offset = 0;
  const scenarioGroups = scenarios.map((slug) => {
    const qs = questions.filter((q) => q.scenario === slug);
    const group = { slug, qs, offset };
    offset += qs.length;
    return group;
  });

  return (
    <div>
      <div className={styles.quizHeader}>
        <div className={styles.scenarioGroups}>
          {scenarioGroups.map((group) => (
            <div key={group.slug} className={styles.scenarioGroup}>
              <span className={styles.scenarioLabel}>{scenarioLabel(group.slug)}</span>
              <div className={styles.scenarioDots}>
                {group.qs.map((q, i) => {
                  const globalIdx = group.offset + i;
                  return (
                    <button
                      key={q.id}
                      className={`${styles.questionDot}${state.answers[q.id] ? " " + styles.questionDotAnswered : ""}${globalIdx === state.currentIndex ? " " + styles.questionDotCurrent : ""}`}
                      onClick={() => dispatch({ type: "NAV_TO", index: globalIdx })}
                      aria-label={`Question ${globalIdx + 1}${state.answers[q.id] ? " answered" : ""}`}
                    >
                      {globalIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className={styles.submitCol}>
          <button
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={() => handleSubmit(false)}
            disabled={!allAnswered}
          >
            Submit Exam
          </button>
          <span className={`${styles.timerCompact}${isWarning ? " " + styles.timerCompactWarning : ""}`}>
            {formatTime(state.timeLeft)}
          </span>
        </div>
      </div>

      <QuestionCard
        questionNumber={state.currentIndex + 1}
        questionText={currentQ.questionText}
        options={currentQ.options}
        selectedLetter={state.answers[currentQ.id]}
        focusedLetter={undefined}
        onSelect={(letter) => dispatch({ type: "SELECT", questionId: currentQ.id, letter })}
      />

      <div className={styles.navRow}>
        <button
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => dispatch({ type: "NAV_PREV" })}
          disabled={state.currentIndex === 0}
        >
          &#8592; Prev
        </button>
        <span className={styles.navCounter}>
          {state.currentIndex + 1} / {questions.length}
        </span>
        <button
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={() => dispatch({ type: "NAV_NEXT", total: questions.length })}
          disabled={state.currentIndex === questions.length - 1}
        >
          Next &#8594;
        </button>
      </div>
    </div>
  );
}
