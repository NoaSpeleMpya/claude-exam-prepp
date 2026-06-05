import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "./page.module.css";
import QuizClient from "@/features/quiz/QuizClient";
import { getQuestionsByDomain } from "@/lib/questions";
import { EXAM_DOMAINS } from "@/data/examGuide";

const DOMAIN_NUMBERS = EXAM_DOMAINS.map((d) => d.number);

export function generateStaticParams() {
  return DOMAIN_NUMBERS.map((domain) => ({ domain: String(domain) }));
}

export default async function DomainQuizPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain: domainStr } = await params;
  const domainNumber = Number(domainStr);

  if (!DOMAIN_NUMBERS.includes(domainNumber)) {
    notFound();
  }

  const domainInfo = EXAM_DOMAINS.find((d) => d.number === domainNumber)!;
  const questions = getQuestionsByDomain(domainNumber);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.heading}>
          Domain {domainNumber}:{" "}
          <span className={styles.domainLabel}>{domainInfo.name}</span>
        </h1>
        <Link href="/quiz/domains" className={styles.back}>
          &larr; All Domains
        </Link>
      </div>
      <QuizClient
        questions={questions}
        attemptMeta={{ type: "domain", domain: domainNumber }}
      />
    </div>
  );
}
