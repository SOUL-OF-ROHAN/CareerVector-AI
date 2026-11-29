import { z } from 'zod';
import type {
  AiExecutionMode,
  AssessmentQuestion,
  CareerInterest,
  CareerMatch,
  Education,
  PortfolioEvidence,
  Profile,
  ProjectCatalogItem,
  ReadinessSnapshot,
  Roadmap,
  SkillGapAnalysis,
  StudentProject,
  StudentSkill,
  WeeklyReview,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { PROJECTS_BY_ROLE, CURATED_PROJECTS } from '@/lib/catalog/projects';
import { CURATED_RESOURCES } from '@/lib/catalog/resources';
import { computeCareerMatches } from '@/lib/engines/career-match';
import { analyzeSkillGaps } from '@/lib/engines/skill-gap';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';
import { computeSmartNextAction } from '@/lib/engines/readiness';
import { executeStructuredAiTask } from './provider';

// ============================================================================
// 1. CareerRecommendationService
// ============================================================================
const CareerRecommendationOutputSchema = z.object({
  topRecommendations: z.array(
    z.object({
      roleSlug: z.string(),
      whyMatches: z.string().min(10),
      potentialChallenges: z.array(z.string()).min(1).max(3),
      suggestedFirstAction: z.string().min(10),
    })
  ),
});

export async function runCareerRecommendationService(params: {
  userId: string;
  profile: Profile;
  education: Education | null;
  skills: StudentSkill[];
  interests: CareerInterest[];
  projects: StudentProject[];
}): Promise<{ matches: CareerMatch[]; aiMode: AiExecutionMode; note?: string }> {
  const baseMatches = computeCareerMatches({ ...params, aiMode: 'demo-deterministic' });
  const topThree = baseMatches.slice(0, 3);

  const aiResult = await executeStructuredAiTask({
    serviceName: 'CareerRecommendationService',
    rateLimitKey: params.userId,
    systemInstruction:
      'You are CareerVector AI CareerRecommendationService. Refine explainable reasoning for the top 3 matched roles using ONLY the student profile and transparent breakdown provided. Never guarantee employment or invent fake salaries/URLs.',
    userPrompt: JSON.stringify({
      education: params.education,
      experienceLevel: params.profile.experienceLevel,
      weeklyHours: params.profile.weeklyHours,
      skills: params.skills.map((s) => ({
        name: s.skillName,
        self: s.selfProficiency,
        verified: s.verifiedProficiency,
        source: s.evidenceSource,
      })),
      interests: params.interests.map((i) => i.domain),
      topThree: topThree.map((m) => ({
        roleSlug: m.roleSlug,
        roleTitle: m.roleTitle,
        matchScore: m.matchScore,
        scoreBreakdown: m.scoreBreakdown,
        matchingStrengths: m.matchingStrengths,
        missingSkills: m.missingSkills,
      })),
    }),
    schema: CareerRecommendationOutputSchema,
    deterministicFallback: () => ({
      topRecommendations: topThree.map((m) => ({
        roleSlug: m.roleSlug,
        whyMatches: m.whyMatches,
        potentialChallenges: m.potentialChallenges,
        suggestedFirstAction: m.suggestedFirstAction,
      })),
    }),
  });

  const refinementMap = new Map(aiResult.data.topRecommendations.map((r) => [r.roleSlug, r]));
  const merged = baseMatches.map((m) => {
    const ref = refinementMap.get(m.roleSlug);
    if (!ref) return { ...m, aiMode: aiResult.aiMode };
    return {
      ...m,
      whyMatches: ref.whyMatches,
      potentialChallenges: ref.potentialChallenges,
      suggestedFirstAction: ref.suggestedFirstAction,
      aiMode: aiResult.aiMode,
    };
  });

  return { matches: merged, aiMode: aiResult.aiMode, note: aiResult.note };
}

// ============================================================================
// 2. SkillAssessmentService (Evaluation + Adaptive Explanation)
// ============================================================================
const ShortAnswerGradeSchema = z.object({
  scoreRatio: z.number().min(0).max(1),
  isCorrect: z.boolean(),
  feedback: z.string().min(8),
});

export async function evaluateAssessmentAnswer(params: {
  userId: string;
  question: AssessmentQuestion;
  userAnswer: string;
}): Promise<{
  isCorrect: boolean;
  pointsEarned: number;
  feedback: string;
  aiMode: AiExecutionMode;
}> {
  const { userId, question, userAnswer } = params;
  const trimmed = userAnswer.trim();

  if (question.questionType !== 'short_answer') {
    const isCorrect = trimmed.toLowerCase() === question.correctAnswer.trim().toLowerCase();
    return {
      isCorrect,
      pointsEarned: isCorrect ? 1 : 0,
      feedback: isCorrect
        ? `Correct. ${question.explanation}`
        : `Expected "${question.correctAnswer}". ${question.explanation}`,
      aiMode: 'demo-deterministic',
    };
  }

  // Short-answer evaluation: keyword rubric baseline + optional Gemini semantic grading
  const normalized = trimmed.toLowerCase();
  const matchedKeywords = question.rubricKeywords.filter((kw) =>
    normalized.includes(kw.toLowerCase())
  );
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const rubricRatio =
    question.rubricKeywords.length > 0
      ? Math.min(1, matchedKeywords.length / Math.max(2, Math.ceil(question.rubricKeywords.length * 0.45)))
      : wordCount >= 8
        ? 0.75
        : 0.25;

  const deterministicEval = () => {
    const pass = rubricRatio >= 0.5 && wordCount >= 5;
    const points = Number((wordCount < 4 ? 0 : Math.min(1, rubricRatio)).toFixed(2));
    return {
      scoreRatio: points,
      isCorrect: pass,
      feedback:
        wordCount < 5
          ? `Answer too brief for evidence credit. Key concepts expected: ${question.rubricKeywords.slice(0, 4).join(', ')}. ${question.explanation}`
          : pass
            ? `Strong explanation covering ${matchedKeywords.slice(0, 3).join(', ')}. ${question.explanation}`
            : `Partially covered (${matchedKeywords.join(', ') || 'limited rubric concepts'}). Reinforce: ${question.explanation}`,
    };
  };

  const aiResult = await executeStructuredAiTask({
    serviceName: 'SkillAssessmentService',
    rateLimitKey: userId,
    systemInstruction:
      'Grade a student technical short-answer strictly against the rubric and reference answer. Return scoreRatio (0..1), isCorrect (>=0.6), and concise constructive feedback.',
    userPrompt: JSON.stringify({
      prompt: question.prompt,
      referenceAnswer: question.correctAnswer,
      rubricKeywords: question.rubricKeywords,
      studentAnswer: trimmed,
    }),
    schema: ShortAnswerGradeSchema,
    deterministicFallback: deterministicEval,
  });

  return {
    isCorrect: aiResult.data.isCorrect,
    pointsEarned: Number(aiResult.data.scoreRatio.toFixed(2)),
    feedback: aiResult.data.feedback,
    aiMode: aiResult.aiMode,
  };
}

// ============================================================================
// 3. SkillGapAnalysisService
// ============================================================================
const SkillGapSummarySchema = z.object({
  summary: z.string().min(20),
  actionOverrides: z.array(
    z.object({
      skillSlug: z.string(),
      recommendedAction: z.string().min(10),
    })
  ),
});

export async function runSkillGapAnalysisService(params: {
  userId: string;
  roleId: string;
  skills: StudentSkill[];
  evidence: PortfolioEvidence[];
}): Promise<{ analysis: SkillGapAnalysis; aiMode: AiExecutionMode; note?: string }> {
  const base = analyzeSkillGaps({ ...params, aiMode: 'demo-deterministic' });

  const aiResult = await executeStructuredAiTask({
    serviceName: 'SkillGapAnalysisService',
    rateLimitKey: params.userId,
    systemInstruction:
      'You are SkillGapAnalysisService. Summarize verified vs self-reported skill gaps for the target role, always prioritizing foundational prerequisites before advanced topics. Never confuse unverified self-claims with verified proficiency.',
    userPrompt: JSON.stringify({
      roleTitle: base.roleTitle,
      strongCount: base.strongSkills.length,
      criticalGaps: base.criticalMissingSkills.map((g) => ({
        skillSlug: g.skillSlug,
        skillName: g.skillName,
        self: g.currentSelfProficiency,
        verified: g.verifiedProficiency,
        target: g.targetProficiency,
        prerequisites: g.prerequisites,
      })),
      improving: base.improvingSkills.map((g) => ({
        skillSlug: g.skillSlug,
        skillName: g.skillName,
        self: g.currentSelfProficiency,
        verified: g.verifiedProficiency,
        target: g.targetProficiency,
      })),
      priorityOrder: base.priorityOrder,
    }),
    schema: SkillGapSummarySchema,
    deterministicFallback: () => ({
      summary: base.summary,
      actionOverrides: [...base.criticalMissingSkills, ...base.improvingSkills].map((g) => ({
        skillSlug: g.skillSlug,
        recommendedAction: g.recommendedAction,
      })),
    }),
  });

  const actionMap = new Map(aiResult.data.actionOverrides.map((a) => [a.skillSlug, a.recommendedAction]));
  const applyOverride = <T extends { skillSlug: string; recommendedAction: string }>(arr: T[]) =>
    arr.map((item) => ({
      ...item,
      recommendedAction: actionMap.get(item.skillSlug) ?? item.recommendedAction,
    }));

  return {
    analysis: {
      ...base,
      criticalMissingSkills: applyOverride(base.criticalMissingSkills),
      improvingSkills: applyOverride(base.improvingSkills),
      summary: aiResult.data.summary,
      aiMode: aiResult.aiMode,
    },
    aiMode: aiResult.aiMode,
    note: aiResult.note,
  };
}

// ============================================================================
// 4. RoadmapGenerationService
// ============================================================================
const RoadmapRefinementSchema = z.object({
  title: z.string().min(6),
  phaseRefinements: z.array(
    z.object({
      phaseNumber: z.number().int().min(1).max(4),
      objective: z.string().min(10),
      expectedOutcome: z.string().min(10),
    })
  ),
});

export async function runRoadmapGenerationService(params: {
  userId: string;
  profile: Profile;
  gapAnalysis: SkillGapAnalysis;
  adaptationReason?: string;
}): Promise<{ roadmap: Roadmap; aiMode: AiExecutionMode; note?: string }> {
  const roleId = params.gapAnalysis.roleId;
  const baseRoadmap = generateAdaptiveRoadmap({
    userId: params.userId,
    roleId,
    totalWeeks: params.profile.targetTimelineWeeks,
    weeklyHours: params.profile.weeklyHours,
    learningPreferences: params.profile.learningPreferences,
    gapAnalysis: params.gapAnalysis,
    aiMode: 'demo-deterministic',
    adaptationReason: params.adaptationReason,
  });

  const aiResult = await executeStructuredAiTask({
    serviceName: 'RoadmapGenerationService',
    rateLimitKey: params.userId,
    systemInstruction:
      'You are RoadmapGenerationService. Personalize the phase objectives and expected outcomes to match the student weekly hours, timeline, learning preferences, and specific skill gaps. Keep concise and actionable.',
    userPrompt: JSON.stringify({
      roleTitle: baseRoadmap.roleTitle,
      weeklyHours: baseRoadmap.weeklyHours,
      totalWeeks: baseRoadmap.totalWeeks,
      learningPreferences: params.profile.learningPreferences,
      priorityOrder: params.gapAnalysis.priorityOrder,
      phases: baseRoadmap.phases.map((p) => ({
        phaseNumber: p.phaseNumber,
        weekStart: p.weekStart,
        weekEnd: p.weekEnd,
        focusSkills: p.focusSkills,
        objective: p.objective,
        expectedOutcome: p.expectedOutcome,
      })),
    }),
    schema: RoadmapRefinementSchema,
    deterministicFallback: () => ({
      title: baseRoadmap.title,
      phaseRefinements: baseRoadmap.phases.map((p) => ({
        phaseNumber: p.phaseNumber,
        objective: p.objective,
        expectedOutcome: p.expectedOutcome,
      })),
    }),
  });

  const refMap = new Map(aiResult.data.phaseRefinements.map((p) => [p.phaseNumber, p]));
  const updatedPhases = baseRoadmap.phases.map((p) => {
    const ref = refMap.get(p.phaseNumber);
    return ref ? { ...p, objective: ref.objective, expectedOutcome: ref.expectedOutcome } : p;
  });

  const lastLog = baseRoadmap.adaptationLog[0];
  return {
    roadmap: {
      ...baseRoadmap,
      title: aiResult.data.title,
      generationMode: aiResult.aiMode,
      phases: updatedPhases,
      adaptationLog: lastLog ? [{ ...lastLog, aiMode: aiResult.aiMode }] : [],
    },
    aiMode: aiResult.aiMode,
    note: aiResult.note,
  };
}

// ============================================================================
// 5. ProjectRecommendationService
// ============================================================================
const ProjectRecSchema = z.object({
  recommendations: z.array(
    z.object({
      slug: z.string(),
      gapRationale: z.string().min(10),
    })
  ),
});

export interface PersonalizedProjectRecommendation {
  project: ProjectCatalogItem;
  gapMatchCount: number;
  matchedGaps: string[];
  gapRationale: string;
}

export async function runProjectRecommendationService(params: {
  userId: string;
  roleId: string;
  gapAnalysis: SkillGapAnalysis | null;
}): Promise<{
  items: PersonalizedProjectRecommendation[];
  aiMode: AiExecutionMode;
  note?: string;
}> {
  const roleProjects = PROJECTS_BY_ROLE.get(params.roleId) ?? [];
  const otherProjects = CURATED_PROJECTS.filter((p) => p.roleId !== params.roleId);
  const orderedCatalog = [...roleProjects, ...otherProjects];

  const gapNames = new Set(
    [
      ...(params.gapAnalysis?.criticalMissingSkills ?? []),
      ...(params.gapAnalysis?.improvingSkills ?? []),
    ].map((g) => g.skillName.toLowerCase())
  );

  const scored = orderedCatalog.map((proj) => {
    const matchedGaps = proj.requiredSkills.filter((rs) => gapNames.has(rs.toLowerCase()));
    const roleBonus = proj.roleId === params.roleId ? 10 : 0;
    const score = roleBonus + matchedGaps.length * 3;
    return {
      project: proj,
      gapMatchCount: matchedGaps.length,
      matchedGaps,
      score,
      gapRationale:
        matchedGaps.length > 0
          ? `Directly targets your active gaps in ${matchedGaps.join(', ')} at ${proj.difficulty} scope (~${proj.expectedDurationHours}h).`
          : `Reinforces ${proj.roleId === params.roleId ? 'target role' : 'cross-domain'} execution using ${proj.techStack.slice(0, 3).join(', ')}.`,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const topCandidates = scored.slice(0, 6);

  const aiResult = await executeStructuredAiTask({
    serviceName: 'ProjectRecommendationService',
    rateLimitKey: params.userId,
    systemInstruction:
      'Explain concisely why each curated project addresses the student’s specific skill gaps. Only reference project slugs provided.',
    userPrompt: JSON.stringify({
      priorityGaps: params.gapAnalysis?.priorityOrder ?? [],
      candidates: topCandidates.map((c) => ({
        slug: c.project.slug,
        title: c.project.title,
        difficulty: c.project.difficulty,
        matchedGaps: c.matchedGaps,
        defaultRationale: c.gapRationale,
      })),
    }),
    schema: ProjectRecSchema,
    deterministicFallback: () => ({
      recommendations: topCandidates.map((c) => ({
        slug: c.project.slug,
        gapRationale: c.gapRationale,
      })),
    }),
  });

  const rationaleMap = new Map(aiResult.data.recommendations.map((r) => [r.slug, r.gapRationale]));
  return {
    items: scored.map((item) => ({
      project: item.project,
      gapMatchCount: item.gapMatchCount,
      matchedGaps: item.matchedGaps,
      gapRationale: rationaleMap.get(item.project.slug) ?? item.gapRationale,
    })),
    aiMode: aiResult.aiMode,
    note: aiResult.note,
  };
}

// ============================================================================
// 6. CareerMentorService (Grounded Contextual Coach)
// ============================================================================
const MentorOutputSchema = z.object({
  reply: z.string().min(15),
  actionableSteps: z.array(z.string()).min(1).max(4),
  referencedSkills: z.array(z.string()).max(5),
});

export async function runCareerMentorService(params: {
  userId: string;
  question: string;
  profile: Profile;
  education: Education | null;
  skills: StudentSkill[];
  matches: CareerMatch[];
  gapAnalysis: SkillGapAnalysis | null;
  roadmap: Roadmap | null;
  studentProjects: StudentProject[];
  evidence: PortfolioEvidence[];
  latestReadiness: ReadinessSnapshot | null;
  history: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
}): Promise<{
  reply: string;
  actionableSteps: string[];
  referencedSkills: string[];
  aiMode: AiExecutionMode;
  model: string;
  note?: string;
}> {
  const targetRole = params.profile.targetRoleId ? CAREER_MAP.get(params.profile.targetRoleId) : null;
  const allTasks = params.roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const completedTasks = allTasks.filter((t) => t.status === 'completed');
  const postponedTasks = allTasks.filter((t) => t.status === 'postponed');
  const pendingTasks = allTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const nextTask = pendingTasks[0];

  const smartAction = computeSmartNextAction({
    profile: params.profile,
    attempts: [],
    gapAnalysis: params.gapAnalysis,
    roadmap: params.roadmap,
    studentProjects: params.studentProjects,
    evidence: params.evidence,
  });

  const allowedResourceUrls = CURATED_RESOURCES.slice(0, 12).map((r) => `${r.title}: ${r.url}`);

  const deterministicMentor = () => {
    const q = params.question.toLowerCase();
    const topGap = params.gapAnalysis?.criticalMissingSkills[0] ?? params.gapAnalysis?.improvingSkills[0];
    const topRoleProjects = targetRole ? PROJECTS_BY_ROLE.get(targetRole.id) ?? [] : [];
    const activeProj = params.studentProjects.find((p) => p.status !== 'completed')?.project ?? topRoleProjects[0];

    if (q.includes('today') || q.includes('this week') || q.includes('next')) {
      return {
        reply:
          `Based on your ${targetRole?.title ?? 'active'} profile (${params.profile.weeklyHours} hrs/week), your top focus right now is: ${nextTask ? `"${nextTask.title}" (Week ${nextTask.weekNumber}, ${nextTask.estimatedMinutes} min)` : smartAction.title}. ` +
          `You have completed ${completedTasks.length} of ${allTasks.length} roadmap tasks` +
          (postponedTasks.length > 0 ? ` and have ${postponedTasks.length} postponed task(s) to recover.` : '.'),
        actionableSteps: [
          nextTask ? `Complete "${nextTask.title}" (${nextTask.dayLabel})` : smartAction.title,
          topGap ? `Close priority gap in ${topGap.skillName} (${topGap.recommendedAction})` : 'Capture a readiness snapshot after finishing today’s task.',
          activeProj ? `Advance milestone on "${activeProj.title}"` : 'Explore beginner role projects.',
        ],
        referencedSkills: topGap ? [topGap.skillName] : params.skills.slice(0, 2).map((s) => s.skillName ?? 'Python'),
      };
    }

    if (q.includes('behind') || q.includes('falling') || q.includes('schedule') || q.includes('delay')) {
      const statusMsg =
        postponedTasks.length > 0
          ? `You currently have ${postponedTasks.length} postponed task(s) out of ${allTasks.length} total tasks (${completedTasks.length} completed).`
          : `You are pacing cleanly with ${completedTasks.length} completed task(s) and zero postponed blockers at ${params.profile.weeklyHours} hrs/week.`;
      return {
        reply:
          `${statusMsg} Use the "Recalculate Roadmap" control on the Learning Roadmap page whenever delays pile up so weekly workload stays realistic without burnout.`,
        actionableSteps: [
          postponedTasks[0]
            ? `Knock out postponed task "${postponedTasks[0].title}" in a focused ${postponedTasks[0].estimatedMinutes}-min block.`
            : 'Complete your next pending weekly practice task.',
          'Run "Recalculate Roadmap" if your weekly availability dropped below target.',
        ],
        referencedSkills: params.gapAnalysis?.priorityOrder.slice(0, 3) ?? [],
      };
    }

    if (q.includes('project') || q.includes('portfolio')) {
      return {
        reply:
          `For ${targetRole?.title ?? 'your target track'}, prioritize "${activeProj?.title ?? 'a beginner gap-closing project'}" (${activeProj?.difficulty ?? 'Beginner'}). ` +
          `${activeProj?.problemStatement ?? 'It closes your primary skill gaps and generates tangible GitHub proof.'} Currently you have ${params.evidence.length} portfolio evidence item(s) recorded.`,
        actionableSteps: [
          `Start or update "${activeProj?.title ?? 'recommended project'}" on the Projects page.`,
          'Complete Milestone 1 and push a structured README + test suite to GitHub.',
          'Submit your GitHub URL under My Portfolio to raise Evidence Quality.',
        ],
        referencedSkills: activeProj?.requiredSkills.slice(0, 4) ?? [],
      };
    }

    if (q.includes('assessment') || q.includes('score') || q.includes('readiness')) {
      const readinessVal = params.latestReadiness?.overallScore ?? 0;
      return {
        reply:
          `Your current internal Career Readiness Score is ${readinessVal}/100 (this measures preparation progress, not job placement odds). ` +
          `Your largest leverage points are verified assessment performance (${params.latestReadiness?.assessmentScore ?? 0}%) and closing ${params.gapAnalysis?.criticalMissingSkills.length ?? 0} critical skill gaps.`,
        actionableSteps: [
          `Take or retake the ${targetRole?.title ?? 'role'} Diagnostic Assessment and review every wrong-answer explanation.`,
          topGap ? `Study ${topGap.skillName} before re-assessing: ${topGap.recommendedAction}` : 'Submit GitHub project evidence.',
          'Capture a fresh Readiness Snapshot on the Career Readiness page to track trend velocity.',
        ],
        referencedSkills: params.gapAnalysis?.priorityOrder.slice(0, 3) ?? [],
      };
    }

    return {
      reply:
        `Targeting ${targetRole?.title ?? 'your best-matched tech career'} from ${params.education?.degree ?? 'your academic'} (${params.education?.currentYear ?? 'current'}) background: ` +
        `your strongest verified/reported skills are ${params.skills.map((s) => `${s.skillName ?? 'Skill'} (${s.verifiedProficiency ?? s.selfProficiency})`).join(', ') || 'still being added'}. ` +
        (topGap
          ? `Your #1 prerequisite priority is ${topGap.skillName} because: ${topGap.whyRequired}`
          : 'Focus next on diagnostic assessments and portfolio verification.'),
      actionableSteps: [
        topGap ? `Start ${topGap.skillName}: ${topGap.recommendedAction}` : smartAction.title,
        nextTask ? `Execute Week ${nextTask.weekNumber}: ${nextTask.title}` : 'Generate your adaptive roadmap.',
        activeProj ? `Build "${activeProj.title}" to prove applied ability.` : 'Pick a beginner project.',
      ],
      referencedSkills: params.gapAnalysis?.priorityOrder.slice(0, 3) ?? [],
    };
  };

  const aiResult = await executeStructuredAiTask({
    serviceName: 'CareerMentorService',
    rateLimitKey: params.userId,
    systemInstruction:
      'You are CareerVector AI Mentor. Answer ONLY from the provided student profile, skill gaps, roadmap progress, projects, readiness scores, and curated resource list. NEVER invent job postings, salaries, certificates, or external URLs not listed in curatedResources. Give concise, specific, actionable guidance.',
    userPrompt: JSON.stringify({
      question: params.question,
      recentHistory: params.history.slice(-6),
      studentContext: {
        name: params.profile.fullName,
        education: params.education,
        experienceLevel: params.profile.experienceLevel,
        weeklyHours: params.profile.weeklyHours,
        targetTimelineWeeks: params.profile.targetTimelineWeeks,
        targetRole: targetRole?.title ?? 'Undecided',
        skills: params.skills.map((s) => ({
          name: s.skillName,
          self: s.selfProficiency,
          verified: s.verifiedProficiency,
          source: s.evidenceSource,
        })),
        topMatches: params.matches.slice(0, 3).map((m) => ({ role: m.roleTitle, score: m.matchScore })),
        criticalGaps: params.gapAnalysis?.criticalMissingSkills.map((g) => ({
          skill: g.skillName,
          whyRequired: g.whyRequired,
          action: g.recommendedAction,
        })),
        roadmapProgress: {
          completedCount: completedTasks.length,
          postponedCount: postponedTasks.length,
          totalCount: allTasks.length,
          nextTask: nextTask ? { week: nextTask.weekNumber, title: nextTask.title } : null,
        },
        projects: params.studentProjects.map((p) => ({
          title: p.project?.title,
          status: p.status,
          milestonesDone: p.completedMilestoneIds.length,
        })),
        readiness: params.latestReadiness,
      },
      curatedResources: allowedResourceUrls,
    }),
    schema: MentorOutputSchema,
    deterministicFallback: deterministicMentor,
    temperature: 0.3,
  });

  return {
    ...aiResult.data,
    aiMode: aiResult.aiMode,
    model: aiResult.model,
    note: aiResult.note,
  };
}

// ============================================================================
// 7. WeeklyReviewService
// ============================================================================
const WeeklyReviewAiSchema = z.object({
  summary: z.string().min(20),
  nextWeekPriorities: z.array(z.string()).min(2).max(4),
});

export async function runWeeklyReviewService(params: {
  userId: string;
  profile: Profile;
  roadmap: Roadmap | null;
  skills: StudentSkill[];
  studentProjects: StudentProject[];
  gapAnalysis: SkillGapAnalysis | null;
}): Promise<{ review: WeeklyReview; aiMode: AiExecutionMode; note?: string }> {
  const role = params.profile.targetRoleId ? CAREER_MAP.get(params.profile.targetRoleId) : null;
  const tasks = params.roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const postponedTasks = tasks.filter((t) => t.status === 'postponed');
  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');

  const hoursLogged = Number(
    (
      completedTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0) / 60
    ).toFixed(1)
  );

  const skillsImproved = Array.from(
    new Set(
      params.skills
        .filter((s) => s.verifiedProficiency !== null)
        .map((s) => `${s.skillName ?? 'Skill'} (${s.verifiedProficiency})`)
    )
  );

  const projectsProgressed = params.studentProjects
    .filter((p) => p.status !== 'saved' || p.completedMilestoneIds.length > 0)
    .map((p) => `${p.project?.title ?? 'Project'} (${p.status}, ${p.completedMilestoneIds.length} milestones)`);

  const defaultPriorities = [
    ...pendingTasks.slice(0, 2).map((t) => `Week ${t.weekNumber}: ${t.title}`),
    ...(params.gapAnalysis?.priorityOrder.slice(0, 1).map((s) => `Verify & practice priority gap: ${s}`) ?? []),
  ];
  if (defaultPriorities.length < 2) {
    defaultPriorities.push('Run a role diagnostic assessment and log project repository proof.');
  }

  const defaultSummary =
    `Completed ${completedTasks.length} roadmap task(s) (~${hoursLogged}h logged against your ${params.profile.weeklyHours}h/wk goal)` +
    (postponedTasks.length > 0 ? ` with ${postponedTasks.length} postponed task(s) flagged for recovery.` : '.') +
    ` Verified skills tracked: ${skillsImproved.length}. Active portfolio projects: ${projectsProgressed.length}.`;

  const aiResult = await executeStructuredAiTask({
    serviceName: 'WeeklyReviewService',
    rateLimitKey: params.userId,
    systemInstruction:
      'Summarize the student weekly learning progress honestly using ONLY the provided numbers, completed/postponed tasks, and projects. Suggest 3 concrete next-week priorities.',
    userPrompt: JSON.stringify({
      roleTitle: role?.title ?? 'General Tech Track',
      weeklyTargetHours: params.profile.weeklyHours,
      completedCount: completedTasks.length,
      postponedCount: postponedTasks.length,
      hoursLogged,
      skillsImproved,
      projectsProgressed,
      upcomingTasks: pendingTasks.slice(0, 4).map((t) => ({ week: t.weekNumber, title: t.title })),
    }),
    schema: WeeklyReviewAiSchema,
    deterministicFallback: () => ({
      summary: defaultSummary,
      nextWeekPriorities: defaultPriorities.slice(0, 3),
    }),
  });

  const now = new Date();
  const weekLabel = `Week of ${now.toISOString().slice(0, 10)}`;

  return {
    review: {
      id: `rev-${Date.now()}`,
      userId: params.userId,
      roleId: role?.id ?? null,
      roleTitle: role?.title ?? 'Career Track',
      weekLabel,
      tasksCompletedCount: completedTasks.length,
      tasksPostponedCount: postponedTasks.length,
      hoursLogged,
      skillsImproved,
      projectsProgressed,
      nextWeekPriorities: aiResult.data.nextWeekPriorities,
      summary: aiResult.data.summary,
      aiMode: aiResult.aiMode,
      createdAt: now.toISOString(),
    },
    aiMode: aiResult.aiMode,
    note: aiResult.note,
  };
}
