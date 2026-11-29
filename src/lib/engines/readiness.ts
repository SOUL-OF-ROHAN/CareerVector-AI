import type {
  AssessmentAttempt,
  PortfolioEvidence,
  Profile,
  ReadinessSnapshot,
  ReadinessWeights,
  Roadmap,
  SkillGapAnalysis,
  SmartNextAction,
  StudentProject,
  StudentSkill,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { proficiencyScore } from './career-dna';

export const DEFAULT_READINESS_WEIGHTS: ReadinessWeights = {
  skillCoverage: 30,
  assessmentPerformance: 25,
  projectCompletion: 20,
  evidenceQuality: 15,
  roadmapCompletion: 10,
};

export function normalizeWeights(weights: ReadinessWeights): ReadinessWeights {
  const total =
    weights.skillCoverage +
    weights.assessmentPerformance +
    weights.projectCompletion +
    weights.evidenceQuality +
    weights.roadmapCompletion;

  if (total <= 0) return DEFAULT_READINESS_WEIGHTS;
  return {
    skillCoverage: Math.round((weights.skillCoverage / total) * 100),
    assessmentPerformance: Math.round((weights.assessmentPerformance / total) * 100),
    projectCompletion: Math.round((weights.projectCompletion / total) * 100),
    evidenceQuality: Math.round((weights.evidenceQuality / total) * 100),
    roadmapCompletion: Math.round((weights.roadmapCompletion / total) * 100),
  };
}

export function computeReadinessSnapshot(params: {
  userId: string;
  profile: Profile;
  skills: StudentSkill[];
  attempts: AssessmentAttempt[];
  studentProjects: StudentProject[];
  evidence: PortfolioEvidence[];
  roadmap: Roadmap | null;
  gapAnalysis: SkillGapAnalysis | null;
  notes?: string;
}): ReadinessSnapshot {
  const {
    userId,
    profile,
    skills,
    attempts,
    studentProjects,
    evidence,
    roadmap,
    gapAnalysis,
    notes = 'Automated readiness recalculation based on verified profile telemetry.',
  } = params;

  const weights = normalizeWeights(profile.readinessWeights ?? DEFAULT_READINESS_WEIGHTS);
  const role = profile.targetRoleId ? CAREER_MAP.get(profile.targetRoleId) : null;
  const studentSkillById = new Map(skills.map((s) => [s.skillId, s]));

  // 1. Required Skill Coverage & Proficiency (0-100)
  let skillCoverageScore = 0;
  if (role && role.skills.length > 0) {
    let totalWeight = 0;
    let earned = 0;
    for (const req of role.skills) {
      totalWeight += req.weight;
      const owned = studentSkillById.get(req.skillId);
      if (owned) {
        const eff = owned.verifiedProficiency ?? owned.selfProficiency;
        const ratio = Math.min(1, proficiencyScore(eff) / Math.max(1, proficiencyScore(req.targetProficiency)));
        const verificationFactor = owned.verifiedProficiency ? 1.0 : 0.72;
        earned += req.weight * ratio * verificationFactor;
      }
    }
    skillCoverageScore = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0;
  } else if (skills.length > 0) {
    skillCoverageScore = Math.min(100, skills.length * 15);
  }

  // 2. Verified Assessment Performance (0-100)
  const completedAttempts = attempts.filter((a) => a.status === 'completed');
  const roleAttempts = role ? completedAttempts.filter((a) => a.roleId === role.id) : completedAttempts;
  const relevantAttempts = roleAttempts.length > 0 ? roleAttempts : completedAttempts;
  const assessmentScore =
    relevantAttempts.length > 0
      ? Math.round(
          relevantAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / relevantAttempts.length
        )
      : 0;

  // 3. Project Completion & Milestones (0-100)
  let projectScore = 0;
  if (studentProjects.length > 0) {
    let sum = 0;
    for (const sp of studentProjects) {
      const totalMilestones = sp.project?.milestones.length ?? 4;
      const doneMilestones = sp.completedMilestoneIds.length;
      const milestoneRatio = totalMilestones > 0 ? doneMilestones / totalMilestones : 0;
      if (sp.status === 'completed') {
        sum += 55;
      } else if (sp.status === 'in_progress') {
        sum += 20 + Math.round(milestoneRatio * 30);
      } else {
        sum += 10;
      }
      if (sp.githubUrl) sum += 10;
      if (sp.liveUrl) sum += 10;
    }
    projectScore = Math.min(100, sum);
  }

  // 4. Evidence Quality (0-100) — rewards verified vs unverified
  let evidenceScore = 0;
  if (evidence.length > 0) {
    let raw = 0;
    for (const ev of evidence) {
      if (ev.verificationStatus === 'github_api_verified' || ev.verificationStatus === 'assessment_verified') {
        raw += 28;
      } else {
        raw += 14;
      }
    }
    evidenceScore = Math.min(100, raw);
  }

  // 5. Roadmap Completion (0-100)
  let roadmapScore = 0;
  if (roadmap) {
    const allTasks = roadmap.phases.flatMap((p) => p.tasks);
    if (allTasks.length > 0) {
      const completed = allTasks.filter((t) => t.status === 'completed').length;
      roadmapScore = Math.round((completed / allTasks.length) * 100);
    }
  }

  const overallScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        (skillCoverageScore * weights.skillCoverage +
          assessmentScore * weights.assessmentPerformance +
          projectScore * weights.projectCompletion +
          evidenceScore * weights.evidenceQuality +
          roadmapScore * weights.roadmapCompletion) /
          100
      )
    )
  );

  const remainingGaps = gapAnalysis
    ? [...gapAnalysis.criticalMissingSkills, ...gapAnalysis.improvingSkills]
        .slice(0, 5)
        .map((g) => `${g.skillName} (${g.gapLevel})`)
    : [];

  return {
    id: `snap-${Date.now()}`,
    userId,
    roleId: role?.id ?? null,
    roleTitle: role?.title ?? 'General Track',
    overallScore,
    skillCoverageScore,
    assessmentScore,
    projectScore,
    evidenceScore,
    roadmapScore,
    weightsUsed: weights,
    remainingGaps,
    notes,
    createdAt: new Date().toISOString(),
  };
}

