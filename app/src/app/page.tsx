import Link from "next/link";
import styles from "./page.module.css";

const SECTIONS = [
  {
    href: "/summary",
    label: "Course Overview",
    description: "What the Claude Certified Architect exam covers and how to prepare.",
    icon: "📋",
  },
  {
    href: "/quiz",
    label: "Quizzes",
    description: "Test your knowledge with multiple-choice questions across 6 exam scenarios.",
    icon: "🧠",
  },
  {
    href: "/flashcards",
    label: "Flashcards",
    description: "Review key concepts with flip cards you can mark as known or to revisit.",
    icon: "🃏",
  },
  {
    href: "/statistics",
    label: "Statistics",
    description: "Track your accuracy and progress across all quiz attempts.",
    icon: "📊",
  },
];

export default function HomePage() {
  return (
    <div>
      <header className={styles.hero}>
        <h1 className={styles.title}>Claude Certified Architect Certification Exam Prep</h1>
        <p className={styles.subtitle}>Claude Certified Architect - Foundations</p>
        <p className={styles.description}>
          An interactive study tool for the Claude Certified Architect certification. Practice with
          quizzes and flashcards covering prompt caching, tool use, multi-agent orchestration,
          context management, safety, and model selection.
        </p>
      </header>

      <div className={styles.grid}>
        {SECTIONS.map(({ href, label, description, icon }) => (
          <Link key={href} href={href} className={styles.card}>
            <div className={styles.cardHeader}>
              <span className={styles.cardIcon}>{icon}</span>
              <span className={styles.cardLabel}>{label}</span>
              <span className={styles.cardArrow}>→</span>
            </div>
            <span className={styles.cardDescription}>{description}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
