import styles from "./QuestionCard.module.css";

interface Option {
  letter: "A" | "B" | "C" | "D";
  text: string;
}

interface QuestionCardProps {
  questionNumber: number;
  questionText: string;
  options: Option[];
  correctLetter?: string;
  selectedLetter?: string;
  focusedLetter?: string;
  onSelect?: (letter: string) => void;
}

export default function QuestionCard({
  questionNumber,
  questionText,
  options,
  correctLetter,
  selectedLetter,
  focusedLetter,
  onSelect,
}: QuestionCardProps) {
  return (
    <article className={styles.card}>
      <p className={styles.question}>
        <span className={styles.qnum}>Q{questionNumber}.</span> {questionText}
      </p>
      <ul className={styles.options}>
        {options.map(({ letter, text }) => {
          const isSelected = selectedLetter === letter;
          const isCorrect = correctLetter === letter;
          const showResult = !!correctLetter;
          const isFocused = focusedLetter === letter;

          return (
            <li
              key={letter}
              className={[
                styles.option,
                isFocused ? styles.focused : "",
                isSelected ? styles.selected : "",
                showResult && isCorrect ? styles.correct : "",
                showResult && isSelected && !isCorrect ? styles.wrong : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelect?.(letter)}
            >
              <span className={styles.letter}>{letter}</span>
              {text}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
