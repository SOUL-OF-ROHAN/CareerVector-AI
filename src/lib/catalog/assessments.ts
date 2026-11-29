import type { Assessment, AssessmentQuestion, ProficiencyLevel, QuestionType } from '@/types/domain';
import { CURATED_CAREERS, ROLE_IDS } from './careers';
import { SKILL_IDS } from './skills';

let aIdx = 1;
let qIdx = 1;

function q(
  assessmentId: string,
  skillId: string,
  questionType: QuestionType,
  difficulty: ProficiencyLevel,
  prompt: string,
  options: string[],
  correctAnswer: string,
  rubricKeywords: string[],
  explanation: string,
  orderIndex: number
): AssessmentQuestion {
  return {
    id: `51000000-0000-4000-8000-${String(qIdx++).padStart(12, '0')}`,
    assessmentId,
    skillId,
    questionType,
    difficulty,
    prompt,
    options,
    correctAnswer,
    rubricKeywords,
    explanation,
    orderIndex,
  };
}

export const CURATED_ASSESSMENTS: Assessment[] = CURATED_CAREERS.map((role) => ({
  id: `50000000-0000-4000-8000-${String(aIdx++).padStart(12, '0')}`,
  roleId: role.id,
  slug: `${role.slug}-readiness-check`,
  title: `${role.title} Diagnostic Skill Assessment`,
  description: `Adaptive multi-format evaluation testing core prerequisites, real-world scenarios, and practical judgment for ${role.title}.`,
  difficulty: role.suggestedExperienceLevel,
  estimatedMinutes: 15,
  topics: role.assessmentTopics,
}));

const ASSESS_BY_ROLE = new Map(CURATED_ASSESSMENTS.map((a) => [a.roleId, a.id]));

function aid(roleId: string): string {
  const found = ASSESS_BY_ROLE.get(roleId);
  if (!found) throw new Error(`Missing assessment for role ${roleId}`);
  return found;
}

