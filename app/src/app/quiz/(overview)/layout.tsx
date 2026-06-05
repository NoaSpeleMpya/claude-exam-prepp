import Link from "next/link";
import QuizTabs from "./QuizTabs";
import styles from "./layout.module.css";

export default function QuizOverviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>Quizzes</h1>
          <p className={styles.headerSub}>Practice by scenario, domain, or take a timed practice exam.</p>
        </div>
        <Link href="/" className={styles.back}>&larr; Back</Link>
      </div>

      <QuizTabs />

      {children}
    </div>
  );
}
