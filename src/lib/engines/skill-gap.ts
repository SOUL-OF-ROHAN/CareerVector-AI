import type {
  AiExecutionMode,
  PortfolioEvidence,
  ProficiencyLevel,
  SkillGapAnalysis,
  SkillGapItem,
  StudentSkill,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { proficiencyScore } from './career-dna';

function estimateGapHours(
  effective: ProficiencyLevel | 'None',
  target: ProficiencyLevel,
  importance: 'required' | 'optional' | 'prerequisite'
): number {
  const curVal = effective === 'None' ? 0 : proficiencyScore(effective);
  const targetVal = proficiencyScore(target);
  const delta = Math.max(0, targetVal - curVal);
  if (delta === 0) return 0;
  const basePerLevel = importance === 'optional' ? 8 : 14;
  return delta * basePerLevel;
}

export function analyzeSkillGaps(params: {
  userId: string;
  roleId: string;
  skills: StudentSkill[];
  evidence: PortfolioEvidence[];
  aiMode?: AiExecutionMode;
}): SkillGapAnalysis {
  const { userId, roleId, skills, evidence, aiMode = 'demo-deterministic' } = params;
  const role = CAREER_MAP.get(roleId);
  if (!role) {
    throw new Error(`Unknown roleId for skill gap analysis: ${roleId}`);
  }

  const studentSkillById = new Map(skills.map((s) => [s.skillId, s]));
  const evidenceBySkill = new Map<string, PortfolioEvidence[]>();
  for (const ev of evidence) {
    const arr = evidenceBySkill.get(ev.skillId) ?? [];
    arr.push(ev);
    evidenceBySkill.set(ev.skillId, arr);
  }

  const strongSkills: SkillGapItem[] = [];
  const criticalMissingSkills: SkillGapItem[] = [];
  const improvingSkills: SkillGapItem[] = [];
  const prerequisiteDependencies: Array<{ skill: string; dependsOn: string[] }> = [];

  for (const req of role.skills) {
    const skillMeta = SKILL_MAP.get(req.skillId);
    const owned = studentSkillById.get(req.skillId);
    const skillEvidence = evidenceBySkill.get(req.skillId) ?? [];
    const hasVerifiedProjectOrAssessment =
      Boolean(owned?.verifiedProficiency) ||
      skillEvidence.some((e) => e.verificationStatus !== 'self_submitted');

    const selfLevel: ProficiencyLevel | 'None' = owned ? owned.selfProficiency : 'None';
    const verifiedLevel: ProficiencyLevel | 'Unverified' = owned?.verifiedProficiency ?? 'Unverified';

    // CRITICAL REQUIREMENT: Do not confuse self-reported skills with objectively assessed skills!
    // Effective level gives full credit to verified proficiency; unverified self-claims are capped conservative
    let effective: ProficiencyLevel | 'None' = 'None';
    if (owned?.verifiedProficiency) {
      effective = owned.verifiedProficiency;
    } else if (owned) {
      effective = owned.selfProficiency === 'Advanced' ? 'Intermediate' : owned.selfProficiency;
    }

    const targetVal = proficiencyScore(req.targetProficiency);
    const effVal = effective === 'None' ? 0 : proficiencyScore(effective);
    const delta = targetVal - effVal;

    const prerequisites = (skillMeta?.prerequisiteSkillIds ?? [])
      .map((pid) => SKILL_MAP.get(pid)?.name)
      .filter((x): x is string => Boolean(x));

    if (prerequisites.length > 0) {
      prerequisiteDependencies.push({
        skill: req.skillName,
        dependsOn: prerequisites,
      });
    }

    let gapLevel: SkillGapItem['gapLevel'] = 'Met';
    if (effVal === 0 && req.importance !== 'optional') {
      gapLevel = 'Critical Gap';
    } else if (delta >= 2) {
      gapLevel = 'Critical Gap';
    } else if (delta === 1) {
      gapLevel = req.importance === 'prerequisite' ? 'Critical Gap' : 'Moderate Gap';
    } else if (!hasVerifiedProjectOrAssessment && effVal > 0) {
      gapLevel = 'Minor Gap';
    }

    const estimatedHours = estimateGapHours(effective, req.targetProficiency, req.importance) +
      (gapLevel === 'Minor Gap' && !hasVerifiedProjectOrAssessment ? 3 : 0);

    let recommendedAction = '';
    if (gapLevel === 'Met') {
      recommendedAction = hasVerifiedProjectOrAssessment
        ? `Verified strength — reinforce via advanced ${role.title} projects.`
        : `Complete a diagnostic check or submit project proof to verify ${req.skillName}.`;
    } else if (effVal === 0) {
      recommendedAction =
        prerequisites.length > 0
          ? `Confirm ${prerequisites[0]} basics first, then complete structured ${req.skillName} labs (${estimatedHours}h est.).`
          : `Start ${req.skillName} fundamentals with hands-on exercises (${estimatedHours}h est.).`;
    } else if (!owned?.verifiedProficiency) {
      recommendedAction = `Verify self-reported ${selfLevel} level via assessment, then bridge from ${effective} to ${req.targetProficiency}.`;
    } else {
      recommendedAction = `Advance from verified ${effective} to ${req.targetProficiency} through targeted practical exercises and portfolio build.`;
    }

    const item: SkillGapItem = {
      skillId: req.skillId,
      skillSlug: req.skillSlug,
      skillName: req.skillName,
      category: req.category,
      currentSelfProficiency: selfLevel,
      verifiedProficiency: verifiedLevel,
      effectiveProficiency: effective,
      targetProficiency: req.targetProficiency,
      gapLevel,
      importance: req.importance,
      prerequisites,
      recommendedAction,
      whyRequired: req.whyRequired,
      estimatedHours,
      priorityRank: 0,
    };

    if (gapLevel === 'Met') {
      strongSkills.push(item);
    } else if (gapLevel === 'Critical Gap') {
      criticalMissingSkills.push(item);
    } else {
      improvingSkills.push(item);
    }
  }

  // Sort gaps respecting prerequisite / foundational difficulty order FIRST, then role weight
  const allGaps = [...criticalMissingSkills, ...improvingSkills].sort((a, b) => {
    const orderA = SKILL_MAP.get(a.skillId)?.difficultyOrder ?? 2;
    const orderB = SKILL_MAP.get(b.skillId)?.difficultyOrder ?? 2;
    if (orderA !== orderB) return orderA - orderB;
    const impRank = (imp: string) => (imp === 'prerequisite' ? 0 : imp === 'required' ? 1 : 2);
    if (impRank(a.importance) !== impRank(b.importance)) {
      return impRank(a.importance) - impRank(b.importance);
    }
    return b.estimatedHours - a.estimatedHours;
  });

  allGaps.forEach((item, index) => {
    item.priorityRank = index + 1;
  });

  const priorityOrder = allGaps.map((g) => g.skillName);
  const estimatedTotalHours = allGaps.reduce((sum, g) => sum + g.estimatedHours, 0);

  const summary =
    `For ${role.title}, you have ${strongSkills.length} strong skills, ${criticalMissingSkills.length} critical missing/foundational gaps, and ${improvingSkills.length} skills needing improvement or objective verification. ` +
    (priorityOrder.length > 0
      ? `Prioritize foundational topics first: ${priorityOrder.slice(0, 4).join(' -> ')} (~${estimatedTotalHours} estimated study hours).`
      : `All target role skills currently meet baseline requirements — focus on advanced projects and evidence verification.`);

  return {
    id: `gap-${userId}-${role.slug}`,
    userId,
    roleId: role.id,
    roleTitle: role.title,
    strongSkills,
    criticalMissingSkills,
    improvingSkills,
    prerequisiteDependencies,
    priorityOrder,
    estimatedTotalHours,
    summary,
    aiMode,
    createdAt: new Date().toISOString(),
  };
}
