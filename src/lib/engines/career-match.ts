import type {
  AiExecutionMode,
  CareerInterest,
  CareerMatch,
  CareerRole,
  Education,
  Profile,
  StudentProject,
  StudentSkill,
} from '@/types/domain';
import { CURATED_CAREERS, CAREER_MAP } from '@/lib/catalog/careers';
import { proficiencyScore } from './career-dna';

function interestDomainMatchesRole(interestDomain: string, role: CareerRole): number {
  const norm = interestDomain.toLowerCase();
  const roleDomain = role.domain.toLowerCase();
  const roleTitle = role.title.toLowerCase();

  if (norm === roleDomain) return 1.0;
  if (norm === 'cybersecurity' && (roleDomain.includes('cyber') || roleDomain.includes('network'))) return 0.9;
  if (norm === 'artificial intelligence' && (roleDomain.includes('machine learning') || roleDomain.includes('data science'))) return 0.85;
  if (norm === 'machine learning' && (roleDomain.includes('artificial intelligence') || roleDomain.includes('data science'))) return 0.9;
  if (norm === 'data science' && (roleDomain.includes('machine learning') || roleTitle.includes('analyst'))) return 0.82;
  if (norm === 'cloud computing' && roleDomain.includes('devops')) return 0.85;
  if (norm === 'devops' && roleDomain.includes('cloud')) return 0.85;
  if (norm === 'networking' && (roleDomain.includes('cyber') || roleTitle.includes('cloud'))) return 0.72;
  if (norm === 'software development' && (roleDomain.includes('database') || roleDomain.includes('artificial intelligence'))) return 0.55;
  if (norm === 'ui/ux' && roleTitle.includes('frontend')) return 0.85;
  return 0.15;
}

export function computeCareerMatches(params: {
  userId: string;
  profile: Profile;
  education: Education | null;
  skills: StudentSkill[];
  interests: CareerInterest[];
  projects: StudentProject[];
  aiMode?: AiExecutionMode;
}): CareerMatch[] {
  const { userId, profile, education, skills, interests, projects, aiMode = 'demo-deterministic' } = params;
  const studentSkillById = new Map(skills.map((s) => [s.skillId, s]));

  const matches: CareerMatch[] = CURATED_CAREERS.map((role) => {
    // 1. Interest alignment (0-100)
    let interestAlignment = 40;
    if (interests.length > 0) {
      let bestScore = 0;
      for (const intr of interests) {
        const factor = interestDomainMatchesRole(intr.domain, role);
        const weighted = factor * intr.affinityScore;
        if (weighted > bestScore) bestScore = weighted;
      }
      interestAlignment = Math.round(bestScore);
    }
    if (profile.targetRoleId === role.id) {
      interestAlignment = Math.min(100, Math.max(interestAlignment, 88));
    }

    // 2. Skill overlap & 3. Proficiency readiness
    let totalWeight = 0;
    let overlapWeight = 0;
    let proficiencyWeightedSum = 0;
    const matchingStrengths: string[] = [];
    const missingSkills: string[] = [];

    for (const req of role.skills) {
      totalWeight += req.weight;
      const owned = studentSkillById.get(req.skillId);
      const targetVal = proficiencyScore(req.targetProficiency);

      if (owned) {
        overlapWeight += req.weight;
        const effective = owned.verifiedProficiency ?? owned.selfProficiency;
        const ownedVal = proficiencyScore(effective);
        // Slightly reward verified evidence over self-reported claims
        const evidenceMultiplier = owned.verifiedProficiency ? 1.0 : 0.85;
        const ratio = Math.min(1, ownedVal / Math.max(1, targetVal)) * evidenceMultiplier;
        proficiencyWeightedSum += req.weight * ratio;
        matchingStrengths.push(
          `${req.skillName} (${owned.verifiedProficiency ? `Assessed: ${owned.verifiedProficiency}` : `Self-reported: ${owned.selfProficiency}`})`
        );
      } else if (req.importance !== 'optional') {
        missingSkills.push(`${req.skillName} (Target: ${req.targetProficiency})`);
      }
    }

    const skillOverlap = totalWeight > 0 ? Math.round((overlapWeight / totalWeight) * 100) : 0;
    const proficiencyReadiness = totalWeight > 0 ? Math.round((proficiencyWeightedSum / totalWeight) * 100) : 0;

    // 4. Project relevance (0-100)
    const relevantProjects = projects.filter((p) => {
      if (p.project?.roleId === role.id) return true;
      const reqNames = new Set(role.skills.map((s) => s.skillName.toLowerCase()));
      return (p.project?.requiredSkills ?? []).some((rs) => reqNames.has(rs.toLowerCase()));
    });
    const completedRelevant = relevantProjects.filter((p) => p.status === 'completed').length;
    const activeRelevant = relevantProjects.filter((p) => p.status === 'in_progress').length;
    const projectRelevance = Math.min(100, 20 + completedRelevant * 45 + activeRelevant * 22);

    // 5. Experience & academic fit (0-100)
    let experienceFit = 75;
    const studentLevel = proficiencyScore(profile.experienceLevel);
    const roleLevel = proficiencyScore(role.suggestedExperienceLevel);
    if (studentLevel >= roleLevel) {
      experienceFit = 92;
    } else if (roleLevel - studentLevel === 1) {
      experienceFit = 70;
    } else {
      experienceFit = 52;
    }
    if (education?.branch.toLowerCase().includes('computer') || education?.branch.toLowerCase().includes('it')) {
      experienceFit = Math.min(100, experienceFit + 6);
    }

    // Transparent weighted formula:
    // 30% interestAlignment + 25% skillOverlap + 25% proficiencyReadiness + 10% projectRelevance + 10% experienceFit
    const matchScore = Math.max(
      15,
      Math.min(
        98,
        Math.round(
          interestAlignment * 0.3 +
            skillOverlap * 0.25 +
            proficiencyReadiness * 0.25 +
            projectRelevance * 0.1 +
            experienceFit * 0.1
        )
      )
    );

    const potentialChallenges: string[] = [];
    if (missingSkills.length > 0) {
      potentialChallenges.push(`Requires building ${missingSkills.slice(0, 3).join(', ')} from scratch.`);
    }
    if (skills.every((s) => !s.verifiedProficiency)) {
      potentialChallenges.push('Current skill levels are mostly self-reported; complete an assessment to confirm baseline readiness.');
    }
    if (studentLevel < roleLevel) {
      potentialChallenges.push(`Role typically expects ${role.suggestedExperienceLevel} exposure, requiring foundational ramp-up first.`);
    }
    if (potentialChallenges.length === 0) {
      potentialChallenges.push('Translate foundational coursework into production-grade deployed portfolio evidence.');
    }

    const firstMissing = missingSkills[0]?.split(' (')[0];
    const suggestedFirstAction = firstMissing
      ? `Take the ${role.title} Diagnostic Assessment, then start foundational practice in ${firstMissing}.`
      : `Take the ${role.title} Diagnostic Assessment and launch a beginner portfolio project in ${role.domain}.`;

    const whyMatches =
      `Scored ${matchScore}% via transparent weighting (Interest ${interestAlignment}% · Skill Overlap ${skillOverlap}% · Verified Readiness ${proficiencyReadiness}%). ` +
      (matchingStrengths.length > 0
        ? `Anchored by your existing strength in ${matchingStrengths.slice(0, 2).join(' and ')}.`
        : `Aligned with your declared interest in ${role.domain} and ${profile.weeklyHours}h/wk roadmap pace.`);

    return {
      id: `match-${userId}-${role.slug}`,
      userId,
      roleId: role.id,
      roleTitle: role.title,
      roleSlug: role.slug,
      domain: role.domain,
      matchScore,
      scoreBreakdown: {
        interestAlignment,
        skillOverlap,
        proficiencyReadiness,
        projectRelevance,
        experienceFit,
      },
      whyMatches,
      matchingStrengths: matchingStrengths.length > 0 ? matchingStrengths : ['Interest alignment & CS academic foundation'],
      missingSkills,
      potentialChallenges,
      suggestedFirstAction,
      aiMode,
      computedAt: new Date().toISOString(),
    };
  });

  return matches.sort((a, b) => b.matchScore - a.matchScore);
}