export const CURATED_QUESTIONS: AssessmentQuestion[] = [
  // ================= SOC ANALYST L1 =================
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.TCP_IP,
    'mcq',
    'Beginner',
    'During a TCP three-way handshake, which flag sequence establishes a valid connection before application data flows?',
    ['SYN -> SYN-ACK -> ACK', 'ACK -> SYN -> FIN', 'SYN -> RST -> ACK', 'PSH -> ACK -> SYN'],
    'SYN -> SYN-ACK -> ACK',
    ['syn', 'syn-ack', 'ack'],
    'A TCP session initiates with client SYN, server SYN-ACK, and client ACK. Half-open floods leave connections stuck before the final ACK.',
    1
  ),
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.LOG_ANALYSIS,
    'scenario',
    'Beginner',
    'In /var/log/auth.log, you observe 140 "Failed password for invalid user admin" lines from IP 185.220.101.4 within 40 seconds, followed by zero accepted logins. How should an L1 SOC Analyst classify and act on this first?',
    [
      'True-positive unauthenticated SSH brute-force attempt; confirm block status on firewall and verify no successful logins from that IP',
      'False positive; SSH errors only matter if root successfully authenticates',
      'Immediately reboot the Linux production host before checking firewall telemetry',
      'Delete /var/log/auth.log to clear alert noise',
    ],
    'True-positive unauthenticated SSH brute-force attempt; confirm block status on firewall and verify no successful logins from that IP',
    ['brute-force', 'firewall', 'verify'],
    'High-rate failed SSH attempts are a true-positive attack attempt (MITRE T1110). Confirm whether perimeter controls dropped/blocked it and check across hosts for any successful login from the same IP.',
    2
  ),
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.SIEM,
    'concept',
    'Intermediate',
    'Why do SOC teams tune SIEM correlation rules to track "multiple failed logins followed by one successful login from the same IP" rather than alerting on every single failed login?',
    [
      'To dramatically reduce false-positive alert fatigue while catching actual credential compromise transitions',
      'Because SIEM tools cannot index single failed login events',
      'To hide failed login records from compliance auditors',
      'Because failed logins never originate from automated scanners',
    ],
    'To dramatically reduce false-positive alert fatigue while catching actual credential compromise transitions',
    ['alert fatigue', 'false positive', 'correlation'],
    'Single typo-driven failed logins create massive noise. Correlating burst failures with a subsequent success surfaces high-fidelity compromise signals.',
    3
  ),
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.LINUX,
    'practical',
    'Intermediate',
    'You suspect an attacker created a persistence backdoor user or scheduled job on a compromised Ubuntu host. Which two native Linux artifacts should you inspect first?',
    [
      '/etc/passwd and user crontabs (/var/spool/cron / /etc/crontab)',
      '/etc/hosts and /usr/share/man',
      '/tmp/README and browser bookmarks',
      'BIOS firmware version and monitor refresh rate',
    ],
    '/etc/passwd and user crontabs (/var/spool/cron / /etc/crontab)',
    ['passwd', 'cron', 'persistence'],
    'Inspecting /etc/passwd (or /etc/shadow / sudoers) reveals unauthorized accounts, and cron directories expose scheduled persistence scripts.',
    4
  ),
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.INCIDENT_RESPONSE,
    'short_answer',
    'Intermediate',
    'Briefly explain the difference between a False Positive and a Benign True Positive in SOC alert triage, and give one concrete action you take before closing an alert.',
    [],
    'A False Positive triggers on harmless activity due to faulty detection logic, whereas a Benign True Positive reflects authorized activity matching a rule (like an internal vulnerability scan); verify context and document evidence before closing.',
    ['false positive', 'benign', 'authorized', 'verify', 'document', 'evidence', 'ticket', 'context'],
    'Strong L1 analysts verify authorization (e.g., scheduled pentest/admin change ticket) rather than blindly dismissing alerts, and record rationale in the case ticket.',
    5
  ),
  q(
    aid(ROLE_IDS.SOC_ANALYST_L1),
    SKILL_IDS.PYTHON,
    'practical',
    'Beginner',
    'In a Python log triage script, why is re.compile() paired with structured JSON output preferred over plain string.find() for syslog parsing?',
    [
      'Compiled regex captures named fields (IP, timestamp, user) reliably across variations, and JSON enables downstream SIEM ingestion',
      're.compile() encrypts log files automatically',
      'string.find() cannot search ASCII strings in Python 3',
      'JSON output disables exception handling',
    ],
    'Compiled regex captures named fields (IP, timestamp, user) reliably across variations, and JSON enables downstream SIEM ingestion',
    ['regex', 'json', 'structured'],
    'Named regex groups extract typed indicators cleanly, and structured JSON makes logs searchable and machine-parseable.',
    6
  ),

  // ================= AI ENGINEER =================
  q(
    aid(ROLE_IDS.AI_ENGINEER),
    SKILL_IDS.LLM_APIS,
    'mcq',
    'Intermediate',
    'When calling an LLM API from a web application to populate a structured roadmap UI, why should server-side calls validate the JSON response with Zod?',
    [
      'LLMs are probabilistic and can omit fields or drift in types; Zod enforces runtime schema guarantees and triggers clean retries/fallbacks',
      'Zod reduces model temperature to zero inside the neural network',
      'Browsers block JSON unless Zod compiles it to WebAssembly',
      'Zod encrypts the Gemini API key in client-side localStorage',
    ],
    'LLMs are probabilistic and can omit fields or drift in types; Zod enforces runtime schema guarantees and triggers clean retries/fallbacks',
    ['zod', 'schema', 'probabilistic', 'fallback'],
    'Schema validation prevents malformed AI payloads from breaking UI components or persisting corrupted records to PostgreSQL.',
    1
  ),
  q(
    aid(ROLE_IDS.AI_ENGINEER),
    SKILL_IDS.RAG_VECTOR_DBS,
    'scenario',
    'Intermediate',
    'Your RAG career advisor retrieves chunks about "Senior Staff Engineer" when a student asks about "First-Year Internship Prep" because both mention "software engineering". What architectural change improves precision best?',
    [
      'Combine metadata filtering (level/role tags) with hybrid BM25 keyword + vector reranking before passing context to the LLM',
      'Increase the LLM temperature to 1.8 so it guesses better',
      'Stuff the entire 500-page database into every prompt without retrieval',
      'Remove chunk boundaries and embed single words only',
    ],
    'Combine metadata filtering (level/role tags) with hybrid BM25 keyword + vector reranking before passing context to the LLM',
    ['metadata', 'hybrid', 'reranking'],
    'Hybrid search + metadata filtering ensures exact level/role constraints are respected alongside semantic similarity.',
    2
  ),
  q(
    aid(ROLE_IDS.AI_ENGINEER),
    SKILL_IDS.PROMPT_ENGINEERING,
    'concept',
    'Intermediate',
    'Why must LLM API keys (such as GEMINI_API_KEY) NEVER be placed in NEXT_PUBLIC_* variables or client components?',
    [
      'NEXT_PUBLIC_* bundles into client JavaScript visible to anyone in DevTools, exposing your quota to theft and billing abuse',
      'Next.js refuses to compile TypeScript if a string starts with AIza',
      'Google Gemini rejects requests coming from HTTPS origins',
      'Server routes run slower than browser fetch calls',
    ],
    'NEXT_PUBLIC_* bundles into client JavaScript visible to anyone in DevTools, exposing your quota to theft and billing abuse',
    ['secret', 'server', 'client', 'bundle'],
    'All AI provider secrets must remain strictly inside server-side API routes or Server Actions.',
    3
  ),
  q(
    aid(ROLE_IDS.AI_ENGINEER),
    SKILL_IDS.PYTHON,
    'practical',
    'Beginner',
    'When building an evaluation harness over 50 prompt test cases in Python, which metric verifies that a RAG model did NOT invent unsupported learning resource URLs?',
    [
      'Citation groundedness check verifying every output URL exists in the retrieved context allowlist',
      'Counting total characters in the response',
      'Checking whether the response took less than 5 seconds',
      'Measuring training epoch loss on ImageNet',
    ],
    'Citation groundedness check verifying every output URL exists in the retrieved context allowlist',
    ['groundedness', 'allowlist', 'citation'],
    'Allowlist / retrieved-context verification directly catches fabricated URLs and ungrounded claims.',
    4
  ),
  q(
    aid(ROLE_IDS.AI_ENGINEER),
    SKILL_IDS.LLM_APIS,
    'short_answer',
    'Advanced',
    'Describe two engineering safeguards you should implement around a Gemini API integration so the application stays reliable during rate limits or malformed outputs.',
    [],
    'Implement server-side request timeouts with bounded exponential-backoff retries, Zod output validation, rate limiting per user, and a clearly labeled deterministic fallback mode.',
    ['timeout', 'retry', 'zod', 'validation', 'fallback', 'rate limit', 'error'],
    'Production AI reliability combines bounded timeouts, retries on transient 429/5xx errors, schema validation, and honest fallback behavior.',
    5
  ),

  // ================= MACHINE LEARNING ENGINEER =================
  q(
    aid(ROLE_IDS.ML_ENGINEER),
    SKILL_IDS.MACHINE_LEARNING,
    'mcq',
    'Intermediate',
    'Your scikit-learn classifier achieves 99.1% training accuracy and 64.5% validation accuracy. Which issue and primary fix apply?',
    [
      'High variance (overfitting); apply regularization, prune model complexity, or gather more diverse training data',
      'High bias (underfitting); make the decision tree infinitely deeper',
      'Data scaling is impossible on validation splits',
      'Precision and recall are mathematically identical',
    ],
    'High variance (overfitting); apply regularization, prune model complexity, or gather more diverse training data',
    ['overfitting', 'variance', 'regularization'],
    'A huge gap between train and validation performance signals overfitting; regularization, cross-validation tuning, and simpler capacity restore generalization.',
    1
  ),
  q(
    aid(ROLE_IDS.ML_ENGINEER),
    SKILL_IDS.DATA_ANALYSIS,
    'scenario',
    'Beginner',
    'You fit StandardScaler on the entire dataset BEFORE calling train_test_split(). Why is this a methodological bug?',
    [
      'Test-set mean and variance leak into training preprocessing, yielding overly optimistic validation metrics',
      'StandardScaler deletes categorical columns automatically',
      'train_test_split cannot accept NumPy arrays',
      'Scaling only works after deploying to Docker',
    ],
    'Test-set mean and variance leak into training preprocessing, yielding overly optimistic validation metrics',
    ['leakage', 'scaler', 'pipeline'],
    'Always wrap scaling/imputation inside a scikit-learn Pipeline fit strictly on training folds.',
    2
  ),
  q(
    aid(ROLE_IDS.ML_ENGINEER),
    SKILL_IDS.STATISTICS,
    'concept',
    'Intermediate',
    'In fraud detection where only 0.8% of transactions are fraudulent, why is raw Accuracy misleading compared to Precision-Recall AUC or F1?',
    [
      'A dummy classifier predicting "not fraud" for every row gets 99.2% accuracy while catching zero actual fraud cases',
      'Accuracy cannot be computed on binary labels',
      'F1 ignores true positives',
      'PR-AUC requires 100% balanced classes',
    ],
    'A dummy classifier predicting "not fraud" for every row gets 99.2% accuracy while catching zero actual fraud cases',
    ['imbalanced', 'precision', 'recall', 'dummy'],
    'Class imbalance makes overall accuracy deceptive; Precision, Recall, and PR-AUC expose minority-class performance.',
    3
  ),
  q(
    aid(ROLE_IDS.ML_ENGINEER),
    SKILL_IDS.LINEAR_ALGEBRA,
    'practical',
    'Beginner',
    'If feature matrix X has shape (1000, 12) and weight vector w has shape (12, 1), what is the resulting shape of matrix product X @ w?',
    ['(1000, 1)', '(12, 12)', '(1, 1000)', 'Shape mismatch error'],
    '(1000, 1)',
    ['1000', '1', 'matrix'],
    'Multiplying (m x n) by (n x p) produces shape (m x p), i.e., one scalar prediction for each of the 1000 samples.',
    4
  ),
  q(
    aid(ROLE_IDS.ML_ENGINEER),
    SKILL_IDS.MLOPS,
    'short_answer',
    'Intermediate',
    'What is training-serving skew in ML systems, and how do reproducible feature pipelines help prevent it?',
    [],
    'Training-serving skew occurs when feature transformations or data distributions in production diverge from offline training; packaging preprocessing inside versioned pipelines/containers and monitoring feature distributions prevents silent drift.',
    ['skew', 'preprocessing', 'pipeline', 'production', 'distribution', 'drift', 'consistent'],
    'Bundling exact preprocessing logic with the served model ensures identical feature calculations at inference time.',
    5
  ),

  // ================= FULL STACK DEVELOPER =================
  q(
    aid(ROLE_IDS.FULLSTACK_DEV),
    SKILL_IDS.REACT,
    'mcq',
    'Beginner',
    'In React, why should list items rendered with .map() receive a stable unique key (such as item.id) instead of the array index when items can be reordered or deleted?',
    [
      'Stable keys let React reconcile DOM nodes and component state accurately across insertions, deletions, and reorders',
      'Array indexes throw syntax errors in JSX',
      'Keys automatically persist state to PostgreSQL',
      'Unique keys disable TypeScript strict checking',
    ],
    'Stable keys let React reconcile DOM nodes and component state accurately across insertions, deletions, and reorders',
    ['reconciliation', 'key', 'state'],
    'Using array index as key causes state bugs when list elements shift positions.',
    1
  ),
  q(
    aid(ROLE_IDS.FULLSTACK_DEV),
    SKILL_IDS.REST_APIS,
    'scenario',
    'Intermediate',
    'A student opens `/api/roadmap/123` while logged in as User B, even though roadmap 123 belongs to User A. Which HTTP status and architectural safeguard must apply?',
    [
      'Return 403 Forbidden (or 404 Not Found) by verifying session user_id === record.user_id on the server AND enforcing Postgres RLS',
      'Return 200 OK and hide the UI card with CSS display:none',
      'Trust the userId query parameter sent from the browser form',
      'Disable authentication cookies on API routes',
    ],
    'Return 403 Forbidden (or 404 Not Found) by verifying session user_id === record.user_id on the server AND enforcing Postgres RLS',
    ['403', 'ownership', 'rls', 'server'],
    'Authorization must always be enforced server-side and in database RLS—never via client-only hiding or client-supplied user IDs.',
    2
  ),
  q(
    aid(ROLE_IDS.FULLSTACK_DEV),
    SKILL_IDS.POSTGRESQL,
    'concept',
    'Intermediate',
    'What benefit does PostgreSQL Row-Level Security (RLS) provide in a multi-tenant student application?',
    [
      'Database-level isolation guarantees queries only read or mutate rows matching auth.uid() = user_id even if an API filter is missed',
      'RLS compresses images stored in public/',
      'RLS replaces primary keys with random strings',
      'RLS disables foreign key constraints',
    ],
    'Database-level isolation guarantees queries only read or mutate rows matching auth.uid() = user_id even if an API filter is missed',
    ['isolation', 'auth.uid', 'policy'],
    'Defense in depth combines route-level session verification with database RLS enforcement.',
    3
  ),
  q(
    aid(ROLE_IDS.FULLSTACK_DEV),
    SKILL_IDS.GIT,
    'practical',
    'Beginner',
    'Before committing code to a public hackathon repository, why is running `git status` and ensuring `.env.local` is listed in `.gitignore` mandatory?',
    [
      'To ensure private API keys, database secrets, and local SQLite files are never leaked into public commit history',
      'Because Git refuses to track .tsx files without .env.local',
      'To make npm run build skip TypeScript errors',
      'Because .gitignore automatically deploys to Vercel',
    ],
    'To ensure private API keys, database secrets, and local SQLite files are never leaked into public commit history',
    ['secrets', 'gitignore', 'public'],
    'Once committed to public git history, secrets are permanently exposed and must be rotated immediately.',
    4
  ),
  q(
    aid(ROLE_IDS.FULLSTACK_DEV),
    SKILL_IDS.NEXTJS,
    'short_answer',
    'Intermediate',
    'Explain when you should validate user input with Zod on a Next.js API route even if React Hook Form already validates the form in the browser.',
    [],
    'Client validation improves UX feedback, but attackers can bypass the browser using curl or Postman; server-side Zod validation guarantees type safety, bounds checking, and security before touching the database.',
    ['bypass', 'curl', 'server', 'security', 'ux', 'client', 'database'],
    'Never rely solely on client-side form checks for security or data integrity.',
    5
  ),
];

