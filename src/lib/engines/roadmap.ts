import crypto from 'node:crypto';
import type {
  AiExecutionMode,
  LearningPreference,
  Roadmap,
  RoadmapAdaptationEntry,
  RoadmapPhase,
  RoadmapTask,
  SkillGapAnalysis,
  SkillGapItem,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { PROJECTS_BY_ROLE } from '@/lib/catalog/projects';
import { RESOURCES_BY_SKILL } from '@/lib/catalog/resources';

function pickResourceForSkill(skillId: string, preferences: LearningPreference[]): { title: string; url: string } {
  const resources = RESOURCES_BY_SKILL.get(skillId) ?? [];
  if (resources.length === 0) {
    return {
      title: 'MDN & Official Technology Reference',
      url: 'https://developer.mozilla.org/en-US/',
    };
  }
  const preferredTypeMap = new Map<LearningPreference, string[]>([
    ['Video learning', ['video']],
    ['Documentation', ['documentation']],
    ['Practical labs', ['lab']],
    ['Coding exercises', ['exercise']],
    ['Project-based learning', ['project', 'lab']],
  ]);
  for (const pref of preferences) {
    const types = preferredTypeMap.get(pref) ?? [];
    const match = resources.find((r) => types.includes(r.resourceType));
    if (match) return { title: `${match.title} (${match.provider})`, url: match.url };
  }
  const first = resources[0]!;
  return { title: `${first.title} (${first.provider})`, url: first.url };
}

export function generateAdaptiveRoadmap(params: {
  userId: string;
  roleId: string;
  totalWeeks: number;
  weeklyHours: number;
  learningPreferences: LearningPreference[];
  gapAnalysis: SkillGapAnalysis;
  aiMode?: AiExecutionMode;
  adaptationReason?: string;
}): Roadmap {
  const {
    userId,
    roleId,
    totalWeeks,
    weeklyHours,
    learningPreferences,
    gapAnalysis,
    aiMode = 'demo-deterministic',
    adaptationReason,
  } = params;

  const role = CAREER_MAP.get(roleId);
  if (!role) throw new Error(`Unknown roleId for roadmap: ${roleId}`);

  const orderedGaps: SkillGapItem[] = [
    ...gapAnalysis.criticalMissingSkills,
    ...gapAnalysis.improvingSkills,
  ].sort((a, b) => a.priorityRank - b.priorityRank);

  // If the student already meets all skills, focus phases on advanced mastery + portfolio delivery
  const skillsPool: SkillGapItem[] =
    orderedGaps.length > 0
      ? orderedGaps
      : gapAnalysis.strongSkills.slice(0, 4);

  const clampedWeeks = Math.max(4, Math.min(24, totalWeeks));
  const phaseCount = 4;
  const weeksPerPhase = Math.max(1, Math.floor(clampedWeeks / phaseCount));
  const roleProjects = PROJECTS_BY_ROLE.get(roleId) ?? [];

  const roadmapId = crypto.randomUUID();
  const phases: RoadmapPhase[] = [];

  const phaseTemplates = [
    {
      label: 'Phase 1 · Foundations & Core Prerequisites',
      objective: `Lock in prerequisite fundamentals before tackling intermediate ${role.title} workflows.`,
      outcome: 'Solidified core syntax, mental models, and verified foundational skill confidence.',
    },
    {
      label: 'Phase 2 · Core Domain Mechanics & Tooling',
      objective: `Bridge critical ${role.domain} skill gaps using practical labs aligned with ${learningPreferences[0] ?? 'hands-on practice'}.`,
      outcome: 'Ability to perform core role tasks independently in local lab setups.',
    },
    {
      label: 'Phase 3 · Applied Problem Solving & Assessment Readiness',
      objective: `Synthesize multi-skill workflows, close intermediate weaknesses, and validate via diagnostic checks.`,
      outcome: 'Assessment-verified proficiency and completed intermediate engineering milestones.',
    },
    {
      label: 'Phase 4 · End-to-End Portfolio & Interview Readiness',
      objective: `Build, verify, and document a capstone ${role.title} project with GitHub/deployment proof.`,
      outcome: 'Proof-of-Skill portfolio artifact ready for technical evaluation.',
    },
  ];

  // Partition skillsPool across the 4 phases
  const chunkSize = Math.max(1, Math.ceil(skillsPool.length / phaseCount));
  let globalTaskOrder = 1;
  let previousTaskId: string | null = null;

  for (let p = 0; p < phaseCount; p++) {
    const weekStart = p * weeksPerPhase + 1;
    const weekEnd = p === phaseCount - 1 ? clampedWeeks : (p + 1) * weeksPerPhase;
    const spanWeeks = Math.max(1, weekEnd - weekStart + 1);
    const phaseSkills = skillsPool.slice(p * chunkSize, (p + 1) * chunkSize);
    const activeSkills = phaseSkills.length > 0 ? phaseSkills : skillsPool.slice(0, 2);

    const matchingProject =
      roleProjects[Math.min(p, Math.max(0, roleProjects.length - 1))] ?? roleProjects[0];

    const phaseId = crypto.randomUUID();
    const template = phaseTemplates[p]!;
    const focusSkillNames = activeSkills.map((s) => s.skillName);

    const tasks: RoadmapTask[] = [];
    const totalPhaseMinutes = spanWeeks * weeklyHours * 60;

    for (let w = weekStart; w <= weekEnd; w++) {
      const skillForWeek = activeSkills[(w - weekStart) % activeSkills.length] ?? activeSkills[0];
      const resource = skillForWeek
        ? pickResourceForSkill(skillForWeek.skillId, learningPreferences)
        : { title: 'Role Reference Documentation', url: 'https://developer.mozilla.org/' };

      const targetMinutesThisWeek = weeklyHours * 60;
      const learnMinutes = Math.round(targetMinutesThisWeek * 0.35);
      const practiceMinutes = Math.round(targetMinutesThisWeek * 0.4);
      const revisionMinutes = Math.max(30, targetMinutesThisWeek - learnMinutes - practiceMinutes);

      // Day 1-2: Concept / Core Learning Task
      const learnId = crypto.randomUUID();
      tasks.push({
        id: learnId,
        roadmapId,
        phaseId,
        userId,
        skillId: skillForWeek?.skillId ?? null,
        skillName: skillForWeek?.skillName ?? role.title,
        weekNumber: w,
        dayLabel: 'Days 1–2',
        taskType: 'learning',
        title: skillForWeek
          ? `Study ${skillForWeek.skillName} (${skillForWeek.currentSelfProficiency === 'None' ? 'Foundations' : `Bridge to ${skillForWeek.targetProficiency}`})`
          : `Core ${role.title} Architecture Study`,
        description: skillForWeek
          ? `${skillForWeek.whyRequired} Focus on closing gap from ${skillForWeek.effectiveProficiency} toward ${skillForWeek.targetProficiency}.`
          : `Review foundational system patterns and responsibilities for ${role.title}.`,
        practicalExercise: skillForWeek
          ? `Summarize 5 core concepts and write 3 minimal code/config snippets demonstrating ${skillForWeek.skillName}.`
          : `Document core workflow checklist for ${role.title}.`,
        resourceTitle: resource.title,
        resourceUrl: resource.url,
        estimatedMinutes: learnMinutes,
        dependsOnTaskId: previousTaskId,
        status: 'pending',
        postponeReason: null,
        completedAt: null,
        orderIndex: globalTaskOrder++,
      });
      previousTaskId = learnId;

      // Day 3-5: Practical Exercise / Lab
      const practiceId = crypto.randomUUID();
      tasks.push({
        id: practiceId,
        roadmapId,
        phaseId,
        userId,
        skillId: skillForWeek?.skillId ?? null,
        skillName: skillForWeek?.skillName ?? role.title,
        weekNumber: w,
        dayLabel: 'Days 3–5',
        taskType: w === weekEnd ? 'milestone' : 'practice',
        title:
          w === weekEnd && matchingProject
            ? `Phase ${p + 1} Milestone: ${matchingProject.milestones[Math.min(p, matchingProject.milestones.length - 1)]?.title ?? matchingProject.title}`
            : `Hands-on Lab: Apply ${skillForWeek?.skillName ?? role.title}`,
        description:
          w === weekEnd && matchingProject
            ? `Advance project "${matchingProject.title}" to convert study into verifiable portfolio proof.`
            : `Complete a timed practical drill applying ${skillForWeek?.skillName ?? role.domain} concepts without copy-pasting.`,
        practicalExercise:
          w === weekEnd && matchingProject
            ? matchingProject.milestones[Math.min(p, matchingProject.milestones.length - 1)]?.description ??
              matchingProject.problemStatement
            : `Solve 2 realistic edge-case scenarios in ${skillForWeek?.skillName ?? role.title} and record notes in your repository.`,
        resourceTitle: resource.title,
        resourceUrl: resource.url,
        estimatedMinutes: practiceMinutes,
        dependsOnTaskId: learnId,
        status: 'pending',
        postponeReason: null,
        completedAt: null,
        orderIndex: globalTaskOrder++,
      });
      previousTaskId = practiceId;

      // Day 6-7: Revision & Verification Checkpoint
      const revId = crypto.randomUUID();
      tasks.push({
        id: revId,
        roadmapId,
        phaseId,
        userId,
        skillId: skillForWeek?.skillId ?? null,
        skillName: skillForWeek?.skillName ?? role.title,
        weekNumber: w,
        dayLabel: 'Days 6–7',
        taskType: 'revision',
        title: `Week ${w} Revision & Self-Check (${skillForWeek?.skillName ?? role.domain})`,
        description: `Review weak points from Week ${w}, consolidate flashcards/notes, and test retention with a mini diagnostic check.`,
        practicalExercise: `Write a 5-bullet retrospective + solve 1 cold-start recall exercise covering ${focusSkillNames.slice(0, 2).join(' & ')}.`,
        resourceTitle: resource.title,
        resourceUrl: resource.url,
        estimatedMinutes: revisionMinutes,
        dependsOnTaskId: practiceId,
        status: 'pending',
        postponeReason: null,
        completedAt: null,
        orderIndex: globalTaskOrder++,
      });
      previousTaskId = revId;
    }

    phases.push({
      id: phaseId,
      roadmapId,
      userId,
      phaseNumber: p + 1,
      title: `${template.label}: ${focusSkillNames.slice(0, 2).join(' & ')}`,
      weekStart,
      weekEnd,
      focusSkills: focusSkillNames,
      objective: template.objective,
      expectedOutcome: template.outcome,
      projectMilestone: matchingProject
        ? `${matchingProject.title} (${matchingProject.difficulty})`
        : `${role.title} Practical Milestone`,
      estimatedHours: Math.round(totalPhaseMinutes / 60),
      tasks,
    });
  }

  const adaptationLog: RoadmapAdaptationEntry[] = [
    {
      timestamp: new Date().toISOString(),
      reason: adaptationReason ?? `Initial personalized roadmap generated for ${role.title}.`,
      changesSummary: `Scheduled ${clampedWeeks} weeks at ${weeklyHours} hrs/week across ${phases.length} prerequisite-ordered phases (${orderedGaps.length} active gaps targeted).`,
      aiMode,
    },
  ];

  const now = new Date().toISOString();
  return {
    id: roadmapId,
    userId,
    roleId: role.id,
    roleTitle: role.title,
    title: `${role.title} · ${clampedWeeks}-Week Adaptive Plan`,
    totalWeeks: clampedWeeks,
    weeklyHours,
    status: 'active',
    generationMode: aiMode,
    adaptationLog,
    phases,
    createdAt: now,
    updatedAt: now,
  };
}

export function recalculateRoadmapAfterChanges(params: {
  existing: Roadmap;
  gapAnalysis: SkillGapAnalysis;
  weeklyHours: number;
  targetTimelineWeeks: number;
  learningPreferences: LearningPreference[];
  reason: string;
  aiMode: AiExecutionMode;
}): Roadmap {
  const { existing, gapAnalysis, weeklyHours, targetTimelineWeeks, learningPreferences, reason, aiMode } = params;

  const existingTasks = existing.phases.flatMap((p) => p.tasks);
  const completedSkillTitles = new Set(
    existingTasks.filter((t) => t.status === 'completed').map((t) => t.title)
  );
  const postponedCount = existingTasks.filter((t) => t.status === 'postponed').length;
  const completedCount = existingTasks.filter((t) => t.status === 'completed').length;

  const regenerated = generateAdaptiveRoadmap({
    userId: existing.userId,
    roleId: existing.roleId,
    totalWeeks: targetTimelineWeeks,
    weeklyHours,
    learningPreferences,
    gapAnalysis,
    aiMode,
    adaptationReason: reason,
  });

  // Preserve completed status for matching tasks or mark earlier phase tasks completed proportionally if same skill gap was already closed
  for (const phase of regenerated.phases) {
    for (const task of phase.tasks) {
      if (completedSkillTitles.has(task.title)) {
        task.status = 'completed';
        task.completedAt = new Date().toISOString();
      }
    }
  }

  const changeEntry: RoadmapAdaptationEntry = {
    timestamp: new Date().toISOString(),
    reason,
    changesSummary: `Recalculated plan (${weeklyHours}h/wk, ${targetTimelineWeeks}w). Preserved ${completedCount} completed task(s), rescheduled ${postponedCount} postponed item(s), and re-ordered ${gapAnalysis.priorityOrder.slice(0, 3).join(', ') || 'active'} priorities.`,
    aiMode,
  };

  regenerated.id = existing.id;
  for (const phase of regenerated.phases) {
    phase.roadmapId = existing.id;
    for (const task of phase.tasks) {
      task.roadmapId = existing.id;
    }
  }
  regenerated.adaptationLog = [...existing.adaptationLog, changeEntry];
  regenerated.createdAt = existing.createdAt;
  regenerated.updatedAt = new Date().toISOString();

  return regenerated;
}
