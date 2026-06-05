import Link from "next/link";
import styles from "./page.module.css";
import { EXAM_STRUCTURE } from "@/data/examGuide";

export default function ExamOverviewPage() {
  return (
    <div className={styles.examCard}>
      <Link href="/quiz/practice" className={styles.startBtn}>
        Start Practice Exam
      </Link>

      <hr className={styles.divider} />

      <div className={styles.infoGrid}>
        {EXAM_STRUCTURE.map((item) => (
          <div key={item.label} className={styles.infoItem}>
            <span className={styles.infoLabel}>{item.label}</span>
            <span className={styles.infoValue}>{item.value}</span>
            <span className={styles.infoDetail}>{item.detail}</span>
          </div>
        ))}
      </div>

      <hr className={styles.divider} />

      <p className={styles.description}>
        This practice exam simulates the real Claude Certified Architect -- Foundations exam.
        4 scenarios are randomly selected each sitting. Answers can be changed at any time
        before submitting. Unanswered questions are marked incorrect. A scaled score
        between 100 and 1,000 is shown at the end -- you need 720 to pass.
      </p>
    </div>
  );
}