// Generate tailored baseline questions for the remaining 11 roles so EVERY single career role has a 5-question multi-type assessment ready out of the box!
function addRolePack(
  roleId: string,
  items: Array<{
    skillId: string;
    type: QuestionType;
    difficulty: ProficiencyLevel;
    prompt: string;
    options: string[];
    answer: string;
    keywords: string[];
    explanation: string;
  }>
) {
  const assessmentId = aid(roleId);
  items.forEach((it, idx) => {
    CURATED_QUESTIONS.push(
      q(
        assessmentId,
        it.skillId,
        it.type,
        it.difficulty,
        it.prompt,
        it.options,
        it.answer,
        it.keywords,
        it.explanation,
        idx + 1
      )
    );
  });
}

addRolePack(ROLE_IDS.FRONTEND_DEV, [
  {
    skillId: SKILL_IDS.HTML_CSS,
    type: 'mcq',
    difficulty: 'Beginner',
    prompt: 'Which semantic HTML pattern improves screen-reader accessibility and keyboard activation for an action that navigates or submits?',
    options: ['Use native <button> for actions and <a href> for navigation', 'Use clickable <div onClick> without roles everywhere', 'Hide all text inside CSS background-image', 'Remove focus outlines with outline:none'],
    answer: 'Use native <button> for actions and <a href> for navigation',
    keywords: ['button', 'semantic', 'keyboard'],
    explanation: 'Native buttons and links provide built-in Enter/Space activation, focus order, and ARIA semantics.',
  },
  {
    skillId: SKILL_IDS.JAVASCRIPT,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'Why does Promise.all([fetchA(), fetchB()]) outperform awaiting fetchA() then fetchB() sequentially when the two requests are independent?',
    options: ['It eliminates sequential request waterfalls by executing both I/O calls concurrently', 'It compiles JavaScript to C++', 'It bypasses CORS headers', 'It caches responses forever in cookies'],
    answer: 'It eliminates sequential request waterfalls by executing both I/O calls concurrently',
    keywords: ['waterfall', 'concurrent', 'parallel'],
    explanation: 'Parallelizing independent fetches halves total latency compared to sequential awaits.',
  },
  {
    skillId: SKILL_IDS.TYPESCRIPT,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'How do discriminated unions (e.g. `{ status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T }`) prevent UI state bugs?',
    options: ['TypeScript narrows fields exhaustively per state so impossible combinations like loading+error cannot compile', 'They convert CSS into Tailwind classes', 'They remove the need for error states', 'They make network requests retry automatically'],
    answer: 'TypeScript narrows fields exhaustively per state so impossible combinations like loading+error cannot compile',
    keywords: ['discriminated', 'union', 'narrowing'],
    explanation: 'Modeling explicit state machines eliminates overlapping boolean flags like isLoading && isError.',
  },
  {
    skillId: SKILL_IDS.REACT,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'A dashboard component re-renders laggy charts on every keystroke in a sibling search input. What is the cleanest fix?',
    options: ['Isolate the search input state into a smaller child component or defer filtering instead of lifting fast-changing state above the heavy chart tree', 'Disable React strict mode', 'Store the keystroke in PostgreSQL before updating input', 'Duplicate the entire page into 5 routes'],
    answer: 'Isolate the search input state into a smaller child component or defer filtering instead of lifting fast-changing state above the heavy chart tree',
    keywords: ['colocate', 're-render', 'state'],
    explanation: 'Colocating high-frequency input state prevents unrelated heavy sibling visualizations from re-rendering.',
  },
  {
    skillId: SKILL_IDS.TESTING_QA,
    type: 'short_answer',
    difficulty: 'Beginner',
    prompt: 'What user-facing behaviors should a Playwright E2E test verify on an authenticated form workflow beyond "page loaded"?',
    options: [],
    answer: 'Verify invalid input validation messages, loading state, successful persistence across page reload, and unauthorized redirect behavior.',
    keywords: ['validation', 'persist', 'reload', 'auth', 'error', 'submit'],
    explanation: 'True E2E verification proves persistence, validation errors, and authorization—not just initial rendering.',
  },
]);

