import Link from "next/link";
import styles from "./page.module.css";
import FlashcardsClient from "@/features/flashcards/FlashcardsClient";
import { getFlashcardsByScenario } from "@/lib/flashcards";
import { SCENARIOS, scenarioLabel } from "@/lib/topics";

const SCENARIO_DESCRIPTIONS: Record<string, string> = {
  "customer-support-agent":
    "Design and deploy a Claude-powered agent that handles real customer queries end-to-end.",
  "code-generation-claude-code":
    "Use Claude Code to generate, review, and iterate on production-quality code.",
  "multi-agent-research":
    "Orchestrate multiple specialised agents to research and synthesise complex topics.",
  "developer-productivity":
    "Integrate Claude into dev workflows to accelerate coding, reviews, and documentation.",
  "ci-cd-integration":
    "Embed Claude Code into CI/CD pipelines for automated testing, linting, and PR review.",
  "structured-data-extraction":
    "Extract, normalise, and validate structured data from unstructured text at scale.",
};

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string }>;
}) {
  const { scenario } = await searchParams;

  if (!scenario) {
    return (
      <div>
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.heading}>Flashcards</h1>
            <p className={styles.headerSub}>Choose a scenario to study with flip cards.</p>
          </div>
          <Link href="/" className={styles.back}>← Back</Link>
        </div>
        <div className={styles.grid}>
          {SCENARIOS.map((slug) => (
            <Link key={slug} href={`/flashcards?scenario=${slug}`} className={styles.card}>
              <span className={styles.cardTitle}>{scenarioLabel(slug)}</span>
              <span className={styles.cardDesc}>
                {SCENARIO_DESCRIPTIONS[slug] ?? "Study key concepts for this scenario."}
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const cards = getFlashcardsByScenario(scenario);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.heading}>
          Flashcards: <span className={styles.scenario}>{scenarioLabel(scenario)}</span>
        </h1>
        <Link href="/flashcards" className={styles.back}>← All Decks</Link>
      </div>
      <FlashcardsClient cards={cards} />
    </div>
  );
}
