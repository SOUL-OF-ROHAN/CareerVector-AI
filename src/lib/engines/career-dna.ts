import type {
  AiExecutionMode,
  AssessmentAttempt,
  CareerDnaSummary,
  CareerInterest,
  Education,
  PortfolioEvidence,
  Profile,
  StudentProject,
  StudentSkill,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { SKILL_MAP } from '@/lib/catalog/skills';

const PROFICIENCY_VALUE = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
} as const;

export function proficiencyScore(level: 'Beginner' | 'Intermediate' | 'Advanced' | null | undefined): number {
  if (!level) return 0;
  return PROFICIENCY_VALUE[level];
}

export function buildCareerDna(params: {
  profile: Profile;
  education: Education | null;
  skills: StudentSkill[];
  interests: CareerInterest[];
  attempts: AssessmentAttempt[];
  projects: StudentProject[];
  evidence: PortfolioEvidence[];
  aiMode?: AiExecutionMode;
}): CareerDnaSummary {
  const { profile, education, skills, interests, attempts, projects, evidence, aiMode = 'demo-deterministic' } = params;

  const targetRole = profile.targetRoleId ? CAREER_MAP.get(profile.targetRoleId) : null;
  const topInterest = [...interests].sort((a, b) => b.affinityScore - a.affinityScore)[0]?.domain ?? 'Software Engineering';

  const domainScores = new Map<string, { sum: number; count: number }>();
  for (const s of skills) {
    const meta = SKILL_MAP.get(s.skillId);
    const cat = s.skillCategory || meta?.category || 'General';
    const base = proficiencyScore(s.verifiedProficiency ?? s.selfProficiency) * 28;
    const verificationBonus = s.verifiedProficiency ? 16 : 0;
    const cur = domainScores.get(cat) ?? { sum: 0, count: 0 };
    cur.sum += Math.min(100, base + verificationBonus);
    cur.count += 1;
    domainScores.set(cat, cur);
  }

  for (const interest of interests) {
    const cur = domainScores.get(interest.domain) ?? { sum: 0, count: 0 };
    cur.sum += Math.round(interest.affinityScore * 0.65);
    cur.count += 1;
    domainScores.set(interest.domain, cur);
  }

  const topCapabilityDomains = Array.from(domainScores.entries())
    .map(([domain, val]) => ({
      domain,
      score: Math.min(100, Math.round(val.sum / Math.max(1, val.count))),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const verifiedSkillsCount = skills.filter((s) => s.verifiedProficiency !== null).length;
  const verifiedVsClaimedRatio = skills.length > 0 ? Math.round((verifiedSkillsCount / skills.length) * 100) : 0;

  const strongestProofAreas: string[] = [];
  for (const s of skills) {
    if (s.verifiedProficiency) {
      strongestProofAreas.push(`${s.skillName ?? SKILL_MAP.get(s.skillId)?.name ?? 'Skill'} (Assessed: ${s.verifiedProficiency})`);
    }
  }
  for (const p of projects.filter((pr) => pr.status === 'completed' || pr.githubUrl)) {
    if (p.project?.title) {
      strongestProofAreas.push(`Project: ${p.project.title}`);
    }
  }
  for (const ev of evidence.filter((e) => e.verificationStatus !== 'self_submitted')) {
    strongestProofAreas.push(`Verified Evidence: ${ev.title}`);
  }
  if (strongestProofAreas.length === 0 && skills.length > 0) {
    strongestProofAreas.push(
      `Self-reported foundation in ${skills
        .slice(0, 3)
        .map((s) => s.skillName ?? SKILL_MAP.get(s.skillId)?.name ?? 'Core Skill')
        .join(', ')} (pending assessment verification)`
    );
  }

  const academicAnchor = education
    ? `${education.degree} ${education.branch} · ${education.currentYear} (Grad ${education.graduationYear})`
    : 'Academic profile pending completion';

  const archetypeTitle =
    targetRole
      ? `${profile.experienceLevel} ${targetRole.domain} Builder`
      : `${profile.experienceLevel} ${topInterest} Explorer`;

  const completedAttempts = attempts.filter((a) => a.status === 'completed').length;
  const headline = targetRole
    ? `Oriented toward ${targetRole.title} at ${profile.weeklyHours} hrs/week over ${profile.targetTimelineWeeks} weeks, anchored by ${skills.length} tracked skills (${verifiedSkillsCount} objectively assessed).`
    : `Exploring ${topInterest} across ${skills.length} tracked skills with ${profile.weeklyHours} hrs/week availability.`;

  const learningStyleProfile =
    profile.learningPreferences.length > 0
      ? profile.learningPreferences.join(' + ')
      : 'Practical labs + Project-based learning';

  const nextStrategicPivot =
    completedAttempts === 0
      ? `Complete your baseline ${targetRole?.title ?? topInterest} skill assessment so readiness metrics reflect verified capability rather than self-claims alone.`
      : verifiedVsClaimedRatio < 50
        ? `Convert remaining self-reported skills into verified evidence through targeted assessments and portfolio project submissions.`
        : `Advance to intermediate ${targetRole?.title ?? topInterest} project deliverables and close remaining critical skill gaps.`;

  return {
    archetypeTitle,
    headline,
    academicAnchor,
    topCapabilityDomains,
    verifiedVsClaimedRatio,
    strongestProofAreas: strongestProofAreas.slice(0, 5),
    learningStyleProfile,
    nextStrategicPivot,
    generatedAt: new Date().toISOString(),
    aiMode,
  };
}