addRolePack(ROLE_IDS.BACKEND_DEV, [
  {
    skillId: SKILL_IDS.REST_APIS,
    type: 'mcq',
    difficulty: 'Beginner',
    prompt: 'Which HTTP status code properly indicates that a POST request succeeded and created a new database resource?',
    options: ['201 Created', '404 Not Found', '500 Internal Server Error', '304 Not Modified'],
    answer: '201 Created',
    keywords: ['201', 'created'],
    explanation: '201 Created signals resource creation cleanly to clients and SDKs.',
  },
  {
    skillId: SKILL_IDS.SQL,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'Why should backend code ALWAYS use parameterized SQL placeholders ($1, ?) instead of template-interpolating user strings into SQL?',
    options: ['Parameterized queries separate SQL syntax from user values, neutralizing SQL injection attacks', 'Template strings only work in MongoDB', 'Placeholders automatically create database backups', 'SQL refuses uppercase letters without parameters'],
    answer: 'Parameterized queries separate SQL syntax from user values, neutralizing SQL injection attacks',
    keywords: ['injection', 'parameterized', 'sql'],
    explanation: 'Driver-level parameter binding ensures user data can never alter query structure.',
  },
  {
    skillId: SKILL_IDS.NODEJS,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Your Node.js API endpoint synchronously runs a 4-second CPU-heavy loop inside a request handler. What happens to concurrent users on that single-threaded event loop?',
    options: ['All other incoming requests on that event loop stall until the synchronous loop finishes', 'Node automatically moves the loop into CSS', 'PostgreSQL executes the JavaScript loop instead', 'Latency improves for everyone'],
    answer: 'All other incoming requests on that event loop stall until the synchronous loop finishes',
    keywords: ['event loop', 'blocking', 'concurrent'],
    explanation: 'Offload CPU-heavy work to worker threads or background queues so the main Node event loop remains responsive.',
  },
  {
    skillId: SKILL_IDS.POSTGRESQL,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'When should multiple updates (like deducting wallet credits and inserting an order record) be wrapped inside a SQL transaction (BEGIN / COMMIT)?',
    options: ['Whenever partial completion would leave corrupted state; transactions ensure atomic all-or-nothing durability', 'Only when updating HTML text', 'Never, because transactions delete foreign keys', 'Only when there is 1 row in the table'],
    answer: 'Whenever partial completion would leave corrupted state; transactions ensure atomic all-or-nothing durability',
    keywords: ['atomic', 'transaction', 'rollback'],
    explanation: 'ACID transactions roll back cleanly on mid-operation failures.',
  },
  {
    skillId: SKILL_IDS.REST_APIS,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Explain idempotency in API design and why it matters for payment or webhook endpoints.',
    options: [],
    answer: 'An idempotent operation yields the same server state even if retried multiple times with the same idempotency key, preventing duplicate charges or records after network timeouts.',
    keywords: ['retry', 'duplicate', 'same', 'idempotency', 'network', 'timeout'],
    explanation: 'Clients and webhook providers retry on ambiguous timeouts; idempotency keys guard against duplicate writes.',
  },
]);

addRolePack(ROLE_IDS.SOFTWARE_ENG, [
  {
    skillId: SKILL_IDS.DSA,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'What is the average time complexity of lookup by key in a well-distributed Hash Map compared to binary search on a sorted array?',
    options: ['O(1) average for Hash Map vs O(log n) for Binary Search', 'O(n^2) for Hash Map vs O(1) for Binary Search', 'O(n log n) for both', 'O(2^n) for Hash Map'],
    answer: 'O(1) average for Hash Map vs O(log n) for Binary Search',
    keywords: ['O(1)', 'O(log n)'],
    explanation: 'Hash maps offer constant-time average lookup; sorted arrays require logarithmic binary search.',
  },
  {
    skillId: SKILL_IDS.DSA,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'You must compute a valid learning order across 45 skills where advanced skills declare prerequisite skill IDs. Which graph algorithm solves this?',
    options: ['Topological Sort (Kahn’s algorithm / DFS) with cycle detection', 'Bubble sort on skill names', 'Random sampling', 'Dijkstra shortest string length'],
    answer: 'Topological Sort (Kahn’s algorithm / DFS) with cycle detection',
    keywords: ['topological', 'dag', 'cycle'],
    explanation: 'Prerequisite graphs form a Directed Acyclic Graph (DAG), which topological sort orders cleanly.',
  },
  {
    skillId: SKILL_IDS.TESTING_QA,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'What distinguishes a unit test from an integration test?',
    options: ['Unit tests verify isolated pure logic fast; integration tests verify real interactions across modules, databases, or API contracts', 'Unit tests only run in production', 'Integration tests cannot use assertions', 'They are identical terms'],
    answer: 'Unit tests verify isolated pure logic fast; integration tests verify real interactions across modules, databases, or API contracts',
    keywords: ['isolated', 'integration', 'database'],
    explanation: 'Balancing fast unit tests with targeted integration and E2E tests gives high confidence without slow builds.',
  },
  {
    skillId: SKILL_IDS.SYSTEM_DESIGN,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'Your read-heavy endpoint runs an expensive aggregation across 2 million rows on every page load. What two steps reduce DB load cleanly?',
    options: ['Add appropriate composite indexes AND cache or precompute snapshots with explicit invalidation', 'Delete indexes and run SELECT *', 'Move SQL into browser alerts', 'Restart the server every 10 seconds'],
    answer: 'Add appropriate composite indexes AND cache or precompute snapshots with explicit invalidation',
    keywords: ['index', 'cache', 'snapshot'],
    explanation: 'Indexing fixes slow scans while materialized snapshots/caching absorb repeated reads.',
  },
  {
    skillId: SKILL_IDS.GIT,
    type: 'short_answer',
    difficulty: 'Beginner',
    prompt: 'Why should engineering teams keep pull requests small and focused on one cohesive change rather than massive 5,000-line commits?',
    options: [],
    answer: 'Small focused PRs are easier to review thoroughly, localize regressions quickly, reduce merge conflicts, and ship reliably.',
    keywords: ['review', 'conflict', 'regression', 'debug', 'focused'],
    explanation: 'Focused commits accelerate code review quality and simplify git bisect / rollback.',
  },
]);

