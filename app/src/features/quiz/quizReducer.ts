const LETTERS = ["A", "B", "C", "D"] as const;

export interface QuizState {
  currentIndex: number;
  answers: Record<string, string>;
  focusedLetter: string | null;
  showHelp: boolean;
  showResult: boolean;
}

export type QuizAction =
  | { type: "NAV_PREV" }
  | { type: "NAV_NEXT"; total: number }
  | { type: "NAV_TO"; index: number }
  | { type: "FOCUS_DOWN" }
  | { type: "FOCUS_UP" }
  | { type: "SELECT"; questionId: string; letter: string }
  | { type: "TOGGLE_HELP" }
  | { type: "CLOSE_HELP" }
  | { type: "SUBMIT" }
  | { type: "RESET" };

export const initialQuizState: QuizState = {
  currentIndex: 0,
  answers: {},
  focusedLetter: null,
  showHelp: false,
  showResult: false,
};

export function quizReducer(state: QuizState, action: QuizAction): QuizState {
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

    case "TOGGLE_HELP":
      return { ...state, showHelp: !state.showHelp };

    case "CLOSE_HELP":
      return { ...state, showHelp: false };

    case "SUBMIT":
      return { ...state, showResult: true };

    case "RESET":
      return initialQuizState;
  }
}
