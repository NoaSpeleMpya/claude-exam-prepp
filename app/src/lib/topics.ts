export const SCENARIO_LABELS: Record<string, string> = {
  "customer-support-agent":      "Customer Support Agent",
  "code-generation-claude-code": "Code Generation with Claude Code",
  "multi-agent-research":        "Multi-Agent Research System",
  "developer-productivity":      "Developer Productivity",
  "ci-cd-integration":           "Claude Code for CI/CD",
  "structured-data-extraction":  "Structured Data Extraction",
};

export const SCENARIOS = Object.keys(SCENARIO_LABELS);

export function scenarioLabel(slug: string): string {
  return SCENARIO_LABELS[slug] ?? slug;
}