addRolePack(ROLE_IDS.DATA_ANALYST, [
  {
    skillId: SKILL_IDS.SQL,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'Which SQL clause filters groups AFTER an aggregation like COUNT(*) or SUM(revenue) has been computed?',
    options: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'],
    answer: 'HAVING',
    keywords: ['having', 'group by'],
    explanation: 'WHERE filters rows prior to grouping; HAVING filters aggregated groups.',
  },
  {
    skillId: SKILL_IDS.STATISTICS,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Nine users spend $10/month and one enterprise account spends $10,000/month. Which summary metric best represents a typical customer spend?',
    options: ['Median ($10), because the mean ($1,009) is heavily skewed by the single outlier', 'Mean ($1,009), because averages are immune to outliers', 'Maximum ($10,000)', 'Standard deviation alone'],
    answer: 'Median ($10), because the mean ($1,009) is heavily skewed by the single outlier',
    keywords: ['median', 'skew', 'outlier'],
    explanation: 'Skewed revenue/latency metrics require median and percentiles (p50/p95) rather than relying solely on arithmetic mean.',
  },
  {
    skillId: SKILL_IDS.DATA_ANALYSIS,
    type: 'concept',
    difficulty: 'Beginner',
    prompt: 'Before computing cohort conversion rate in Pandas, what happens if you do not deduplicate multiple signup retries by the same user_id?',
    options: ['Denominator or numerator inflates artificially, distorting conversion rates above true user behavior', 'Pandas crashes automatically on duplicate strings', 'SQL converts integers to floats', 'Charts turn monochrome'],
    answer: 'Denominator or numerator inflates artificially, distorting conversion rates above true user behavior',
    keywords: ['deduplicate', 'grain', 'conversion'],
    explanation: 'Always confirm entity grain (event-level vs user-level) before aggregating KPIs.',
  },
  {
    skillId: SKILL_IDS.DATA_VISUALIZATION,
    type: 'practical',
    difficulty: 'Beginner',
    prompt: 'To show how a student’s Readiness Score changes weekly over 12 weeks, which chart type communicates the trend clearest?',
    options: ['Line or Area chart with time on the X-axis and zero-anchored or clearly labeled Y-axis', '3D Exploded Pie Chart', 'Unordered Scatterplot of raw UUIDs', 'Radar chart with 40 overlapping series'],
    answer: 'Line or Area chart with time on the X-axis and zero-anchored or clearly labeled Y-axis',
    keywords: ['line', 'time', 'trend'],
    explanation: 'Time-series metrics belong on clean line/area charts with unambiguous axis labeling.',
  },
  {
    skillId: SKILL_IDS.SQL,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Briefly explain the difference between INNER JOIN and LEFT JOIN when joining students to submitted projects.',
    options: [],
    answer: 'INNER JOIN returns only students who have matching projects, whereas LEFT JOIN retains every student even if they have zero projects (returning NULL project fields).',
    keywords: ['left join', 'inner join', 'null', 'all', 'matching'],
    explanation: 'Using INNER JOIN by mistake silently drops non-converting users from retention/funnel metrics.',
  },
]);

addRolePack(ROLE_IDS.DATA_SCIENTIST, [
  {
    skillId: SKILL_IDS.STATISTICS,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'In an A/B test with significance level alpha = 0.05, what does a p-value of 0.02 mean?',
    options: ['If the null hypothesis were true, observing an effect at least this extreme has a 2% probability', 'There is a 98% guarantee the feature doubles revenue forever', 'The sample size is definitely too small', 'Type II error is zero'],
    answer: 'If the null hypothesis were true, observing an effect at least this extreme has a 2% probability',
    keywords: ['null hypothesis', 'probability', 'alpha'],
    explanation: 'A p-value is P(data | H0 true), not the probability that the null hypothesis itself is true.',
  },
  {
    skillId: SKILL_IDS.DATA_ANALYSIS,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Your A/B test dashboard shows p < 0.05 on Day 2 of a 14-day test, so a PM wants to ship immediately. Why should you advise waiting?',
    options: ['Early peeking inflates false-positive rates significantly and misses weekday/weekend seasonality effects', 'SQL stops counting rows after Day 2', 'Python random seeds reset on Mondays', 'Wait times automatically turn negative metrics positive'],
    answer: 'Early peeking inflates false-positive rates significantly and misses weekday/weekend seasonality effects',
    keywords: ['peeking', 'false positive', 'seasonality'],
    explanation: 'Wait for pre-calculated sample size across full weekly cycles unless using proper sequential testing corrections.',
  },
  {
    skillId: SKILL_IDS.MACHINE_LEARNING,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'Why is feature leakage (such as including a post-cancellation refund flag when predicting churn before it happens) catastrophic?',
    options: ['Offline metrics look near-perfect, but the feature does not exist at prediction time in production so live performance collapses', 'It slows down matplotlib plots', 'It requires PostgreSQL 17', 'It forces linear regression into tree splits'],
    answer: 'Offline metrics look near-perfect, but the feature does not exist at prediction time in production so live performance collapses',
    keywords: ['leakage', 'prediction time', 'production'],
    explanation: 'Every training feature must strictly precede the prediction cutoff timestamp.',
  },
  {
    skillId: SKILL_IDS.SQL,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'Which PostgreSQL window function lets you rank each user’s sessions chronologically (1, 2, 3...) without collapsing rows?',
    options: ['ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at)', 'GROUP BY user_id', 'TRUNCATE TABLE', 'DISTINCT ON (*)'],
    answer: 'ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at)',
    keywords: ['row_number', 'partition', 'window'],
    explanation: 'Window functions compute per-partition ordering while preserving event-level granularity.',
  },
  {
    skillId: SKILL_IDS.STATISTICS,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Distinguish statistical significance from practical significance when recommending whether to launch a product change.',
    options: [],
    answer: 'Statistical significance tells you the observed difference is unlikely due to random chance, whereas practical significance evaluates whether the effect size is large enough to justify engineering/operational cost.',
    keywords: ['effect size', 'chance', 'business', 'cost', 'impact', 'large'],
    explanation: 'Massive sample sizes can yield tiny p-values for trivial 0.01% lifts that aren’t worth shipping.',
  },
]);