export function computeSmartNextAction(params: {
  profile: Profile;
  attempts: AssessmentAttempt[];
  gapAnalysis: SkillGapAnalysis | null;
  roadmap: Roadmap | null;
  studentProjects: StudentProject[];
  evidence: PortfolioEvidence[];
}): SmartNextAction {
  const { profile, attempts, gapAnalysis, roadmap, studentProjects, evidence } = params;

  if (!profile.onboardingCompleted) {
    return {
      title: 'Complete Your 7-Step Career DNA Onboarding',
      rationale: 'Your personalized Career Match, Gap Analysis, and Roadmap unlock as soon as onboarding finishes.',
      category: 'onboarding',
      href: '/onboarding',
      estimatedMinutes: 5,
      priorityLabel: 'Critical Focus',
    };
  }

  const role = profile.targetRoleId ? CAREER_MAP.get(profile.targetRoleId) : null;
  const hasRoleAssessment = attempts.some(
    (a) => a.status === 'completed' && (!role || a.roleId === role.id)
  );

  if (!hasRoleAssessment) {
    return {
      title: `Take ${role ? `${role.title} ` : ''}Diagnostic Skill Assessment`,
      rationale: 'Verify your baseline proficiency objectively so your roadmap skips what you already know and focuses on real gaps.',
      category: 'assessment',
      href: '/assessments',
      estimatedMinutes: 12,
      priorityLabel: 'Critical Focus',
    };
  }

  if (roadmap) {
    const tasks = roadmap.phases.flatMap((p) => p.tasks);
    const postponed = tasks.find((t) => t.status === 'postponed');
    const nextPending = tasks.find((t) => t.status === 'in_progress') ?? tasks.find((t) => t.status === 'pending');
    if (postponed) {
      return {
        title: `Recover Postponed Task: ${postponed.title}`,
        rationale: `Resolving postponed tasks or recalculating your ${roadmap.weeklyHours}h/wk plan keeps you aligned with Week ${postponed.weekNumber} milestones.`,
        category: 'task',
        href: '/tasks',
        estimatedMinutes: postponed.estimatedMinutes,
        priorityLabel: 'High Impact',
      };
    }
    if (nextPending) {
      return {
        title: nextPending.title,
        rationale: `Week ${nextPending.weekNumber} (${nextPending.dayLabel}) priority aligned to ${gapAnalysis?.priorityOrder[0] ?? 'your target role'}.`,
        category: 'task',
        href: '/tasks',
        estimatedMinutes: nextPending.estimatedMinutes,
        priorityLabel: 'High Impact',
      };
    }
  }

  if (studentProjects.length === 0) {
    return {
      title: `Start a Gap-Targeted ${role?.title ?? ''} Project`,
      rationale: 'Hands-on implementation converts theoretical concepts into Proof-of-Skill portfolio evidence.',
      category: 'project',
      href: '/projects',
      estimatedMinutes: 45,
      priorityLabel: 'High Impact',
    };
  }

  if (evidence.length === 0) {
    return {
      title: 'Record Portfolio Evidence (GitHub or Lab)',
      rationale: 'Linking verifiable repositories and labs directly increases your Evidence Quality and Readiness scores.',
      category: 'evidence',
      href: '/portfolio',
      estimatedMinutes: 15,
      priorityLabel: 'Momentum Builder',
    };
  }

  return {
    title: 'Generate Weekly Career Review & Capture Readiness Snapshot',
    rationale: 'Synthesize this week’s completed work, skills improved, and next week’s top priorities.',
    category: 'evidence',
    href: '/weekly-review',
    estimatedMinutes: 10,
    priorityLabel: 'Momentum Builder',
  };
}
