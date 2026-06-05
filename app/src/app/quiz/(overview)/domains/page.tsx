import Link from "next/link";
import styles from "./page.module.css";
import { EXAM_DOMAINS } from "@/data/examGuide";
import { getQuestionsByDomain } from "@/lib/questions";

export default function DomainsPage() {
  return (
    <div className={styles.grid}>
      {EXAM_DOMAINS.map((domain) => {
        const count = getQuestionsByDomain(domain.number).length;
        return (
          <Link key={domain.number} href={`/quiz/domains/${domain.number}`} className={styles.card}>
            <span className={styles.cardLabel}>Domain {domain.number} &middot; {domain.weighting}% of exam</span>
            <span className={styles.cardTitle}>{domain.name}</span>
            <span className={styles.cardMeta}>{count} questions</span>
          </Link>
        );
      })}
    </div>
  );
}
