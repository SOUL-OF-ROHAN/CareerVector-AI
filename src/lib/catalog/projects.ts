import type { ProjectCatalogItem, ProjectMilestone } from '@/types/domain';
import { ROLE_IDS } from './careers';

let pIdx = 1;
let mIdx = 1;

function createProject(
  roleId: string,
  slug: string,
  title: string,
  difficulty: ProjectCatalogItem['difficulty'],
  problemStatement: string,
  requiredSkills: string[],
  expectedDurationHours: number,
  techStack: string[],
  expectedDeliverables: string[],
  portfolioValue: string,
  evaluationChecklist: string[],
  milestonesInput: Array<{ title: string; description: string }>
): ProjectCatalogItem {
  const id = `40000000-0000-4000-8000-${String(pIdx++).padStart(12, '0')}`;
  const milestones: ProjectMilestone[] = milestonesInput.map((m, i) => ({
    id: `41000000-0000-4000-8000-${String(mIdx++).padStart(12, '0')}`,
    projectId: id,
    title: m.title,
    description: m.description,
    orderIndex: i + 1,
  }));

  return {
    id,
    roleId,
    slug,
    title,
    difficulty,
    problemStatement,
    requiredSkills,
    expectedDurationHours,
    techStack,
    expectedDeliverables,
    portfolioValue,
    evaluationChecklist,
    milestones,
  };
}