addRolePack(ROLE_IDS.CYBER_ANALYST, [
  {
    skillId: SKILL_IDS.SECURITY_FUNDAMENTALS,
    type: 'mcq',
    difficulty: 'Beginner',
    prompt: 'Which principle ensures a user or microservice receives ONLY the minimum permissions needed to perform its legitimate job?',
    options: ['Principle of Least Privilege', 'Security through Obscurity', 'Open Relay', 'Implicit Trust'],
    answer: 'Principle of Least Privilege',
    keywords: ['least privilege', 'iam'],
    explanation: 'Least privilege limits blast radius if any credential or process is compromised.',
  },
  {
    skillId: SKILL_IDS.VULNERABILITY_SCANNING,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'A scanner flags a CVSS 9.8 library on an internal offline build box and a CVSS 7.5 unauthenticated RCE on a public internet-facing API. Which should you prioritize first?',
    options: ['The public internet-facing CVSS 7.5 exposure, because active reachability and exploitability determine real business risk', 'The offline host strictly because 9.8 > 7.5', 'Ignore both until next quarter', 'Disable TLS on the public API'],
    answer: 'The public internet-facing CVSS 7.5 exposure, because active reachability and exploitability determine real business risk',
    keywords: ['exposure', 'reachability', 'risk'],
    explanation: 'Effective vulnerability management weights threat exposure and asset criticality alongside raw CVSS base score.',
  },
  {
    skillId: SKILL_IDS.NETWORKING,
    type: 'concept',
    difficulty: 'Beginner',
    prompt: 'What security risk arises when sensitive authentication tokens are sent over plain HTTP instead of HTTPS/TLS?',
    options: ['On-path attackers on local Wi-Fi or transit routers can read and replay credentials in cleartext', 'HTTP compresses passwords into PNGs', 'Browsers refuse to render CSS', 'DNS stops resolving domain names'],
    answer: 'On-path attackers on local Wi-Fi or transit routers can read and replay credentials in cleartext',
    keywords: ['cleartext', 'tls', 'sniffing'],
    explanation: 'TLS provides confidentiality, integrity, and server authentication in transit.',
  },
  {
    skillId: SKILL_IDS.LOG_ANALYSIS,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'Why is centralized immutable log forwarding critical even on hardened servers?',
    options: ['If an attacker compromises a host, they often attempt to tamper with local logs; remote SIEM forwarding preserves forensic evidence', 'Centralized logs make CPUs twice as fast', 'Local disk drives cannot write text files', 'It turns off firewall rules'],
    answer: 'If an attacker compromises a host, they often attempt to tamper with local logs; remote SIEM forwarding preserves forensic evidence',
    keywords: ['tamper', 'forensic', 'centralized'],
    explanation: 'Off-host shipping prevents attackers with root access from erasing tracks.',
  },
  {
    skillId: SKILL_IDS.SECURITY_FUNDAMENTALS,
    type: 'short_answer',
    difficulty: 'Beginner',
    prompt: 'Name the three pillars of the CIA Triad and give a concrete security control supporting any one pillar.',
    options: [],
    answer: 'Confidentiality, Integrity, and Availability; e.g., encryption/RBAC protects confidentiality, cryptographic hashing/RLS protects integrity, and redundancy/DDoS protection supports availability.',
    keywords: ['confidentiality', 'integrity', 'availability', 'encryption', 'backup', 'hash'],
    explanation: 'Every security architecture maps controls back to Confidentiality, Integrity, and Availability.',
  },
]);

addRolePack(ROLE_IDS.PENTESTER, [
  {
    skillId: SKILL_IDS.WEB_APP_SECURITY,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'Changing `/api/invoices/1042` to `/api/invoices/1043` in a logged-in request successfully downloads another customer’s invoice. Which vulnerability is this?',
    options: ['Broken Object Level Authorization (BOLA / IDOR)', 'Cross-Site Styling', 'Clickjacking', 'DNS Cache Poisoning'],
    answer: 'Broken Object Level Authorization (BOLA / IDOR)',
    keywords: ['idor', 'bola', 'authorization'],
    explanation: 'IDOR/BOLA occurs when endpoints verify authentication (who you are) but fail to verify object ownership (what you may access).',
  },
  {
    skillId: SKILL_IDS.ETHICAL_HACKING,
    type: 'scenario',
    difficulty: 'Beginner',
    prompt: 'During a freelance assessment, you discover a subdomain belonging to a third-party vendor NOT listed in the signed Rules of Engagement. What should you do?',
    options: ['Do NOT test the out-of-scope subdomain; note the observation and notify the client point of contact', 'Immediately run aggressive fuzzing against it', 'Post it publicly on social media', 'Attempt credential stuffing'],
    answer: 'Do NOT test the out-of-scope subdomain; note the observation and notify the client point of contact',
    keywords: ['scope', 'authorization', 'roe'],
    explanation: 'Testing outside explicit written authorization violates ethical standards and legal boundaries.',
  },
  {
    skillId: SKILL_IDS.VULNERABILITY_SCANNING,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'In an Nmap scan, what is the difference between port state `closed` and `filtered`?',
    options: ['closed means the host actively responded with RST (no service listening); filtered means a firewall/packet filter dropped probes with no clear response', 'Both mean an SSH server is running', 'filtered means weak encryption', 'closed means UDP only'],
    answer: 'closed means the host actively responded with RST (no service listening); filtered means a firewall/packet filter dropped probes with no clear response',
    keywords: ['rst', 'firewall', 'filtered'],
    explanation: 'Distinguishing RST vs dropped probes tells you whether you are hitting host TCP stack or perimeter firewall policy.',
  },
  {
    skillId: SKILL_IDS.WEB_APP_SECURITY,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'How do modern web apps prevent Stored XSS when displaying user-submitted markdown or text?',
    options: ['Context-aware output encoding / safe React JSX escaping plus strict DOMPurify sanitization and CSP headers', 'Adding maxlength="50" in HTML only', 'Storing strings in Base64 without decoding', 'Blocking Safari users'],
    answer: 'Context-aware output encoding / safe React JSX escaping plus strict DOMPurify sanitization and CSP headers',
    keywords: ['encoding', 'sanitization', 'csp'],
    explanation: 'Client attributes are trivially bypassed; safe rendering + CSP provide robust defense.',
  },
  {
    skillId: SKILL_IDS.ETHICAL_HACKING,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'What three sections make a penetration test finding actionable for software engineers?',
    options: [],
    answer: 'Clear severity/impact summary, step-by-step minimal reproduction proof (request/response), and concrete code/configuration remediation advice.',
    keywords: ['reproduction', 'impact', 'remediation', 'fix', 'severity', 'evidence'],
    explanation: 'Great pentesters help developers fix flaws fast rather than leaving vague scanner titles.',
  },
]);

