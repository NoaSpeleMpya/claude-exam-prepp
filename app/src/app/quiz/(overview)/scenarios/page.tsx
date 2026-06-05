import Link from "next/link";
import styles from "./page.module.css";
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

export default function ScenariosPage() {
  return (
    <div className={styles.grid}>
      {SCENARIOS.map((slug) => (
        <Link key={slug} href={`/quiz/scenarios/${slug}`} className={styles.card}>
          <span className={styles.cardTitle}>{scenarioLabel(slug)}</span>
          <span className={styles.cardDesc}>
            {SCENARIO_DESCRIPTIONS[slug] ?? "Test your knowledge on this scenario."}
          </span>
        </Link>
      ))}
    </div>
  );
}
