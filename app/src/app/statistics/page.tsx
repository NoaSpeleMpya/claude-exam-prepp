"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getAttempts,
  clearAttempts,
  EXAM_PASS_THRESHOLD,
  type AnyAttempt,
  type ScenarioAttempt,
  type ExamAttempt,
} from "@/lib/statistics";
import { SCENARIOS, scenarioLabel } from "@/lib/topics";
import { EXAM_DOMAINS } from "@/data/examGuide";
import styles from "./page.module.css";

interface DomainStat {
  correct: number;
  total: number;
}

function computeDomainStats(attempts: AnyAttempt[]): Record<number, DomainStat> {
  const stats: Record<number, DomainStat> = {};
  for (const a of attempts) {
    for (const r of a.questionResults ?? []) {
      if (!stats[r.domain]) stats[r.domain] = { correct: 0, total: 0 };
      stats[r.domain].total += 1;
      if (r.correct) stats[r.domain].correct += 1;
    }
  }
  return stats;
}

interface ScenarioStats {
  attempts: number;
  totalScore: number;
  totalQuestions: number;
  best: number;
}

function computeScenarioStats(attempts: ScenarioAttempt[]): Record<string, ScenarioStats> {
  const stats: Record<string, ScenarioStats> = {};
  for (const a of attempts) {
    if (!stats[a.scenario]) {
      stats[a.scenario] = { attempts: 0, totalScore: 0, totalQuestions: 0, best: 0 };
    }
    const t = stats[a.scenario];
    t.attempts += 1;
    t.totalScore += a.score;
    t.totalQuestions += a.total;
    const pct = Math.round((a.score / a.total) * 100);
    if (pct > t.best) t.best = pct;
  }
  return stats;
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}

function HistoryItem({ a }: { a: AnyAttempt }) {
  const pct = Math.round((a.score / a.total) * 100);
  const label =
    a.type === "scenario"
      ? scenarioLabel(a.scenario)
      : a.type === "domain"
      ? `Domain ${a.domain} Quiz`
      : `Practice Exam (${a.scaledScore})`;
  const detail =
    a.type === "exam"
      ? `${a.score}/${a.total} (${a.scaledScore >= EXAM_PASS_THRESHOLD ? "Pass" : "Fail"} ${a.scaledScore})`
      : `${a.score}/${a.total} (${pct}%)`;
  const badgeClass =
    a.type === "domain"
      ? styles.historyBadgeDomain
      : a.type === "scenario"
      ? styles.historyBadgeScenario
      : styles.historyBadgeExam;
  const badgeLabel =
    a.type === "domain" ? "Domain" : a.type === "scenario" ? "Scenario" : "Exam";
  return (
    <li className={styles.historyItem}>
      <span className={`${styles.historyBadge} ${badgeClass}`}>{badgeLabel}</span>
      <span className={styles.historyScenario}>{label}</span>
      <span className={styles.historyScore}>{detail}</span>
      <span className={styles.historyDate}>{formatDate(a.timestamp)}</span>
    </li>
  );
}

