import type { LearningResource } from '@/types/domain';
import { SKILL_IDS } from './skills';

let idx = 1;
function res(
  skillId: string,
  title: string,
  provider: string,
  resourceType: LearningResource['resourceType'],
  url: string,
  difficulty: LearningResource['difficulty'],
  estimatedMinutes: number
): LearningResource {
  const id = `30000000-0000-4000-8000-${String(idx++).padStart(12, '0')}`;
  return {
    id,
    skillId,
    title,
    provider,
    resourceType,
    url,
    difficulty,
    estimatedMinutes,
    isFree: true,
  };
}

export const CURATED_RESOURCES: LearningResource[] = [
  res(SKILL_IDS.PYTHON, 'Official Python 3 Tutorial & Data Structures', 'Python Software Foundation', 'documentation', 'https://docs.python.org/3/tutorial/', 'Beginner', 120),
  res(SKILL_IDS.PYTHON, 'Automate Tasks & File Parsing Exercises', 'Python Docs (Standard Library)', 'exercise', 'https://docs.python.org/3/library/index.html', 'Intermediate', 90),
  res(SKILL_IDS.JAVASCRIPT, 'MDN JavaScript Guide & Async Programming', 'MDN Web Docs', 'documentation', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', 'Beginner', 120),
  res(SKILL_IDS.TYPESCRIPT, 'TypeScript Handbook: Narrowing & Generics', 'TypeScript Official Docs', 'documentation', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'Intermediate', 90),
  res(SKILL_IDS.HTML_CSS, 'MDN Responsive Web Design & Flexbox/Grid', 'MDN Web Docs', 'documentation', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout', 'Beginner', 90),
  res(SKILL_IDS.JAVA, 'Java Language Basics & Collections Framework', 'Oracle Java Tutorials', 'documentation', 'https://dev.java/learn/', 'Beginner', 120),
  res(SKILL_IDS.C_LANG, 'ISO C Reference & Memory Pointers Guide', 'cppreference C Documentation', 'documentation', 'https://en.cppreference.com/w/c', 'Beginner', 120),
  res(SKILL_IDS.SQL, 'PostgreSQL SQL Query & Joins Tutorial', 'PostgreSQL Global Development Group', 'documentation', 'https://www.postgresql.org/docs/current/tutorial-sql.html', 'Beginner', 90),
  res(SKILL_IDS.GIT, 'Pro Git Book: Branching & Merge Workflows', 'Git SCM Official Docs', 'documentation', 'https://git-scm.com/book/en/v2', 'Beginner', 75),
  res(SKILL_IDS.DSA, 'Visualizing Algorithms & Graph Traversal Practice', 'VisuAlgo', 'lab', 'https://visualgo.net/en', 'Intermediate', 120),
  res(SKILL_IDS.REACT, 'React Quick Start & State Management Thinking', 'React Official Docs', 'documentation', 'https://react.dev/learn', 'Intermediate', 120),
  res(SKILL_IDS.NEXTJS, 'Next.js App Router & Server Actions Guide', 'Vercel Next.js Docs', 'documentation', 'https://nextjs.org/docs/app', 'Intermediate', 120),
  res(SKILL_IDS.TAILWIND, 'Tailwind CSS Utility-First Styling Guide', 'Tailwind Labs', 'documentation', 'https://tailwindcss.com/docs/styling-with-utility-classes', 'Beginner', 60),
  res(SKILL_IDS.NODEJS, 'Node.js Asynchronous Flow & HTTP Server Docs', 'Node.js Official Docs', 'documentation', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', 'Intermediate', 90),
  res(SKILL_IDS.REST_APIS, 'MDN HTTP Overview, Methods & Status Semantics', 'MDN Web Docs', 'documentation', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', 'Intermediate', 75),
  res(SKILL_IDS.POSTGRESQL, 'PostgreSQL Constraints, Indexes & RLS Guide', 'PostgreSQL Docs', 'documentation', 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html', 'Intermediate', 100),
  res(SKILL_IDS.LINUX, 'Linux Journey: Command Line, Permissions & Logs', 'Linux Journey', 'lab', 'https://linuxjourney.com/', 'Beginner', 120),
  res(SKILL_IDS.NETWORKING, 'Cloudflare Learning Center: How the Internet & DNS Work', 'Cloudflare Learning', 'documentation', 'https://www.cloudflare.com/learning/network-layer/what-is-the-network-layer/', 'Beginner', 75),
  res(SKILL_IDS.TCP_IP, 'IETF RFC 9293 & TCP/IP Protocol Essentials', 'Cloudflare Networking', 'documentation', 'https://www.cloudflare.com/learning/ddos/glossary/tcp-ip/', 'Intermediate', 80),
  res(SKILL_IDS.SECURITY_FUNDAMENTALS, 'NIST Cybersecurity Framework & MITRE ATT&CK Intro', 'MITRE ATT&CK', 'documentation', 'https://attack.mitre.org/resources/', 'Beginner', 90),
  res(SKILL_IDS.SIEM, 'Elastic Security & SIEM Detection Rules Docs', 'Elastic Security Docs', 'lab', 'https://www.elastic.co/guide/en/security/current/detections-overview.html', 'Intermediate', 105),
  res(SKILL_IDS.LOG_ANALYSIS, 'Syslog, Linux Auth Logs & Event Correlation Basics', 'OWASP Logging Cheat Sheet', 'documentation', 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html', 'Intermediate', 75),
  res(SKILL_IDS.INCIDENT_RESPONSE, 'NIST SP 800-61 Computer Security Incident Handling', 'NIST CSRC', 'documentation', 'https://csrc.nist.gov/pubs/sp/800/61/r2/final', 'Beginner', 90),
  res(SKILL_IDS.THREAT_INTELLIGENCE, 'MITRE ATT&CK Tactics & IOC Mapping Guide', 'MITRE ATT&CK', 'documentation', 'https://attack.mitre.org/matrices/enterprise/', 'Intermediate', 75),
  res(SKILL_IDS.VULNERABILITY_SCANNING, 'Nmap Reference Guide: Port Scanning & Host Discovery', 'Nmap.org', 'lab', 'https://nmap.org/book/man.html', 'Intermediate', 90),
  res(SKILL_IDS.WEB_APP_SECURITY, 'OWASP Top 10 Web Application Security Risks', 'OWASP Foundation', 'documentation', 'https://owasp.org/www-project-top-ten/', 'Intermediate', 110),
  res(SKILL_IDS.ETHICAL_HACKING, 'OWASP Web Security Testing Guide (WSTG)', 'OWASP Foundation', 'lab', 'https://owasp.org/www-project-web-security-testing-guide/', 'Intermediate', 120),
  res(SKILL_IDS.BASIC_MATH, 'Khan Academy Calculus & Discrete Math Foundations', 'Khan Academy', 'video', 'https://www.khanacademy.org/math', 'Beginner', 90),
  res(SKILL_IDS.STATISTICS, 'Khan Academy Statistics & Probability Foundations', 'Khan Academy', 'video', 'https://www.khanacademy.org/math/statistics-probability', 'Beginner', 120),
  res(SKILL_IDS.LINEAR_ALGEBRA, '3Blue1Brown Essence of Linear Algebra Series', '3Blue1Brown / Khan Academy', 'video', 'https://www.khanacademy.org/math/linear-algebra', 'Beginner', 120),
  res(SKILL_IDS.DATA_ANALYSIS, 'Pandas User Guide: Indexing, GroupBy & Cleaning', 'PyData Pandas', 'documentation', 'https://pandas.pydata.org/docs/user_guide/index.html', 'Intermediate', 105),
  res(SKILL_IDS.DATA_VISUALIZATION, 'Matplotlib & Exploratory Visual Best Practices', 'Matplotlib Docs', 'documentation', 'https://matplotlib.org/stable/tutorials/index.html', 'Beginner', 75),
  res(SKILL_IDS.MACHINE_LEARNING, 'scikit-learn User Guide: Supervised Learning & Evaluation', 'scikit-learn', 'documentation', 'https://scikit-learn.org/stable/user_guide.html', 'Intermediate', 150),
  res(SKILL_IDS.DEEP_LEARNING, 'PyTorch Official Tutorials: Build & Train Neural Nets', 'PyTorch Foundation', 'lab', 'https://pytorch.org/tutorials/beginner/basics/intro.html', 'Intermediate', 150),
  res(SKILL_IDS.LLM_APIS, 'Google Gemini API Structured Output & Function Calling', 'Google AI for Developers', 'documentation', 'https://ai.google.dev/gemini-api/docs/structured-output', 'Intermediate', 90),
  res(SKILL_IDS.PROMPT_ENGINEERING, 'Google Gemini Prompt Design Strategies', 'Google AI for Developers', 'documentation', 'https://ai.google.dev/gemini-api/docs/prompting-strategies', 'Intermediate', 75),
  res(SKILL_IDS.RAG_VECTOR_DBS, 'pgvector Hybrid Semantic Search Architecture Guide', 'pgvector / PostgreSQL', 'documentation', 'https://github.com/pgvector/pgvector', 'Intermediate', 90),
  res(SKILL_IDS.MLOPS, 'MLflow Model Tracking & Packaging Quickstart', 'MLflow Docs', 'lab', 'https://mlflow.org/docs/latest/getting-started/intro-quickstart/index.html', 'Intermediate', 90),
  res(SKILL_IDS.DOCKER, 'Docker Get Started: Containers, Images & Compose', 'Docker Official Docs', 'lab', 'https://docs.docker.com/get-started/', 'Beginner', 90),
  res(SKILL_IDS.KUBERNETES, 'Kubernetes Basics: Pods, Deployments & Services', 'CNCF Kubernetes Docs', 'lab', 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', 'Intermediate', 120),
  res(SKILL_IDS.CLOUD_AWS_GCP, 'Google Cloud Architecture & AWS Well-Architected Basics', 'AWS Architecture Center', 'documentation', 'https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html', 'Intermediate', 100),
  res(SKILL_IDS.CI_CD, 'GitHub Actions: Building & Testing Workflows', 'GitHub Docs', 'documentation', 'https://docs.github.com/en/actions/get-started/understand-github-actions', 'Beginner', 75),
  res(SKILL_IDS.TERRAFORM, 'HashiCorp Terraform Tutorials: Infrastructure as Code', 'HashiCorp Developer', 'lab', 'https://developer.hashicorp.com/terraform/tutorials', 'Intermediate', 105),
  res(SKILL_IDS.SYSTEM_DESIGN, 'System Design Primer & Distributed Tradeoffs', 'AWS Builders Library', 'documentation', 'https://aws.amazon.com/builders-library/', 'Intermediate', 120),
  res(SKILL_IDS.TESTING_QA, 'Playwright End-to-End Testing & Vitest Guides', 'Playwright Docs', 'documentation', 'https://playwright.dev/docs/intro', 'Beginner', 90),
  res(SKILL_IDS.DATABASE_TUNING, 'PostgreSQL Using EXPLAIN & Index Types', 'PostgreSQL Docs', 'documentation', 'https://www.postgresql.org/docs/current/using-explain.html', 'Intermediate', 90),
  res(SKILL_IDS.BACKUP_RECOVERY, 'PostgreSQL Backup, Restore & PITR Operations', 'PostgreSQL Docs', 'documentation', 'https://www.postgresql.org/docs/current/backup.html', 'Intermediate', 90),
  res(SKILL_IDS.PACKET_ANALYSIS, 'Wireshark User Guide: Capture & Display Filters', 'Wireshark Foundation', 'lab', 'https://www.wireshark.org/docs/wsug_html_chunked/', 'Intermediate', 90),
  res(SKILL_IDS.ROUTING_SWITCHING, 'Subnetting, CIDR & Switching Fundamentals', 'Cloudflare Learning', 'documentation', 'https://www.cloudflare.com/learning/network-layer/what-is-a-subnet/', 'Intermediate', 90),
];

export const RESOURCES_BY_SKILL = new Map<string, LearningResource[]>();
for (const r of CURATED_RESOURCES) {
  const arr = RESOURCES_BY_SKILL.get(r.skillId) ?? [];
  arr.push(r);
  RESOURCES_BY_SKILL.set(r.skillId, arr);
}