addRolePack(ROLE_IDS.CLOUD_ENGINEER, [
  {
    skillId: SKILL_IDS.CLOUD_AWS_GCP,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'Where should backend database servers live inside a cloud VPC topology?',
    options: ['Private subnets with no direct public internet IP, reachable only from app tier security groups', 'Public subnet with 0.0.0.0/0 inbound open', 'Inside client browsers', 'On the same port as DNS'],
    answer: 'Private subnets with no direct public internet IP, reachable only from app tier security groups',
    keywords: ['private subnet', 'security group', 'vpc'],
    explanation: 'Isolating databases in private subnets eliminates direct internet attack surface.',
  },
  {
    skillId: SKILL_IDS.TERRAFORM,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Two engineers run `terraform apply` simultaneously on local laptops without remote state locking. What risk occurs?',
    options: ['State file corruption or conflicting resource edits causing infrastructure drift', 'Terraform upgrades Linux kernels automatically', 'Cloud bills drop to zero', 'Docker deletes local images'],
    answer: 'State file corruption or conflicting resource edits causing infrastructure drift',
    keywords: ['state', 'locking', 'drift'],
    explanation: 'Shared remote state with locking ensures serialized, consistent infrastructure changes.',
  },
  {
    skillId: SKILL_IDS.CLOUD_AWS_GCP,
    type: 'concept',
    difficulty: 'Beginner',
    prompt: 'Why do cloud engineers attach IAM Roles / OIDC workload identities to compute instances instead of baking static API key pairs into code?',
    options: ['Short-lived automatically rotated credentials eliminate leaked static secrets in repositories or AMIs', 'IAM roles bypass encryption', 'Static keys only last 1 millisecond', 'IAM roles only work for CSS files'],
    answer: 'Short-lived automatically rotated credentials eliminate leaked static secrets in repositories or AMIs',
    keywords: ['oidc', 'short-lived', 'rotation'],
    explanation: 'Temporary federated tokens drastically reduce credential compromise risk.',
  },
  {
    skillId: SKILL_IDS.DOCKER,
    type: 'practical',
    difficulty: 'Beginner',
    prompt: 'Why should container images specify a non-root USER in production cloud deployments?',
    options: ['If an application vulnerability occurs inside the container, non-root execution constrains filesystem and runtime blast radius', 'Docker refuses to run Node.js as root', 'Non-root reduces image size by 90%', 'It enables automatic SQL indexing'],
    answer: 'If an application vulnerability occurs inside the container, non-root execution constrains filesystem and runtime blast radius',
    keywords: ['non-root', 'blast radius', 'least privilege'],
    explanation: 'Container defense-in-depth applies least privilege at the Linux UID boundary.',
  },
  {
    skillId: SKILL_IDS.CLOUD_AWS_GCP,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Explain the difference between High Availability (Multi-AZ) and Disaster Recovery backups.',
    options: [],
    answer: 'Multi-AZ High Availability keeps services online automatically if one zone/hardware fails, whereas backups/DR allow restoring deleted or corrupted data across points in time or regions.',
    keywords: ['availability', 'failover', 'backup', 'recovery', 'corruption', 'zone'],
    explanation: 'Replication alone replicates accidental DROP TABLE commands—you need both HA and point-in-time backups.',
  },
]);

addRolePack(ROLE_IDS.DEVOPS_ENGINEER, [
  {
    skillId: SKILL_IDS.DOCKER,
    type: 'mcq',
    difficulty: 'Beginner',
    prompt: 'What is the primary benefit of using a multi-stage Dockerfile for a Next.js or Go application?',
    options: ['Build compilers and dev dependencies stay out of the final runtime stage, shrinking image size and attack surface', 'It runs 10 databases inside one PID', 'It disables layer caching', 'It converts YAML into SQL'],
    answer: 'Build compilers and dev dependencies stay out of the final runtime stage, shrinking image size and attack surface',
    keywords: ['multi-stage', 'smaller', 'attack surface'],
    explanation: 'Multi-stage builds produce lean, fast-pulling production containers.',
  },
  {
    skillId: SKILL_IDS.KUBERNETES,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'During a rolling deployment, new pods start accepting HTTP traffic before their database connection pool finishes warming up, causing 502 errors. Which Kubernetes probe fixes this?',
    options: ['readinessProbe, so the Service only routes traffic after the container passes readiness checks', 'livenessProbe with 1ms timeout', 'Deleting all Services', 'Disabling TLS'],
    answer: 'readinessProbe, so the Service only routes traffic after the container passes readiness checks',
    keywords: ['readinessProbe', 'traffic', 'rollout'],
    explanation: 'readinessProbe controls endpoint traffic inclusion; livenessProbe restarts deadlocked containers.',
  },
  {
    skillId: SKILL_IDS.CI_CD,
    type: 'concept',
    difficulty: 'Beginner',
    prompt: 'Why should `npm ci` (using package-lock.json) be used in CI/CD pipelines rather than unpinned `npm install`?',
    options: ['npm ci installs exact deterministic lockfile versions quickly and fails if lockfile drifts', 'npm ci skips all tests', 'npm install cannot run on Linux', 'npm ci deletes node_modules after build'],
    answer: 'npm ci installs exact deterministic lockfile versions quickly and fails if lockfile drifts',
    keywords: ['lockfile', 'deterministic', 'reproducible'],
    explanation: 'Reproducible builds ensure CI tests the exact dependency graph deployed to production.',
  },
  {
    skillId: SKILL_IDS.LINUX,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'A production Linux service fails to bind port 443 or crashes with "Too many open files". What diagnostic commands help verify sockets and ulimit?',
    options: ['ss -tulpn and ulimit -n', 'cat /etc/motd and ls -la ~', 'echo $RANDOM', 'ping 127.0.0.1'],
    answer: 'ss -tulpn and ulimit -n',
    keywords: ['ss', 'ulimit', 'descriptors'],
    explanation: 'ss inspects listening sockets/processes while ulimit -n inspects file-descriptor ceilings.',
  },
  {
    skillId: SKILL_IDS.CI_CD,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Explain the role of automated quality gates (typecheck, lint, unit/E2E tests) before deploying to production.',
    options: [],
    answer: 'Quality gates catch broken types, regressions, and security issues automatically on every commit before bad artifacts ever reach users.',
    keywords: ['regression', 'catch', 'automated', 'production', 'gate', 'test'],
    explanation: 'Shifting verification left dramatically reduces production rollbacks.',
  },
]);

