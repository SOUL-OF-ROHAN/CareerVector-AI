import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ROLE_IDS } from '@/lib/catalog/careers';
import { SKILL_IDS, SKILL_MAP } from '@/lib/catalog/skills';
import { buildCareerDna } from '@/lib/engines/career-dna';
import { compareCareersWhatIf, computeCareerMatches } from '@/lib/engines/career-match';
import { analyzeSkillGaps } from '@/lib/engines/skill-gap';
import { generateAdaptiveRoadmap, recalculateRoadmapAfterChanges } from '@/lib/engines/roadmap';
import { computeReadinessSnapshot, DEFAULT_READINESS_WEIGHTS } from '@/lib/engines/readiness';
import { executeStructuredAiTask } from '@/lib/ai/provider';
import type { Profile, StudentSkill } from '@/types/domain';

function makeTestProfile(overrides?: Partial<Profile>): Profile {
  const now = new Date().toISOString();
  return {
    id: 'user-test-1',
    email: 'test@student.edu',
    fullName: 'Test Student',
    avatarUrl: null,
    targetRoleId: ROLE_IDS.SOC_ANALYST_L1,
    experienceLevel: 'Beginner',
    preferredIndustries: ['Cybersecurity'],
    weeklyHours: 10,
    targetTimelineWeeks: 12,
    learningPreferences: ['Practical labs', 'Project-based learning'],
    onboardingCompleted: true,
    onboardingStep: 7,
    careerDnaSummary: null,
    readinessWeights: DEFAULT_READINESS_WEIGHTS,
    isDemoAccount: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('Career Intelligence Engines', () => {
  it('ranks aligned career paths cleanly with transparent score breakdown', () => {
    const profile = makeTestProfile({ targetRoleId: ROLE_IDS.ML_ENGINEER });
    const skills: StudentSkill[] = [
      {
        id: 'sk-1',
        userId: profile.id,
        skillId: SKILL_IDS.PYTHON,
        skillName: 'Python',
        selfProficiency: 'Intermediate',
        verifiedProficiency: 'Intermediate',
        evidenceSource: 'Assessment',
        confidenceScore: 82,
        lastVerifiedAt: new Date().toISOString(),
      },
      {
        id: 'sk-2',
        userId: profile.id,
        skillId: SKILL_IDS.BASIC_MATH,
        skillName: 'Foundational Mathematics',
        selfProficiency: 'Intermediate',
        verifiedProficiency: null,
        evidenceSource: 'Coursework',
        confidenceScore: 55,
        lastVerifiedAt: null,
      },
    ];

    const matches = computeCareerMatches({
      userId: profile.id,
      profile,
      education: null,
      skills,
      interests: [
        { id: 'i-1', userId: profile.id, domain: 'Machine Learning', affinityScore: 95 },
        { id: 'i-2', userId: profile.id, domain: 'Artificial Intelligence', affinityScore: 90 },
      ],
      projects: [],
    });

    expect(matches.length).toBe(15);
    const topSlugs = matches.slice(0, 3).map((m) => m.roleSlug);
    expect(topSlugs).toContain('machine-learning-engineer');
    expect(matches[0]!.scoreBreakdown.interestAlignment).toBeGreaterThan(0);
    expect(matches[0]!.whyMatches.length).toBeGreaterThan(20);
  });

  it('distinguishes unverified self-claims from objectively assessed skills and orders prerequisites first', () => {
    const skills: StudentSkill[] = [
      {
        id: 'sk-self',
        userId: 'u-1',
        skillId: SKILL_IDS.SIEM,
        skillName: 'SIEM & Alert Triage',
        selfProficiency: 'Advanced',
        verifiedProficiency: null,
        evidenceSource: 'Self-learning',
        confidenceScore: 40,
        lastVerifiedAt: null,
      },
    ];

    const gap = analyzeSkillGaps({
      userId: 'u-1',
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      skills,
      evidence: [],
    });

    const siemGap = [...gap.improvingSkills, ...gap.criticalMissingSkills].find(
      (g) => g.skillId === SKILL_IDS.SIEM
    );
    expect(siemGap).toBeDefined();
    expect(siemGap?.verifiedProficiency).toBe('Unverified');
    expect(siemGap?.currentSelfProficiency).toBe('Advanced');
    // Unverified self-claim does NOT receive full 'Met' credit without evidence
    expect(siemGap?.gapLevel).not.toBe('Met');

    // Foundational prerequisites (Networking / Linux difficultyOrder=1) precede SIEM (difficultyOrder=3)
    const networkingIdx = gap.priorityOrder.indexOf(SKILL_MAP.get(SKILL_IDS.NETWORKING)!.name);
    const siemIdx = gap.priorityOrder.indexOf(SKILL_MAP.get(SKILL_IDS.SIEM)!.name);
    expect(networkingIdx).toBeGreaterThanOrEqual(0);
    expect(siemIdx).toBeGreaterThan(networkingIdx);
  });

  it('generates individualized roadmap respecting weekly hours and preserves progress when recalculated', () => {
    const profile = makeTestProfile({ weeklyHours: 8, targetTimelineWeeks: 8 });
    const gap = analyzeSkillGaps({
      userId: profile.id,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      skills: [],
      evidence: [],
    });

    const roadmap = generateAdaptiveRoadmap({
      userId: profile.id,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      totalWeeks: 8,
      weeklyHours: 8,
      learningPreferences: ['Practical labs'],
      gapAnalysis: gap,
    });

    expect(roadmap.phases).toHaveLength(4);
    expect(roadmap.totalWeeks).toBe(8);
    expect(roadmap.weeklyHours).toBe(8);

    const firstTask = roadmap.phases[0]!.tasks[0]!;
    firstTask.status = 'completed';
    const secondTask = roadmap.phases[0]!.tasks[1]!;
    secondTask.status = 'postponed';

    const recalc = recalculateRoadmapAfterChanges({
      existing: roadmap,
      gapAnalysis: gap,
      weeklyHours: 12,
      targetTimelineWeeks: 12,
      learningPreferences: ['Practical labs'],
      reason: 'Student increased weekly hours after exams.',
      aiMode: 'demo-deterministic',
    });

    expect(recalc.weeklyHours).toBe(12);
    expect(recalc.totalWeeks).toBe(12);
    expect(recalc.adaptationLog.length).toBe(2);
    expect(recalc.adaptationLog[1]!.reason).toContain('exams');
    const preserved = recalc.phases.flatMap((p) => p.tasks).find((t) => t.title === firstTask.title);
    expect(preserved?.status).toBe('completed');
  });

  it('computes transparent readiness score and What-If career delta', () => {
    const profile = makeTestProfile();
    const dna = buildCareerDna({
      profile,
      education: null,
      skills: [],
      interests: [],
      attempts: [],
      projects: [],
      evidence: [],
    });
    expect(dna.verifiedVsClaimedRatio).toBe(0);

    const gap = analyzeSkillGaps({
      userId: profile.id,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      skills: [],
      evidence: [],
    });
    const snap = computeReadinessSnapshot({
      userId: profile.id,
      profile,
      skills: [],
      attempts: [],
      studentProjects: [],
      evidence: [],
      roadmap: null,
      gapAnalysis: gap,
    });
    expect(snap.overallScore).toBeGreaterThanOrEqual(0);
    expect(snap.overallScore).toBeLessThanOrEqual(100);

    const matches = computeCareerMatches({
      userId: profile.id,
      profile,
      education: null,
      skills: [],
      interests: [],
      projects: [],
    });
    const comparison = compareCareersWhatIf({
      roleAId: ROLE_IDS.SOC_ANALYST_L1,
      roleBId: ROLE_IDS.AI_ENGINEER,
      matches,
      skills: [],
      weeklyHours: 10,
    });
    expect(comparison).not.toBeNull();
    expect(comparison!.additionalSkillsForB.length).toBeGreaterThan(0);
  });

  it('falls back honestly to deterministic demo mode when Gemini API key is absent', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const schema = z.object({ message: z.string() });
    const res = await executeStructuredAiTask({
      serviceName: 'TestService',
      rateLimitKey: 'test-user',
      systemInstruction: 'Test',
      userPrompt: 'Test',
      schema,
      deterministicFallback: () => ({ message: 'Deterministic career insight' }),
    });

    expect(res.aiMode).toBe('demo-deterministic');
    expect(res.data.message).toBe('Deterministic career insight');

    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  });
});
