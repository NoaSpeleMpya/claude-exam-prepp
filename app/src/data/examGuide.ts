export const EXAM_SCENARIOS = [
  {
    slug: "customer-support-agent",
    label: "Scenario 1 - Customer Support Resolution Agent",
    domains: "Domain 1 - Domain 2 - Domain 5",
    summary:
      "You are building a customer support resolution agent using the Claude Agent SDK to handle high-ambiguity requests such as returns, billing disputes, and account issues. The agent accesses backend systems through custom MCP tools (get_customer, lookup_order, process_refund, escalate_to_human). The target is 80%+ first-contact resolution with sound escalation judgment.",
  },
  {
    slug: "code-generation-claude-code",
    label: "Scenario 2 - Code Generation with Claude Code",
    domains: "Domain 3 - Domain 5",
    summary:
      "You are using Claude Code to accelerate software development tasks including code generation, refactoring, debugging, and documentation. The scenario covers integrating Claude Code into a development workflow with custom slash commands and CLAUDE.md configurations. You must also decide when to use plan mode versus direct execution.",
  },
  {
    slug: "multi-agent-research",
    label: "Scenario 3 - Multi-Agent Research System",
    domains: "Domain 1 - Domain 2 - Domain 5",
    summary:
      "You are building a multi-agent research system using the Claude Agent SDK where a coordinator agent delegates to specialized subagents for web search, document analysis, synthesis, and report generation. The system must produce comprehensive, cited reports on arbitrary topics. Key challenges include task decomposition, context passing, error propagation, and provenance tracking across agents.",
  },
  {
    slug: "developer-productivity",
    label: "Scenario 4 - Developer Productivity with Claude",
    domains: "Domain 2 - Domain 3 - Domain 1",
    summary:
      "You are building developer productivity tools using the Claude Agent SDK to help engineers explore unfamiliar codebases, understand legacy systems, generate boilerplate, and automate repetitive tasks. The agent uses built-in tools (Read, Write, Bash, Grep, Glob) and integrates with MCP servers. The scenario tests effective tool selection, MCP integration, and agentic workflow design.",
  },
  {
    slug: "ci-cd-integration",
    label: "Scenario 5 - Claude Code for Continuous Integration",
    domains: "Domain 3 - Domain 4",
    summary:
      "You are integrating Claude Code into a CI/CD pipeline to run automated code reviews, generate test cases, and provide pull request feedback. The scenario requires designing prompts that produce actionable, structured findings while minimizing false positives. Topics include non-interactive CLI flags, structured output schemas, multi-pass review architecture, and batch vs. real-time API selection.",
  },
  {
    slug: "structured-data-extraction",
    label: "Scenario 6 - Structured Data Extraction",
    domains: "Domain 4 - Domain 5",
    summary:
      "You are building a structured data extraction system using Claude that processes unstructured documents, validates output against JSON schemas, and integrates with downstream systems. The scenario covers tool_use with JSON schemas, few-shot prompting for varied document formats, validation-retry loops, human review routing, and batch processing strategies. The system must handle edge cases gracefully and maintain high accuracy.",
  },
];

