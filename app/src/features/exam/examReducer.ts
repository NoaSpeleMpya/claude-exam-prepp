const LETTERS = ["A", "B", "C", "D"] as const;

export const EXAM_DURATION_SECONDS = 120 * 60; // 120 minutes

export interface ExamState {
  currentIndex: number;
  answers: Record<string, string>;
  focusedLetter: string | null;
  timeLeft: number;
  timedOut: boolean;
  showResult: boolean;
}

export type ExamAction =
  | { type: "NAV_PREV" }
  | { type: "NAV_NEXT"; total: number }
  | { type: "NAV_TO"; index: number }
  | { type: "FOCUS_DOWN" }
  | { type: "FOCUS_UP" }
  | { type: "SELECT"; questionId: string; letter: string }
  | { type: "TICK" }
  | { type: "SUBMIT" }
  | { type: "TIMEOUT" };

export const initialExamState: ExamState = {
  currentIndex: 0,
  answers: {},
  focusedLetter: null,
  timeLeft: EXAM_DURATION_SECONDS,
  timedOut: false,
  showResult: false,
};

export function examReducer(state: ExamState, action: ExamAction): ExamState {
  switch (action.type) {
    case "NAV_PREV":
      if (state.currentIndex === 0) return state;
      return { ...state, currentIndex: state.currentIndex - 1, focusedLetter: null };

    case "NAV_NEXT":
      if (state.currentIndex >= action.total - 1) return state;
      return { ...state, currentIndex: state.currentIndex + 1, focusedLetter: null };

    case "NAV_TO":
      return { ...state, currentIndex: action.index, focusedLetter: null };

    case "FOCUS_DOWN": {
      const idx = state.focusedLetter
        ? LETTERS.indexOf(state.focusedLetter as (typeof LETTERS)[number])
        : -1;
      return { ...state, focusedLetter: LETTERS[(idx + 1) % LETTERS.length] };
    }

    case "FOCUS_UP": {
      const idx = state.focusedLetter
        ? LETTERS.indexOf(state.focusedLetter as (typeof LETTERS)[number])
        : 0;
      return { ...state, focusedLetter: LETTERS[(idx - 1 + LETTERS.length) % LETTERS.length] };
    }

    case "SELECT":
      return {
        ...state,
        answers: { ...state.answers, [action.questionId]: action.letter },
        focusedLetter: null,
      };

    case "TICK":
      if (state.timeLeft <= 0 || state.showResult) return state;
      return { ...state, timeLeft: state.timeLeft - 1 };

    case "TIMEOUT":
      return { ...state, timedOut: true, showResult: true };

    case "SUBMIT":
      return { ...state, showResult: true };
  }
}