export const CURATED_PROJECTS: ProjectCatalogItem[] = [
  // SOC Analyst L1 Projects (Beginner / Intermediate / Advanced)
  createProject(
    ROLE_IDS.SOC_ANALYST_L1,
    'python-auth-log-parser',
    'Linux Auth Log Brute-Force & Anomaly Detector',
    'Beginner',
    'SOC analysts spend significant shift time triaging SSH brute-force attempts and impossible-login noise. Build a Python CLI parser that ingests Linux /var/log/auth.log samples, extracts failed attempts by source IP, applies sliding-window thresholds, and outputs structured JSON alert tickets.',
    ['Python', 'Security Log Analysis', 'Linux Administration', 'Computer Networking'],
    10,
    ['Python 3', 'Regex / JSON', 'Linux Syslog Samples', 'MITRE ATT&CK Mapping'],
    ['GitHub repository with CLI parser & sample log fixtures', 'Structured JSON alert report mapped to MITRE T1110', 'Unit tests validating false-positive filtering'],
    'Demonstrates hands-on blue-team telemetry parsing and alert triage automation using Python.',
    ['Handles malformed log lines without crashing', 'Flags IPs exceeding configurable threshold within 5-min window', 'Outputs severity, timestamp range, and MITRE technique ID'],
    [
      { title: 'Collect & Sanitize Sample Auth Logs', description: 'Assemble synthetic SSH accepted/failed log entries with normal and brute-force patterns.' },
      { title: 'Implement Regex Event Extractor', description: 'Parse timestamp, username, source IP, port, and auth outcome into typed Python records.' },
      { title: 'Add Sliding-Window Detection Rule', description: 'Flag >=5 failed logins in 120 seconds and export JSON triage summary.' },
      { title: 'Document Investigation Playbook', description: 'Write README with containment checklist and test results.' },
    ]
  ),
  createProject(
    ROLE_IDS.SOC_ANALYST_L1,
    'pcap-beacon-triage-workbench',
    'PCAP Network Anomaly & Phishing Telemetry Lab',
    'Intermediate',
    'Frontline SOC teams correlate DNS queries, HTTP headers, and TCP handshakes to validate C2 beacons or phishing deliveries. Build an investigative notebook and Wireshark display-filter playbook analyzing suspicious packet captures and email headers.',
    ['TCP/IP & Network Protocols', 'Packet Capture & Wireshark Analysis', 'SIEM & Alert Triage', 'Threat Intelligence & IOCs'],
    18,
    ['Wireshark / tshark', 'Python Scapy/PyShark', 'SPF/DKIM/DMARC Inspection', 'Markdown Incident Report'],
    ['Annotated PCAP triage report with IOC table', 'Reusable tshark filter library for DNS/HTTP anomalies', 'Escalation-ready L1 to L2 incident ticket'],
    'Proves ability to move beyond surface SIEM clicks into deep packet and header evidence.',
    ['Identifies suspicious user-agent and periodic beacon intervals', 'Verifies SPF/DKIM/DMARC alignment in email headers', 'Separates benign CDN traffic from anomalous outbound IPs'],
    [
      { title: 'Establish Baseline Traffic Filters', description: 'Create tshark filters for DNS NXDOMAIN spikes and unusual outbound ports.' },
      { title: 'Extract IOCs & Check Beacon Periodicity', description: 'Compute inter-arrival deltas for suspicious HTTP/HTTPS flows.' },
      { title: 'Inspect Phishing Email Headers', description: 'Trace Received hops, Reply-To mismatch, and SPF/DKIM failure.' },
      { title: 'Write L2 Escalation Report', description: 'Summarize timeline, IOCs, and containment actions cleanly.' },
    ]
  ),
  createProject(
    ROLE_IDS.SOC_ANALYST_L1,
    'mini-siem-correlation-dashboard',
    'Full-Stack Mini-SIEM Alert Queue & Incident Playbook Engine',
    'Advanced',
    'Build an end-to-end lightweight SIEM portal that ingests normalized web, firewall, and authentication events, evaluates multi-source correlation rules, tracks alert triage SLA status, and generates structured incident response timelines.',
    ['SIEM & Alert Triage', 'Incident Response', 'Security Log Analysis', 'SQL', 'Python'],
    28,
    ['Python / FastAPI or Next.js', 'PostgreSQL', 'MITRE ATT&CK JSON', 'Detection Rules YAML'],
    ['Live deployed Mini-SIEM dashboard with rule editor', '5 correlation rules covering brute force, scanning, and privilege escalation', 'Exportable post-incident timeline report'],
    'Flagship portfolio proof showing full SOC engineering fluency from telemetry ingestion to incident closure.',
    ['Supports rule severity & false-positive suppression', 'Tracks analyst triage notes & SLA timestamps', 'Includes reproducible replay dataset for demo'],
    [
      { title: 'Design Normalized Event Schema', description: 'Store timestamp, source IP, user, event category, and raw payload.' },
      { title: 'Build YAML Correlation Rule Evaluator', description: 'Detect multi-stage suspicious sequences across log types.' },
      { title: 'Implement Triage Queue UI', description: 'Filter by severity, claim alert, mark True/False positive with rationale.' },
      { title: 'Add Incident Playbook Export', description: 'Generate markdown IR timeline from linked alert evidence.' },
    ]
  ),

  // AI Engineer & ML Engineer Projects
  createProject(
    ROLE_IDS.ML_ENGINEER,
    'iris-tabular-baseline-studio',
    'Reproducible Tabular ML Baseline & Cross-Validation Pipeline',
    'Beginner',
    'Many student ML projects leak test data or skip evaluation rigor. Build an end-to-end scikit-learn Pipeline comparing Logistic Regression, Random Forest, and Gradient Boosting with stratified K-fold cross-validation and confusion-matrix diagnostics.',
    ['Python', 'Statistics & Probability', 'Data Analysis (Pandas & NumPy)', 'Machine Learning'],
    10,
    ['Python', 'Pandas', 'scikit-learn', 'Matplotlib'],
    ['Clean modular Python training script (no notebook leakage)', 'ROC-AUC, F1, and calibration comparison chart', 'Model card explaining feature importance and error cases'],
    'Shows disciplined ML experimentation fundamentals and leak-free preprocessing.',
    ['Uses ColumnTransformer inside Pipeline to prevent leakage', 'Reports 5-fold CV mean and standard deviation', 'Includes deterministic random seed and requirements.txt'],
    [
      { title: 'Exploratory Distribution & Missingness Audit', description: 'Inspect target balance, skew, and missing patterns.' },
      { title: 'Build Leak-Free scikit-learn Pipeline', description: 'Encapsulate scaling and encoding inside CV folds.' },
      { title: 'Compare Models & Tune Hyperparameters', description: 'Log accuracy, F1, ROC-AUC, and confusion matrices.' },
      { title: 'Author Concise Model Card', description: 'Document dataset limits, top features, and failure modes.' },
    ]
  ),
  createProject(
    ROLE_IDS.ML_ENGINEER,
    'churn-prediction-fastapi-service',
    'End-to-End Customer Churn Prediction API & Drift Monitor',
    'Intermediate',
    'Transform an offline ML model into a production inference service. Train a calibrated gradient-boosted churn predictor, wrap it in a typed FastAPI/REST microservice with Pydantic input validation, containerize with Docker, and log prediction confidence distributions.',
    ['Machine Learning', 'Data Analysis (Pandas & NumPy)', 'Linear Algebra', 'MLOps & Model Deployment', 'Docker & Containers'],
    20,
    ['Python', 'scikit-learn', 'FastAPI', 'Docker', 'Pytest'],
    ['Dockerized inference REST API with /predict and /health endpoints', 'Automated tests checking schema validation & latency', 'SHAP/feature attribution summary per prediction'],
    'Proves you can ship reliable ML systems into production rather than stopping inside Jupyter notebooks.',
    ['Rejects out-of-range features with clear 422 errors', 'Container builds cleanly and runs under 150ms p95 latency', 'Persists inference logs for drift tracking'],
    [
      { title: 'Feature Engineering & Calibration', description: 'Train and calibrate classifier on realistic behavioral features.' },
      { title: 'Build Typed Prediction API', description: 'Expose /predict with Zod/Pydantic validation and explanation output.' },
      { title: 'Containerize & Add Integration Tests', description: 'Create Dockerfile and test prediction invariants.' },
      { title: 'Add Feature Drift Summary Endpoint', description: 'Compare live request stats against training baseline quantiles.' },
    ]
  ),
  createProject(
    ROLE_IDS.AI_ENGINEER,
    'grounded-docs-rag-copilot',
    'Grounded Technical Docs RAG Assistant with Eval Harness',
    'Intermediate',
    'Standard LLM wrappers hallucinate undocumented APIs. Build a Retrieval-Augmented Generation assistant backed by pgvector embeddings that cites exact documentation chunks, refuses unsupported answers honestly, and passes a 20-question automated eval suite.',
    ['Python', 'LLM Application Engineering', 'Prompt Design & Evaluation', 'RAG & Vector Retrieval', 'PostgreSQL'],
    22,
    ['TypeScript / Python', 'Google Gemini API', 'PostgreSQL + pgvector', 'Zod Eval Harness'],
    ['Working RAG Q&A interface with inline chunk citations', 'Automated eval script scoring citation faithfulness & refusal accuracy', 'Architecture diagram detailing chunking & retrieval pipeline'],
    'Top-tier AI Engineer proof demonstrating retrieval quality, schema validation, and measurable evaluations.',
    ['Every claim cites source chunk IDs', 'Returns explicit uncertainty when retrieval confidence is low', 'Eval script outputs pass/fail precision metrics'],
    [
      { title: 'Implement Semantic Chunker & Indexer', description: 'Split markdown docs with overlap and store embeddings in pgvector.' },
      { title: 'Build Hybrid Retrieval + Prompt Grounding', description: 'Enforce strict citation JSON schema with Zod validation.' },
      { title: 'Author 20-Case Evaluation Harness', description: 'Test answer relevance, groundedness, and unanswerable refusals.' },
      { title: 'Deploy UI with Latency & Token Telemetry', description: 'Display retrieved sources beside generated answer.' },
    ]
  ),
  createProject(
    ROLE_IDS.AI_ENGINEER,
    'ai-interview-rubric-evaluator',
    'Production Multi-Step AI Career & Code Rubric Agent',
    'Advanced',
    'Build a fault-tolerant server-side AI agent that inspects candidate GitHub repositories and technical answers, validates structured JSON scorecards via Zod, enforces timeouts/retries with deterministic fallback, and tracks evaluation metrics.',
    ['LLM Application Engineering', 'Prompt Design & Evaluation', 'RAG & Vector Retrieval', 'REST APIs & Backend Architecture'],
    26,
    ['Next.js / TypeScript', 'Gemini Structured Output', 'Zod', 'PostgreSQL'],
    ['Live deployed agent application with audit logs', 'Deterministic fallback test suite', 'Latency & schema-validation compliance report'],
    'Demonstrates production AI engineering rigor: retries, strict typing, auditability, and safety.',
    ['Never trusts unvalidated LLM JSON', 'Degrades gracefully when API quota/timeout hits', 'Separates observed repo facts from model commentary'],
    [
      { title: 'Define Strict Zod Output Contracts', description: 'Model scorecard fields, confidence, and evidence citations.' },
      { title: 'Implement Provider Abstraction & Retries', description: 'Wrap Gemini calls with timeout, backoff, and demo fallback.' },
      { title: 'Build Evidence-Grounded Context Builder', description: 'Fetch real repo metadata before scoring.' },
      { title: 'Verify with Automated Regression Tests', description: 'Test malformed JSON recovery and fallback behavior.' },
    ]
  ),

  // Full Stack, Frontend, Backend, Software Eng Projects
  createProject(
    ROLE_IDS.FULLSTACK_DEV,
    'taskflow-saas-nextjs',
    'Multi-User Sprint & Bug Triage App with PostgreSQL RLS',
    'Beginner',
    'Students often build local-only CRUD apps without real authentication or authorization. Create a full-stack sprint tracker with email auth, Row-Level Security isolation, status workflows, and clean loading/error UX.',
    ['HTML & CSS', 'JavaScript', 'React', 'Next.js', 'PostgreSQL', 'Git & Version Control'],
    16,
    ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase'],
    ['Deployed live web app with registration & login', 'SQL migration with RLS isolation policies', 'Playwright test verifying user A cannot read user B tasks'],
    'Demonstrates production full-stack craftsmanship from SQL ownership rules to crisp React UX.',
    ['Enforces server-side Zod validation on every route', 'Mobile-responsive Kanban/list views', 'Zero unauthenticated data leakage'],
    [
      { title: 'Schema Migration & RLS Policies', description: 'Create normalized tasks & projects tables scoped by user_id.' },
      { title: 'Build Validated API & Auth Flow', description: 'Wire signup, login, session checks, and CRUD endpoints.' },
      { title: 'Craft Responsive UI with Optimistic Updates', description: 'Add skeleton loaders, empty states, and accessible forms.' },
      { title: 'Run E2E Isolation Verification', description: 'Test multi-user isolation with Playwright.' },
    ]
  ),
  createProject(
    ROLE_IDS.FRONTEND_DEV,
    'accessible-analytics-design-system',
    'Dark-First SaaS Component Kit & Interactive Telemetry Dashboard',
    'Intermediate',
    'Build a reusable, keyboard-accessible UI component library and responsive analytics workspace featuring sortable/filterable data tables, Recharts visualizations, form validation, and WCAG AA contrast compliance.',
    ['HTML & CSS', 'JavaScript', 'TypeScript', 'React', 'Tailwind CSS', 'Automated Testing (Unit & E2E)'],
    18,
    ['React', 'TypeScript', 'Tailwind CSS', 'Recharts', 'Playwright'],
    ['Live interactive analytics dashboard', 'Reusable Button/Card/Modal/Table primitives with keyboard navigation', 'Lighthouse & Playwright accessibility test run'],
    'Stands out for product polish, strong TypeScript component APIs, and responsive engineering.',
    ['Full keyboard navigation & ARIA labels on interactive controls', 'Zero layout shift across mobile/tablet/desktop viewports', 'Clean separation of chart wrappers and state'],
    [
      { title: 'Design Token & Primitive Layer', description: 'Define spacing, typography, focus rings, and surface variants.' },
      { title: 'Build Filterable Data Table & Forms', description: 'Implement React Hook Form + Zod validation with clear errors.' },
      { title: 'Integrate Responsive Recharts Panels', description: 'Ensure legible dark tooltips and empty-state fallbacks.' },
      { title: 'Audit Responsiveness & Accessibility', description: 'Verify mobile drawer navigation and focus states.' },
    ]
  ),
  createProject(
    ROLE_IDS.BACKEND_DEV,
    'webhook-rate-limited-api',
    'Idempotent Webhook Ingestion & Rate-Limited REST Service',
    'Intermediate',
    'Production backends must handle duplicate webhook deliveries and traffic bursts safely. Build a Node.js/TypeScript REST API with token-bucket rate limiting, idempotency keys in PostgreSQL, structured logging, and OpenAPI docs.',
    ['Node.js', 'REST APIs & Backend Architecture', 'PostgreSQL', 'SQL', 'Docker & Containers'],
    20,
    ['Node.js / TypeScript', 'PostgreSQL', 'Docker', 'Vitest'],
    ['GitHub repo with Docker Compose setup', 'Integration test suite proving idempotent retry safety', 'Benchmark report for rate limiter behavior'],
    'Highlights senior-minded backend reliability patterns prized in backend interviews.',
    ['Prevents duplicate processing on identical idempotency keys', 'Returns standard 429 Retry-After headers', 'Uses parameterized SQL queries everywhere'],
    [
      { title: 'Model Idempotency & Event Tables', description: 'Create unique constraints and transactional inserts.' },
      { title: 'Implement Rate Limiter Middleware', description: 'Enforce per-client sliding window limits.' },
      { title: 'Build Worker Retry Simulation', description: 'Handle transient failures cleanly without duplicate side effects.' },
      { title: 'Write Automated API Integration Tests', description: 'Assert 200/201/409/429 contract behavior.' },
    ]
  ),
  createProject(
    ROLE_IDS.SOFTWARE_ENG,
    'distributed-job-scheduler',
    'Priority Job Queue & Dependency DAG Execution Engine',
    'Advanced',
    'Build a DAG-aware task scheduler in Python or TypeScript that resolves prerequisite dependencies via topological sort, detects cycles, retries failed jobs with exponential backoff, and exposes live execution telemetry.',
    ['Data Structures & Algorithms', 'Python', 'Automated Testing (Unit & E2E)', 'System Design & Scalability'],
    24,
    ['TypeScript or Python', 'Vitest / Pytest', 'SQLite / PostgreSQL'],
    ['Cleanly abstracted scheduler engine library', 'Topological dependency & cycle-detection unit tests', 'CLI / dashboard demonstrating concurrent execution'],
    'Connects classic CS graph algorithms directly to practical distributed backend engineering.',
    ['Detects and rejects cyclic dependency graphs', 'Executes independent nodes concurrently while respecting order', 'Achieves >90% unit test branch coverage'],
    [
      { title: 'Implement Topological DAG Resolver', description: 'Validate dependencies and compute execution waves.' },
      { title: 'Add Worker Pool & Retry Policies', description: 'Handle backoff, timeouts, and dead-letter states.' },
      { title: 'Persist State Across Restarts', description: 'Store job state transitions durably.' },
      { title: 'Stress Test & Benchmark', description: 'Simulate 500-node DAG execution and verify invariants.' },
    ]
  ),

  // Data Analyst & Data Scientist Projects
  createProject(
    ROLE_IDS.DATA_ANALYST,
    'saas-cohort-sql-analytics',
    'SQL & Python SaaS Funnel, Retention & Revenue Diagnostics',
    'Beginner',
    'Product teams need clarity on where users drop off after signup. Analyze a multi-table SaaS event dataset using PostgreSQL CTEs and window functions, then visualize cohort retention curves and actionable growth recommendations in Python.',
    ['SQL', 'Data Analysis (Pandas & NumPy)', 'Statistics & Probability', 'Data Visualization & Storytelling'],
    12,
    ['PostgreSQL', 'Python / Pandas', 'Matplotlib / Seaborn', 'Markdown Brief'],
    ['Reusable SQL analytics script with CTEs & window functions', 'Cohort retention heatmap & funnel conversion visuals', '1-page executive insight memo'],
    'Demonstrates business-focused SQL rigor and clear analytical storytelling.',
    ['Uses window functions (LAG, DENSE_RANK) accurately', 'Defines retention denominator clearly without survivorship bias', 'Highlights concrete product action per drop-off stage'],
    [
      { title: 'Write Core Funnel & Cohort SQL Queries', description: 'Compute D1/D7/D30 retention using PostgreSQL CTEs.' },
      { title: 'Validate Metric Edge Cases in Pandas', description: 'Check duplicate events, timezone boundaries, and nulls.' },
      { title: 'Build Clean Retention Visualizations', description: 'Plot annotated cohort curves and segment splits.' },
      { title: 'Draft Stakeholder Action Memo', description: 'Summarize top 3 bottlenecks and expected impact.' },
    ]
  ),
  createProject(
    ROLE_IDS.DATA_SCIENTIST,
    'ab-test-experimentation-suite',
    'Bayesian & Frequentist A/B Testing & Sequential Peeking Guardrail Tool',
    'Intermediate',
    'Product experiments frequently fail due to underpowered sample sizes or peeking bias. Build an interactive Python experimentation analyzer that computes required sample sizes, runs Welch t-test / chi-square / Mann-Whitney checks, and simulates false-positive inflation from early peeking.',
    ['Statistics & Probability', 'Python', 'Data Analysis (Pandas & NumPy)', 'SQL'],
    18,
    ['Python', 'SciPy / Statsmodels', 'Pandas', 'Streamlit or Next.js'],
    ['GitHub repository with reproducible simulation notebooks & module', 'Power & sample-size calculator script', 'Case study comparing naive peeking vs fixed-horizon testing'],
    'Shows deep statistical judgment valued in Data Scientist interviews.',
    ['Correctly handles continuous vs conversion metrics', 'Quantifies Type I error inflation empirically', 'Applies multiple-testing correction (Benjamini-Hochberg / Bonferroni)'],
    [
      { title: 'Implement Power & MDE Calculator', description: 'Calculate required sample size from baseline and variance.' },
      { title: 'Add Parametric & Non-Parametric Tests', description: 'Support conversion proportions and skewed revenue metrics.' },
      { title: 'Simulate Sequential Peeking Bias', description: 'Demonstrate why stopping early inflates false discoveries.' },
      { title: 'Write Experiment Decision Report', description: 'Document practical vs statistical significance.' },
    ]
  ),

  // Cyber Analyst & Pentester Projects
  createProject(
    ROLE_IDS.CYBER_ANALYST,
    'vulnerability-risk-prioritizer',
    'Automated Nmap Asset Inventory & CVSS Risk Prioritization Engine',
    'Beginner',
    'Security analysts receive hundreds of scanner findings every week. Build a Python tool that parses authorized local lab Nmap XML outputs, maps open services against exposure rules, prioritizes remediation beyond raw CVSS score, and generates an executive hardening checklist.',
    ['Computer Networking', 'Vulnerability Scanning & Assessment', 'Cybersecurity Fundamentals', 'Python'],
    12,
    ['Python', 'Nmap XML Output', 'JSON / Markdown Reports'],
    ['Python parser for Nmap XML fixtures', 'Risk matrix combining exposure + service criticality', 'Hardening checklist for detected services'],
    'Shows pragmatic defensive engineering focused on real risk reduction rather than noisy scanner dumps.',
    ['Parses Nmap XML cleanly without fragile string splitting', 'Distinguishes localhost-only vs exposed network bindings', 'Outputs clear remediation command examples'],
    [
      { title: 'Generate Safe Local Lab Nmap XML', description: 'Scan controlled localhost/Docker target services.' },
      { title: 'Parse Ports, Versions & Banners', description: 'Normalize service findings into structured JSON.' },
      { title: 'Build Contextual Risk Scoring Rubric', description: 'Weight external exposure + unencrypted protocols higher.' },
      { title: 'Generate Actionable Hardening Report', description: 'Provide concrete mitigation steps per finding.' },
    ]
  ),
  createProject(
    ROLE_IDS.PENTESTER,
    'owasp-api-audit-lab',
    'OWASP API Security Audit Lab & Fix Verification Suite',
    'Intermediate',
    'Offensive security engineers must both demonstrate impact safely and validate developer fixes. Set up an intentionally vulnerable local Express/Next.js test API with IDOR, SQL injection, and broken JWT checks, write automated Python verification scripts, and submit clean before/after patches.',
    ['Web Application Security (OWASP)', 'Penetration Testing Methodology', 'REST APIs & Backend Architecture', 'Python'],
    20,
    ['Node.js', 'Python Requests / Pytest', 'OWASP WSTG Checklist'],
    ['Local vulnerable vs patched comparison branches', 'Automated regression security tests proving fix holds', 'Professional pentest report with reproduction & remediation'],
    'Demonstrates ethical offensive rigor paired with practical engineering remediation skills.',
    ['Includes clear authorization/local-lab scope notice', 'Reproduces IDOR and SQLi deterministically in tests', 'Verifies parameterized queries & ownership checks fix flaws'],
    [
      { title: 'Stand Up Isolated Local Target API', description: 'Create sandboxed app with deliberate IDOR & injection bugs.' },
      { title: 'Write Proof-of-Concept Verification Scripts', description: 'Automate detection cleanly without destructive payloads.' },
      { title: 'Implement Defensive Code Fixes', description: 'Enforce strict ownership checks and parameterized queries.' },
      { title: 'Author Client-Ready Security Report', description: 'Include severity, impact, evidence, and verified patch diff.' },
    ]
  ),

  // Cloud, DevOps, Network, DBA Projects
  createProject(
    ROLE_IDS.CLOUD_ENGINEER,
    'terraform-vpc-ha-blueprint',
    'Production-Ready Multi-Tier VPC & Least-Privilege IAM in Terraform',
    'Intermediate',
    'Manual cloud console clicking causes drift and misconfigurations. Author modular Terraform definitions modeling public/private subnets, security groups, least-privilege IAM roles, and encrypted object storage, verified with terraform validate, tflint, and architectural diagrams.',
    ['Cloud Platforms (AWS / GCP)', 'Infrastructure as Code (Terraform)', 'Computer Networking', 'Cybersecurity Fundamentals'],
    18,
    ['Terraform HCL', 'AWS / GCP Architecture', 'GitHub Actions', 'Checkov / tfsec'],
    ['Modular Terraform repository (network, iam, storage modules)', 'Security scan report passing static IaC checks', 'VPC traffic flow & CIDR allocation diagram'],
    'Proves clean IaC modularity and cloud security awareness even on student/free-tier setups.',
    ['Zero hardcoded credentials or overly permissive 0.0.0.0/0 SSH rules', 'Passes terraform fmt & validate in CI', 'Includes clear cost-estimation notes'],
    [
      { title: 'Design CIDR & Subnet Topology', description: 'Separate public load balancer and private app/DB tiers.' },
      { title: 'Author Reusable Terraform Modules', description: 'Parameterize tags, CIDR blocks, and IAM policies.' },
      { title: 'Add Static Security Scanning in CI', description: 'Run validate and IaC misconfiguration checks on PRs.' },
      { title: 'Document Architecture & Cost Guardrails', description: 'Explain failover and teardown procedures.' },
    ]
  ),
  createProject(
    ROLE_IDS.DEVOPS_ENGINEER,
    'cicd-docker-k8s-delivery',
    'Zero-Downtime CI/CD Pipeline with Multi-Stage Docker & Kubernetes Manifests',
    'Intermediate',
    'Build a containerized microservice paired with a complete GitHub Actions pipeline that runs unit tests, builds a minimal non-root multi-stage Docker image, scans dependencies, and deploys rolling updates via Kubernetes manifests with liveness/readiness probes.',
    ['Docker & Containers', 'CI/CD Pipelines', 'Kubernetes', 'Linux Administration', 'Git & Version Control'],
    22,
    ['Docker', 'GitHub Actions', 'Kubernetes YAML / Kind', 'Node.js or Python'],
    ['Multi-stage non-root Dockerfile (<150MB image)', 'GitHub Actions CI/CD workflow with test & lint gates', 'Kubernetes Deployment, Service, HPA & Probe manifests'],
    'Shows complete modern DevOps delivery craftsmanship from commit to orchestrated runtime.',
    ['Container runs as non-root user with healthcheck', 'Readiness probe blocks bad rollout traffic', 'CI fails fast on lint or test errors'],
    [
      { title: 'Optimize Multi-Stage Dockerfile', description: 'Strip dev dependencies and run as non-root user.' },
      { title: 'Configure GitHub Actions Test & Build Gate', description: 'Run automated checks before building artifacts.' },
      { title: 'Write Kubernetes Rolling-Update Manifests', description: 'Configure resource limits, readinessProbe, and HPA.' },
      { title: 'Verify Local Cluster Rollout & Rollback', description: 'Test deployment health and documented rollback.' },
    ]
  ),
  createProject(
    ROLE_IDS.NETWORK_ENGINEER,
    'vlan-subnet-telemetry-toolkit',
    'Enterprise CIDR Subnet Planner & ICMP/DNS Latency Telemetry Monitor',
    'Beginner',
    'Network engineers routinely allocate IPv4 subnets across departments and diagnose intermittent DNS/packet-loss incidents. Build a Python/TypeScript CIDR & VLAN planner paired with a telemetry monitor that logs DNS resolution time, TCP handshake latency, and packet jitter.',
    ['Computer Networking', 'TCP/IP & Network Protocols', 'Routing, Switching & VLANs', 'Packet Capture & Wireshark Analysis'],
    14,
    ['Python', 'ipaddress / socket', 'Wireshark', 'CSV / JSON Telemetry'],
    ['CIDR allocation verifier & overlap detector', 'Live TCP/DNS latency probe outputting CSV/charts', 'Packet capture diagnostic guide'],
    'Combines foundational subnetting fluency with practical network observability.',
    ['Prevents overlapping CIDR block allocations', 'Separates DNS lookup time from TCP connect time', 'Flags packet loss spikes cleanly'],
    [
      { title: 'Build VLSM Subnet Allocation Calculator', description: 'Compute network, broadcast, mask, and usable host ranges.' },
      { title: 'Implement DNS & TCP Handshake Latency Probe', description: 'Measure resolution and SYN-ACK round-trip times.' },
      { title: 'Correlate Findings with Wireshark Trace', description: 'Capture sample retransmissions and document root cause.' },
      { title: 'Package Diagnostic Runbook', description: 'Provide L1/L2 escalation triage checklist.' },
    ]
  ),
  createProject(
    ROLE_IDS.DBA,
    'postgres-explain-tuning-lab',
    'PostgreSQL Query Plan Optimization, Indexing & PITR Backup Benchmark',
    'Intermediate',
    'Slow database queries cripple applications under scale. Seed a 250,000-row PostgreSQL benchmark schema, capture slow sequential scans using EXPLAIN (ANALYZE, BUFFERS), design composite and partial indexes to achieve >10x speedup, and script automated pg_dump/PITR restore verification.',
    ['SQL', 'PostgreSQL', 'Database Indexing & Query Tuning', 'Backup, Replication & Disaster Recovery'],
    18,
    ['PostgreSQL', 'SQL', 'Bash / Python Benchmark Script', 'Docker'],
    ['Reproducible seed & benchmark repository', 'Before/after EXPLAIN ANALYZE execution plan comparison', 'Automated backup-restore checksum verification script'],
    'Demonstrates rare, high-value database internals knowledge and operational reliability.',
    ['Documents index write-overhead trade-offs honestly', 'Verifies restored backup row counts and checksums automatically', 'Includes lock/deadlock diagnostic query toolkit'],
    [
      { title: 'Create 250k-Row Synthetic Workload', description: 'Populate orders, users, and events tables deterministically.' },
      { title: 'Profile Bottlenecks with EXPLAIN ANALYZE', description: 'Capture baseline buffers, seq scans, and execution ms.' },
      { title: 'Apply Composite & Partial Indexes', description: 'Re-benchmark and document index size vs latency wins.' },
      { title: 'Automate Backup & Restore Verification', description: 'Restore into clean schema and assert data integrity.' },
    ]
  ),
];

export const PROJECTS_BY_ROLE = new Map<string, ProjectCatalogItem[]>();
for (const p of CURATED_PROJECTS) {
  const arr = PROJECTS_BY_ROLE.get(p.roleId) ?? [];
  arr.push(p);
  PROJECTS_BY_ROLE.set(p.roleId, arr);
}
export const PROJECT_MAP = new Map<string, ProjectCatalogItem>(CURATED_PROJECTS.map((p) => [p.id, p]));
