import Link from "next/link";
import styles from "./page.module.css";
import { EXAM_DOMAINS, EXAM_SCENARIOS, EXAM_STRUCTURE, EXAM_TIPS, COVERAGE_GAPS } from "@/data/examGuide";

// --- Section components -------------------------------------------------------

function ExamStructure() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Exam Structure</h2>
      <div className={styles.examStructureGrid}>
        {EXAM_STRUCTURE.map(({ label, value, detail }) => (
          <div key={label} className={styles.examStructureCard}>
            <h3 className={styles.cardLabel}>{label}</h3>
            <p className={styles.cardValue}>{value}</p>
            <p className={styles.cardDetail}>{detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CandidateProfile() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Candidate Profile</h2>
      <div className={styles.profileCard}>
        <p className={styles.profileDescription}>
          The Claude Certified Architect - Foundations exam is designed for solution architects
          with 6+ months of hands-on experience building with Claude API, the Claude Agent SDK,
          and MCP integrations. You should be familiar with agentic design patterns, tool use,
          and production deployment considerations. This certification validates that you can
          design scalable, reliable systems that leverage Claude's capabilities for real-world
          problem-solving.
        </p>
        <h3 className={styles.prerequisitesTitle}>Prerequisites</h3>
        <ul className={styles.prerequisitesItems}>
          <li>Familiarity with Python or TypeScript API development</li>
          <li>Basic understanding of LLM concepts and prompt design</li>
          <li>Hands-on experience with Claude API (via SDK or REST)</li>
          <li>Exposure to agent-based system design or orchestration frameworks</li>
          <li>Understanding of error handling, fallback patterns, and human-in-the-loop workflows</li>
        </ul>
      </div>
    </section>
  );
}

function ExamScenarios() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>6 Exam Scenarios</h2>
      <p className={styles.sectionDescription}>
        All 6 scenarios are in scope. Each exam sitting randomly selects 4 of the 6, so
        candidates must prepare for every scenario thoroughly. The app question bank contains
        15 questions per scenario (90 total) for practice; the actual exam contains 60 questions
        drawn from 4 scenarios.
      </p>
      <ul className={styles.scenarioList}>
        {EXAM_SCENARIOS.map(({ slug, label, domains, summary }) => (
          <li key={slug}>
            <Link href={`/quiz/${slug}`} className={styles.scenarioItem}>
              <span className={styles.scenarioLabel}>{label}</span>
              <span className={styles.scenarioDomains}>{domains}</span>
              <span className={styles.scenarioSummary}>{summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ExamDomains() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>5 Exam Domains</h2>
      <p className={styles.sectionDescription}>
        Domain weightings sum to 100%. Study time should be allocated proportionally, with
        Domain 1 receiving the most attention at 27%.
      </p>
      <div className={styles.domainsList}>
        {EXAM_DOMAINS.map(({ number, name, description, keyConcepts, weighting }) => (
          <div key={number} className={styles.domainCard}>
            <div className={styles.domainHeader}>
              <h3 className={styles.domainTitle}>
                <span className={styles.domainNumber}>Domain {number}</span>
                {name}
              </h3>
              <span className={styles.domainWeighting}>{weighting}% weighting</span>
            </div>
            <p className={styles.domainDescription}>{description}</p>
            <h4 className={styles.conceptsTitle}>Key Concepts</h4>
            <ul className={styles.conceptsList}>
              {keyConcepts.map((concept, i) => (
                <li key={i} className={styles.conceptItem}>
                  {concept}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function ExamTips() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Key Tips for Success</h2>
      <ul className={styles.tipList}>
        {EXAM_TIPS.map((tip, i) => (
          <li key={i} className={styles.tipItem}>
            {tip}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CoverageGaps() {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>App Coverage Gaps - Topics Not Yet Tested</h2>
      <div className={styles.gapsCallout}>
        <p className={styles.gapsPreamble}>{COVERAGE_GAPS.preamble}</p>
        <ul className={styles.gapsList}>
          {COVERAGE_GAPS.gaps.map(({ area, detail }) => (
            <li key={area} className={styles.gapsItem}>
              <span className={styles.gapsArea}>{area}</span>
              <span className={styles.gapsDetail}>{detail}</span>
            </li>
          ))}
        </ul>
        <p className={styles.gapsNote}>{COVERAGE_GAPS.note}</p>
      </div>
    </section>
  );
}

// --- Page --------------------------------------------------------------------

export default function SummaryPage() {
  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Claude Certified Architect Overview</h1>
          <p className={styles.subtitle}>Exam Guide & Study Resources</p>
        </div>
        <Link href="/" className={styles.back}>← Back</Link>
      </div>

      <section className={styles.section}>
        <p className={styles.intro}>
          Prepare for the Claude Certified Architect - Foundations Certification with a
          comprehensive exam guide covering 5 domains across 6 hands-on scenarios. This exam
          validates your ability to design and implement agentic systems using the Claude Agent
          SDK, MCP integration, prompt engineering, and production reliability patterns. The
          60-question assessment (drawn from 4 of 6 possible scenarios per sitting) covers
          agentic architecture, tool design, Claude Code workflows, structured output, and
          context management. All 6 scenarios are in scope and candidates must prepare for
          every one.
        </p>
      </section>

      <ExamStructure />
      <CandidateProfile />
      <ExamScenarios />
      <ExamDomains />
      <ExamTips />
      <CoverageGaps />

      <section className={styles.cta}>
        <Link href="/quiz" className={styles.ctaLink}>Start Quizzes -&gt;</Link>
        <Link href="/flashcards" className={styles.ctaLink}>Study Flashcards -&gt;</Link>
      </section>
    </div>
  );
}