addRolePack(ROLE_IDS.NETWORK_ENGINEER, [
  {
    skillId: SKILL_IDS.NETWORKING,
    type: 'mcq',
    difficulty: 'Beginner',
    prompt: 'At which OSI layer do IP routing tables and packets operate?',
    options: ['Layer 3 (Network Layer)', 'Layer 1 (Physical Layer)', 'Layer 2 (Data Link MAC frames)', 'Layer 7 (Application Layer)'],
    answer: 'Layer 3 (Network Layer)',
    keywords: ['layer 3', 'network'],
    explanation: 'IP addresses and routers operate at Layer 3; switches/MACs at Layer 2.',
  },
  {
    skillId: SKILL_IDS.ROUTING_SWITCHING,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'How many usable host IPv4 addresses exist in a /26 subnet (255.255.255.192)?',
    options: ['62 usable hosts (64 total minus network and broadcast)', '254 usable hosts', '14 usable hosts', '128 usable hosts'],
    answer: '62 usable hosts (64 total minus network and broadcast)',
    keywords: ['62', '/26'],
    explanation: '6 host bits yield 2^6 = 64 addresses; subtracting network and broadcast leaves 62.',
  },
  {
    skillId: SKILL_IDS.TCP_IP,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Users report they can ping `142.250.190.46` cleanly, but typing `google.com` in a browser fails immediately. What subsystem should you inspect first?',
    options: ['DNS resolution (resolv.conf / DNS server reachability / UDP+TCP port 53)', 'Monitor HDMI cable', 'Hard drive fragmentation', 'ARP table on localhost only'],
    answer: 'DNS resolution (resolv.conf / DNS server reachability / UDP+TCP port 53)',
    keywords: ['dns', 'port 53', 'resolution'],
    explanation: 'Working IP ping paired with broken hostnames points directly to DNS resolution failure.',
  },
  {
    skillId: SKILL_IDS.PACKET_ANALYSIS,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'In Wireshark, seeing repeated `TCP Retransmission` and `TCP Dup ACK` bursts generally indicates what network condition?',
    options: ['Packet loss or severe congestion between sender and receiver causing missing sequence numbers', 'Strong Wi-Fi signal', 'DNS caching worked properly', 'TLS certificate expiration'],
    answer: 'Packet loss or severe congestion between sender and receiver causing missing sequence numbers',
    keywords: ['packet loss', 'congestion', 'retransmission'],
    explanation: 'Duplicate ACKs signal out-of-order arrivals from dropped packets.',
  },
  {
    skillId: SKILL_IDS.ROUTING_SWITCHING,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Why do enterprise networks segment Guest Wi-Fi, Corporate Laptops, and Database Servers onto separate VLANs?',
    options: [],
    answer: 'VLAN segmentation shrinks broadcast domains, enforces firewall ACLs between trust zones, and prevents lateral movement if a guest device is compromised.',
    keywords: ['segmentation', 'broadcast', 'lateral', 'acl', 'isolate', 'security'],
    explanation: 'Segmentation isolates untrusted traffic and enforces policy boundaries.',
  },
]);

addRolePack(ROLE_IDS.DBA, [
  {
    skillId: SKILL_IDS.DATABASE_TUNING,
    type: 'mcq',
    difficulty: 'Intermediate',
    prompt: 'Which PostgreSQL command executes a query and shows actual runtime, row counts, buffer hits, and whether a Sequential Scan or Index Scan ran?',
    options: ['EXPLAIN (ANALYZE, BUFFERS) SELECT ...', 'SHOW TABLES', 'VACUUM FULL ONLY', 'SELECT COUNT(*)'],
    answer: 'EXPLAIN (ANALYZE, BUFFERS) SELECT ...',
    keywords: ['explain', 'analyze', 'buffers'],
    explanation: 'EXPLAIN ANALYZE measures actual execution plans rather than planner estimates alone.',
  },
  {
    skillId: SKILL_IDS.POSTGRESQL,
    type: 'scenario',
    difficulty: 'Intermediate',
    prompt: 'Queries filtering `WHERE user_id = $1 AND status = $2 ORDER BY created_at DESC` scan 2 million rows slowly. Adding which index speeds this query dramatically?',
    options: ['A composite B-tree index on (user_id, status, created_at DESC)', 'A separate index on a boolean column only', 'Deleting the primary key', 'Converting all integers to TEXT'],
    answer: 'A composite B-tree index on (user_id, status, created_at DESC)',
    keywords: ['composite', 'btree', 'index'],
    explanation: 'Matching equality columns first followed by the sort key lets Postgres satisfy filter + sort via a single index scan.',
  },
  {
    skillId: SKILL_IDS.BACKUP_RECOVERY,
    type: 'concept',
    difficulty: 'Intermediate',
    prompt: 'Why does streaming replication (primary -> read replica) NOT substitute for Point-in-Time Recovery (PITR) backups?',
    options: ['Accidental DELETE/DROP statements replicate immediately to the replica; PITR WAL archives let you rewind before the mistake', 'Replicas only store column names', 'PITR doubles CPU clock speed', 'Streaming replication does not copy INSERTs'],
    answer: 'Accidental DELETE/DROP statements replicate immediately to the replica; PITR WAL archives let you rewind before the mistake',
    keywords: ['pitr', 'wal', 'accidental', 'rewind'],
    explanation: 'Replicas protect against hardware crashes; backups/PITR protect against human or software data corruption.',
  },
  {
    skillId: SKILL_IDS.DATABASE_TUNING,
    type: 'practical',
    difficulty: 'Intermediate',
    prompt: 'Why is creating 15 unused indexes on a high-write table harmful?',
    options: ['Every INSERT, UPDATE, and DELETE must update all indexes, increasing write amplification, storage bloat, and vacuum load', 'PostgreSQL drops indexes after 100 rows', 'Indexes break SELECT joins', 'Indexes turn integers into strings'],
    answer: 'Every INSERT, UPDATE, and DELETE must update all indexes, increasing write amplification, storage bloat, and vacuum load',
    keywords: ['write', 'overhead', 'bloat'],
    explanation: 'Index selectively based on real query plans and pg_stat_user_indexes usage.',
  },
  {
    skillId: SKILL_IDS.BACKUP_RECOVERY,
    type: 'short_answer',
    difficulty: 'Intermediate',
    prompt: 'Define RPO and RTO in database disaster recovery planning, and why test restores matter.',
    options: [],
    answer: 'RPO (Recovery Point Objective) is maximum acceptable data loss in time; RTO (Recovery Time Objective) is maximum acceptable downtime to restore service. Untested backups often fail during real outages.',
    keywords: ['rpo', 'rto', 'data loss', 'downtime', 'test', 'restore'],
    explanation: 'A backup is only real once verified via automated restore drills.',
  },
]);

export const ASSESSMENT_BY_ROLE = new Map<string, Assessment>(
  CURATED_ASSESSMENTS.map((a) => [a.roleId, a])
);
export const ASSESSMENT_BY_ID = new Map<string, Assessment>(
  CURATED_ASSESSMENTS.map((a) => [a.id, a])
);
export const QUESTIONS_BY_ASSESSMENT = new Map<string, AssessmentQuestion[]>();
for (const question of CURATED_QUESTIONS) {
  const arr = QUESTIONS_BY_ASSESSMENT.get(question.assessmentId) ?? [];
  arr.push(question);
  QUESTIONS_BY_ASSESSMENT.set(question.assessmentId, arr);
}
