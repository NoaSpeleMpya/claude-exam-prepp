"use client";

import { useReducer } from "react";
import QuestionCard from "./QuestionCard";
import QuizResults from "./QuizResults";
import type { QuizQuestion } from "@/lib/questions";
import { saveAttempt, type ScenarioAttempt, type DomainAttempt } from "@/lib/statistics";
import { quizReducer, initialQuizState } from "./quizReducer";
import { useQuizKeyboard } from "./useQuizKeyboard";
import styles from "./QuizClient.module.css";

type AttemptMeta =
  | { type: "scenario"; scenario: string }
  | { type: "domain"; domain: number };

interface Props {
  questions: QuizQuestion[];
  attemptMeta: AttemptMeta;
}

export default function QuizClient({ questions, attemptMeta }: Props) {
  const [state, dispatch] = useReducer(quizReducer, initialQuizState);

  useQuizKeyboard({ active: !state.showResult, state, dispatch, questions });

  if (questions.length === 0) {
    return <p className={styles.empty}>No questions found.</p>;
  }

  if (state.showResult) {
    return (
      <QuizResults
        questions={questions}
        answers={state.answers}
        onReset={() => dispatch({ type: "RESET" })}
      />
    );
  }

  const currentQ = questions[state.currentIndex];
  const allAnswered = Object.keys(state.answers).length === questions.length;

  function handleSubmit() {
    const score = questions.filter((q) => state.answers[q.id] === q.correctAnswer).length;
    const questionResults = questions.map((q) => ({
      id: q.id,
      domain: q.domain,
      correct: state.answers[q.id] === q.correctAnswer,
    }));

    let attempt: ScenarioAttempt | DomainAttempt;
    if (attemptMeta.type === "scenario") {
      attempt = {
        type: "scenario",
        scenario: attemptMeta.scenario,
        score,
        total: questions.length,
        timestamp: Date.now(),
        questionResults,
      };
    } else {
      attempt = {
        type: "domain",
        domain: attemptMeta.domain,
        score,
        total: questions.length,
        timestamp: Date.now(),
        questionResults,
      };
    }

    saveAttempt(attempt);
    dispatch({ type: "SUBMIT" });
  }

  return (
    <div>
      {state.showHelp && (
        <div className={styles.modalOverlay} onClick={() => dispatch({ type: "CLOSE_HELP" })}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>Keyboard Shortcuts</span>
              <button className={styles.modalClose} onClick={() => dispatch({ type: "CLOSE_HELP" })}>&#x2715;</button>
            </div>
            <p className={styles.modalDesc}>
              Navigate freely between questions and change your answers at any time before
              submitting. Results and explanations are shown at the end after all questions
              are answered.
            </p>
            <ul className={styles.shortcutList}>
              <li><kbd>&#8592;</kbd><kbd>&#8594;</kbd><span>Previous / Next question</span></li>
              <li><kbd>&#8593;</kbd><kbd>&#8595;</kbd><span>Move between answer options</span></li>
              <li><kbd>Enter</kbd><span>Select focused option</span></li>
            </ul>
          </div>
        </div>
      )}

      <div className={styles.quizHeader}>
        <div className={styles.questionDots}>
          {questions.map((q, i) => (
            <button
              key={q.id}
              className={`${styles.questionDot}${state.answers[q.id] ? " " + styles.questionDotAnswered : ""}${i === state.currentIndex ? " " + styles.questionDotCurrent : ""}`}
              onClick={() => dispatch({ type: "NAV_TO", index: i })}
              aria-label={`Question ${i + 1}${state.answers[q.id] ? " answered" : ""}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <button
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={handleSubmit}
          disabled={!allAnswered}
        >
          Submit Quiz
        </button>
        <button
          className={styles.infoBtn}
          onClick={() => dispatch({ type: "TOGGLE_HELP" })}
          aria-label="Keyboard shortcuts"
        >
          ?
        </button>
      </div>

      <QuestionCard
        questionNumber={state.currentIndex + 1}
        questionText={currentQ.questionText}
        options={currentQ.options}
        selectedLetter={state.answers[currentQ.id]}
        focusedLetter={state.focusedLetter ?? undefined}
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