export const EXAM_DOMAINS = [
  {
    number: 1,
    name: "Agentic Architecture & Orchestration",
    description:
      "Covers the design and implementation of agentic loops, multi-agent coordinator-subagent systems, and complex workflow patterns using the Claude Agent SDK. Candidates must understand stop_reason-based control flow, explicit context passing between agents, programmatic enforcement of business rules via hooks, and task decomposition strategies for both fixed and adaptive pipelines. Session management including resumption and forking is also tested.",
    keyConcepts: [
      "Agentic loop lifecycle - stop_reason 'tool_use' vs 'end_turn' control flow, with tool results appended to conversation history each iteration",
      "Hub-and-spoke coordinator-subagent architecture where subagents have isolated context and must receive all needed information explicitly via the Task tool",
      "Task tool for spawning subagents with allowedTools configuration to restrict each subagent to only role-relevant tools",
      "PostToolUse hooks and tool-call interception for deterministic workflow enforcement (e.g., blocking refunds above a threshold) - programmatic hooks have 0% failure rate vs prompt-based guidance",
      "Prompt chaining for linear fixed-step workflows vs dynamic adaptive task decomposition for open-ended research-style tasks",
      "Session resumption with --resume for named session continuation and fork_session for creating independent divergent branches from a shared baseline",
    ],
    weighting: 27,
  },
  {
    number: 2,
    name: "Tool Design & MCP Integration",
    description:
      "Covers the design of effective MCP tool interfaces, structured error responses, scoped tool distribution across agents, and integration of MCP servers into Claude Code and agent workflows. Candidates must understand how tool descriptions drive LLM tool selection, how to prevent ambiguity and misrouting, and when to use built-in tools such as Read, Write, Edit, Bash, Grep, and Glob. MCP server scoping via .mcp.json and ~/.claude.json is also tested.",
    keyConcepts: [
      "Tool description quality is the primary driver of LLM tool selection reliability - ambiguous or overlapping descriptions cause misrouting and must include input formats, example queries, edge cases, and explicit boundaries",
      "Structured MCP error responses with isError flag, errorCategory (transient/validation/permission), and isRetryable boolean to enable intelligent agent recovery decisions",
      "Scoped tool access - restricting each subagent to only 4-5 role-relevant tools prevents decision complexity and cross-specialization misuse",
      "tool_choice options - 'auto' for normal selection, 'any' to force some tool call, and named-tool forcing for guaranteed schema-compliant output",
      "MCP server scoping - project-level .mcp.json for shared team tooling with environment variable expansion for secrets, vs user-level ~/.claude.json for personal or experimental servers",
      "Built-in tool selection - Grep for content search across files, Glob for file-path pattern matching, Edit for targeted modifications with unique anchor text, Read+Write as fallback when Edit anchor is non-unique",
    ],
    weighting: 18,
  },
  {
    number: 3,
    name: "Claude Code Configuration & Workflows",
    description:
      "Covers configuring Claude Code for team workflows through CLAUDE.md hierarchy, path-specific rule files, custom slash commands, and Agent Skills. Candidates must understand the user/project/directory configuration hierarchy, the @import syntax, .claude/rules/ glob-pattern scoping, and SKILL.md frontmatter options such as context: fork and allowed-tools. CI/CD integration with the -p flag and structured output CLI options is also tested.",
    keyConcepts: [
      "CLAUDE.md configuration hierarchy - user-level (~/.claude/CLAUDE.md) is not version-controlled and not shared with teammates; project-level (.claude/CLAUDE.md or root CLAUDE.md) is committed and shared; directory-level files scope rules to subdirectories",
      ".claude/rules/ files with YAML frontmatter glob patterns (e.g., paths: ['**/*.test.tsx']) load only when editing matching files - preferred over subdirectory CLAUDE.md for cross-directory conventions",
      "Custom slash commands in .claude/commands/ for project-scoped commands vs ~/.claude/commands/ for user-scoped personal commands",
      "SKILL.md frontmatter options - context: fork for isolated sub-agent context, allowed-tools to restrict tool access, argument-hint for user-facing documentation",
      "Plan mode for complex tasks with architectural implications, multiple valid approaches, or large-scale multi-file changes; direct execution for well-scoped single-file changes with a clear stack trace",
      "CI/CD integration with the -p (--print) flag for non-interactive mode, --output-format json with --json-schema for machine-parseable structured findings; use a separate review session for self-review",
    ],
    weighting: 20,
  },
  {
    number: 4,
    name: "Prompt Engineering & Structured Output",
    description:
      "Covers techniques for producing reliable, precisely formatted output from Claude, including explicit criteria design, few-shot prompting, and enforcing structured output via tool_use with JSON schemas. Candidates must understand how to design schemas with optional and nullable fields to prevent hallucination, implement validation-retry feedback loops, choose between the synchronous API and the Message Batches API based on latency requirements, and design multi-pass and multi-instance review architectures.",
    keyConcepts: [
      "Explicit categorical criteria in prompts (e.g., 'flag only when claimed behavior contradicts actual code') outperform vague confidence-based instructions ('be conservative') for false-positive reduction",
      "Few-shot examples (2-4 targeted examples) are the most effective technique for consistent output format and correct ambiguous-case handling when detailed instructions alone are insufficient",
      "tool_use with JSON schemas is the most reliable mechanism for schema-compliant structured output - strict schemas eliminate syntax errors but do not prevent semantic errors, which require a separate validation step",
      "Nullable and optional schema fields prevent the model from fabricating absent values - use null rather than forcing a placeholder string",
      "Message Batches API - 50% cost savings with up to a 24-hour processing window and no guaranteed latency SLA; appropriate for overnight batch workloads, never for blocking pre-merge CI checks; supports custom_id for result correlation but does not support multi-turn tool calling",
      "Multi-instance review - independent Claude instances acting as generator and reviewer produce higher quality findings than self-review from a single session",
    ],
    weighting: 20,
  },
  {
    number: 5,
    name: "Context Management & Reliability",
    description:
      "Covers strategies for preserving critical information across long interactions, multi-agent handoffs, and large codebase exploration. Candidates must understand the 'lost in the middle' effect, progressive summarization risks, structured fact extraction into persistent context layers, and error propagation patterns across multi-agent systems. Human review workflow design with confidence calibration, stratified sampling, and information provenance tracking are also tested.",
    keyConcepts: [
      "Persistent 'case facts' blocks - extract transactional facts (amounts, dates, order IDs, statuses) into a block included in each prompt outside summarized history; trim verbose tool outputs to only relevant fields",
      "'Lost in the middle' effect - models reliably process start and end of long inputs but may drop middle content; place key summaries at the start and end of long inputs and use explicit section headers",
      "Structured error propagation from subagents to coordinators must include failure type, attempted query, partial results, and alternative approaches; silently returning empty results as success is a critical anti-pattern",
      "Scratchpad files and /compact for managing context degradation in extended sessions; subagent delegation for verbose discovery phases to avoid polluting coordinator context",
      "Escalation triggers - explicit customer requests, policy gaps, and inability to make progress after a defined number of retries",
      "Claim-source mappings and coverage-gap annotations for information provenance in multi-source synthesis; aggregate accuracy metrics can mask poor performance on specific document types or fields",
    ],
    weighting: 15,
  },
];