export default function StatisticsPage() {
  const [attempts, setAttempts] = useState<AnyAttempt[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setAttempts(getAttempts());
    setHydrated(true);
  }, []);

  function handleClear() {
    clearAttempts();
    setAttempts([]);
  }

  if (!hydrated) return null;

  const scenarioAttempts = attempts.filter((a): a is ScenarioAttempt => a.type === "scenario");
  const examAttempts = attempts.filter((a): a is ExamAttempt => a.type === "exam");
  const quizAttempts = attempts.filter((a) => a.type === "scenario" || a.type === "domain");

  const totalQuizzes = quizAttempts.length;
  const totalExams = examAttempts.length;
  const hasAny = attempts.length > 0;

  const totalCorrect = attempts.reduce((s, a) => s + a.score, 0);
  const totalAnswered = attempts.reduce((s, a) => s + a.total, 0);
  const overallPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null;
  const avgPct =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((s, a) => s + (a.score / a.total) * 100, 0) / attempts.length
        )
      : null;

  const domainStats = computeDomainStats(attempts);
  const scenarioStats = computeScenarioStats(scenarioAttempts);
  const allReversed = [...attempts].reverse();

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Statistics</h1>
          <p className={styles.subtitle}>Your quiz and exam performance over time</p>
        </div>
        <Link href="/" className={styles.back}>&larr; Back</Link>
      </div>

      {!hasAny ? (
        <p className={styles.empty}>
          No history yet. Complete a quiz or practice exam to start tracking your progress.
        </p>
      ) : (
        <>
          {/* Overall */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Overall</h2>
            <div className={styles.statCards}>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{totalQuizzes}</span>
                <span className={styles.statLabel}>Quizzes taken</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{totalExams}</span>
                <span className={styles.statLabel}>Practice exams taken</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{overallPct !== null ? `${overallPct}%` : "-"}</span>
                <span className={styles.statLabel}>Overall accuracy</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{avgPct !== null ? `${avgPct}%` : "-"}</span>
                <span className={styles.statLabel}>Avg score per attempt</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{totalCorrect}/{totalAnswered}</span>
                <span className={styles.statLabel}>Questions correct</span>
              </div>
            </div>
          </section>

          {/* Practice Exams */}
          {examAttempts.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Practice Exams</h2>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>Date</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Score</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Raw</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Result</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Time</th>
                    <th className={styles.th}>Scenarios</th>
                  </tr>
                </thead>
                <tbody>
                  {[...examAttempts].reverse().map((a, i) => {
                    const passed = a.scaledScore >= EXAM_PASS_THRESHOLD;
                    return (
                      <tr key={i} className={styles.tr}>
                        <td className={`${styles.td} ${styles.tdNoWrap}`}>{formatDate(a.timestamp)}</td>
                        <td className={`${styles.td} ${styles.tdNum}`}>
                          <strong>{a.scaledScore}</strong>
                        </td>
                        <td className={`${styles.td} ${styles.tdNum}`}>
                          {a.score}/{a.total}
                        </td>
                        <td className={`${styles.td} ${styles.tdNum}`}>
                          <span className={passed ? styles.badgePass : styles.badgeFail}>
                            {passed ? "Pass" : "Fail"}
                          </span>
                        </td>
                        <td className={`${styles.td} ${styles.tdNum}`}>{formatTime(a.timeUsed)}</td>
                        <td className={styles.td}>
                          <div className={styles.scenarioTags}>
                            {a.scenarios.map((s) => (
                              <span key={s} className={styles.scenarioTag}>{scenarioLabel(s)}</span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          {/* Per-domain */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>By Domain</h2>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Domain</th>
                  <th className={`${styles.th} ${styles.thNum}`}>Answered</th>
                  <th className={`${styles.th} ${styles.thNum}`}>Correct</th>
                  <th className={`${styles.th} ${styles.thNum}`}>Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {EXAM_DOMAINS.map((d) => {
                  const s = domainStats[d.number];
                  return (
                    <tr key={d.number} className={styles.tr}>
                      <td className={styles.td}>{d.number}. {d.name}</td>
                      <td className={`${styles.td} ${styles.tdNum}`}>{s ? s.total : "-"}</td>
                      <td className={`${styles.td} ${styles.tdNum}`}>{s ? s.correct : "-"}</td>
                      <td className={`${styles.td} ${styles.tdNum}`}>
                        {s ? `${Math.round((s.correct / s.total) * 100)}%` : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {/* Per-scenario */}
          {scenarioAttempts.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>By Scenario</h2>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>Scenario</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Attempts</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Avg %</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Best %</th>
                  </tr>
                </thead>
                <tbody>
                  {SCENARIOS.map((slug) => {
                    const s = scenarioStats[slug];
                    if (!s) {
                      return (
                        <tr key={slug} className={styles.tr}>
                          <td className={styles.td}>{scenarioLabel(slug)}</td>
                          <td className={`${styles.td} ${styles.tdNum}`}>-</td>
                          <td className={`${styles.td} ${styles.tdNum}`}>-</td>
                          <td className={`${styles.td} ${styles.tdNum}`}>-</td>
                        </tr>
                      );
                    }
                    const avg = Math.round((s.totalScore / s.totalQuestions) * 100);
                    return (
                      <tr key={slug} className={styles.tr}>
                        <td className={styles.td}>{scenarioLabel(slug)}</td>
                        <td className={`${styles.td} ${styles.tdNum}`}>{s.attempts}</td>
                        <td className={`${styles.td} ${styles.tdNum}`}>{avg}%</td>
                        <td className={`${styles.td} ${styles.tdNum}`}>{s.best}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          {/* Recent activity */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Recent Activity</h2>
            <div className={styles.historyScroll}>
              <ul className={styles.historyList}>
                {allReversed.map((a, i) => (
                  <HistoryItem key={i} a={a} />
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      <div className={styles.clearRow}>
        <button className={styles.btnClear} onClick={handleClear} disabled={!hasAny}>
          Clear All Statistics
        </button>
      </div>

    </div>
  );
}