export interface CareerComparisonResult {
  roleA: CareerRole;
  roleB: CareerRole;
  matchA: CareerMatch;
  matchB: CareerMatch;
  sharedSkills: string[];
  additionalSkillsForA: string[];
  additionalSkillsForB: string[];
  estimatedWeeksDelta: number;
  summary: string;
}

export function compareCareersWhatIf(params: {
  roleAId: string;
  roleBId: string;
  matches: CareerMatch[];
  skills: StudentSkill[];
  weeklyHours: number;
}): CareerComparisonResult | null {
  const roleA = CAREER_MAP.get(params.roleAId);
  const roleB = CAREER_MAP.get(params.roleBId);
  const matchA = params.matches.find((m) => m.roleId === params.roleAId);
  const matchB = params.matches.find((m) => m.roleId === params.roleBId);
  if (!roleA || !roleB || !matchA || !matchB) return null;

  const ownedIds = new Set(params.skills.map((s) => s.skillId));
  const aIds = new Set(roleA.skills.map((s) => s.skillId));
  const bIds = new Set(roleB.skills.map((s) => s.skillId));

  const sharedSkills = roleA.skills.filter((s) => bIds.has(s.skillId)).map((s) => s.skillName);
  const additionalSkillsForA = roleA.skills
    .filter((s) => !bIds.has(s.skillId) && !ownedIds.has(s.skillId))
    .map((s) => `${s.skillName} (${s.targetProficiency})`);
  const additionalSkillsForB = roleB.skills
    .filter((s) => !aIds.has(s.skillId) && !ownedIds.has(s.skillId))
    .map((s) => `${s.skillName} (${s.targetProficiency})`);

  const hoursA = matchA.missingSkills.length * 14;
  const hoursB = matchB.missingSkills.length * 14;
  const estimatedWeeksDelta = Math.round((hoursB - hoursA) / Math.max(4, params.weeklyHours));

  const summary =
    `Switching between ${roleA.title} (${matchA.matchScore}% match) and ${roleB.title} (${matchB.matchScore}% match) preserves ${sharedSkills.length} shared core skills (${sharedSkills.slice(0, 3).join(', ') || 'foundational CS'}). ` +
    `Choosing ${roleB.title} shifts ~${Math.abs(estimatedWeeksDelta)} weeks of focused study at ${params.weeklyHours} hrs/week.`;

  return {
    roleA,
    roleB,
    matchA,
    matchB,
    sharedSkills,
    additionalSkillsForA,
    additionalSkillsForB,
    estimatedWeeksDelta,
    summary,
  };
}