export const EXAM_STRUCTURE = [
  { label: "Total Questions", value: "60", detail: "Multiple choice, 1 correct + 3 distractors each" },
  { label: "Passing Score", value: "720", detail: "Scaled score on a 100-1,000 point scale" },
  { label: "Domains", value: "5", detail: "Architecture, tools, code workflows, structured output, reliability" },
  { label: "Scenarios", value: "6 total / 4 per sitting", detail: "4 randomly selected per sitting - prepare for all 6" },
  { label: "Unanswered Questions", value: "Scored Incorrect", detail: "No penalty distinction between wrong and blank" },
  { label: "Review Capability", value: "Yes", detail: "Change answers before final submission" },
];

export const EXAM_TIPS = [
  "Domain weightings: Domain 1 is the heaviest at 27%, followed by Domains 3 and 4 at 20% each, Domain 2 at 18%, and Domain 5 at 15%. Allocate study time accordingly.",
  "Passing requires a scaled score of 720 on a 100-1,000 scale. There is no fixed raw-question threshold - the scaled scoring equates difficulty across exam forms.",
  "All 6 scenarios are in scope. Each sitting randomly selects 4 of the 6, so prepare thoroughly for every scenario.",
  "Programmatic enforcement via hooks or prerequisite gates is required for deterministic workflow ordering - prompt-based guidance alone has a non-zero failure rate.",
  "MCP tool descriptions are the primary selection mechanism. Ambiguous or overlapping descriptions cause misrouting; include input format, example queries, edge cases, and explicit boundaries in every tool description.",
  "Use tool_use with a JSON schema for structured output. Strict schemas eliminate syntax errors but do not prevent semantic errors, which require a separate validation step.",
  "The Message Batches API provides 50% cost savings but carries up to a 24-hour processing window with no latency SLA. Never use it for blocking pre-merge CI checks.",
  "The 'lost in the middle' effect: models reliably process start and end of long inputs but may drop middle content. Place key facts at the beginning and use explicit section headers.",
  "CLAUDE.md at the user level (~/.claude/CLAUDE.md) is not version-controlled and not shared with teammates. Only project-level and directory-level CLAUDE.md files are committed to source control.",
  "Subagents have isolated context and must receive all needed information explicitly in their prompts via the Task tool - they cannot access coordinator state implicitly.",
  "Structured error propagation from subagents must include failure type, attempted query, partial results, and suggested alternatives. Silently returning empty results as success is a critical anti-pattern.",
  "tool_choice 'any' forces some tool call; named-tool forcing guarantees a specific tool is called and is the most reliable way to get schema-compliant structured output.",
  "Out-of-scope topics based on current question coverage (do NOT study these for the current question set): fine-tuning, computer use, vision/image analysis, the streaming API, OAuth, and cloud provider configurations.",
];

export const COVERAGE_GAPS = {
  preamble:
    "The following topic areas are not represented in the current question bank. They may appear on the actual exam. If you want full coverage, supplement your practice with the official Anthropic documentation for these areas.",
  gaps: [
    {
      area: "Foundational API basics",
      detail:
        "Authentication, rate limits, model selection tradeoffs, and token budgeting are not covered by any current scenario.",
    },
    {
      area: "Prompt caching",
      detail:
        "Cache control configuration and cache_control block placement on large system prompts have no dedicated practice questions.",
    },
    {
      area: "Extended thinking",
      detail:
        "Setup, budget_tokens configuration, and use cases for extended thinking mode are absent from the question bank.",
    },
    {
      area: "Vision and multimodal inputs",
      detail:
        "Image-in-prompt patterns, base64 encoding, and document vision inputs are not tested in any current scenario.",
    },
    {
      area: "Claude safety and constitutional AI principles",
      detail:
        "Responsible AI, harm avoidance, and model safety guidelines are not represented in the current question set.",
    },
    {
      area: "Simple single-turn API usage",
      detail:
        "Basic completions, streaming basics, and single-turn non-agentic workflows have no dedicated scenario. All current scenarios are agentic or multi-step.",
    },
  ],
  note:
    "These gaps were identified by internal analysis of the question bank. Live verification against the official exam guide was not available at the time of this analysis. Treat this section as a study supplement flag, not a confirmed exam specification.",
};
