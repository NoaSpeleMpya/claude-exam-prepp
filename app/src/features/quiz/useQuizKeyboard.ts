"use client";

import { useEffect } from "react";
import type { QuizQuestion } from "@/lib/questions";
import type { QuizState, QuizAction } from "./quizReducer";

interface Opts {
  active: boolean;
  state: QuizState;
  dispatch: React.Dispatch<QuizAction>;
  questions: QuizQuestion[];
}

export function useQuizKeyboard({ active, state, dispatch, questions }: Opts) {
  useEffect(() => {
    if (!active) return;

    function handler(e: KeyboardEvent) {
      if (e.key === "Escape") { dispatch({ type: "CLOSE_HELP" }); return; }
      if (e.key === "?") { dispatch({ type: "TOGGLE_HELP" }); return; }
      if (state.showHelp) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        dispatch({ type: "NAV_PREV" });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        dispatch({ type: "NAV_NEXT", total: questions.length });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        dispatch({ type: "FOCUS_DOWN" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        dispatch({ type: "FOCUS_UP" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (state.focusedLetter) {
          const currentQ = questions[state.currentIndex];
          dispatch({ type: "SELECT", questionId: currentQ.id, letter: state.focusedLetter });
        }
      }
    }

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [active, state, dispatch, questions]);
}
