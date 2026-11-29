import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import {
  ASSESSMENT_BY_ID,
  ASSESSMENT_BY_ROLE,
  CURATED_ASSESSMENTS,
  QUESTIONS_BY_ASSESSMENT,
} from '@/lib/catalog/assessments';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { repository } from '@/lib/db/repository';
import { NotFoundError } from '@/lib/db/errors';
import { proficiencyScore } from '@/lib/engines/career-dna';

const StartAssessmentSchema = z.object({
  roleId: z.string().optional(),
  assessmentId: z.string().optional(),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    const [profile, attempts] = await Promise.all([
      repository.getProfile(user.id),
      repository.getAssessmentAttempts(user.id),
    ]);

    const assessments = CURATED_ASSESSMENTS.map((a) => ({
      ...a,
      roleTitle: CAREER_MAP.get(a.roleId)?.title ?? 'Technology Role',
      questionCount: (QUESTIONS_BY_ASSESSMENT.get(a.id) ?? []).length,
    }));

    return NextResponse.json({
      targetRoleId: profile?.targetRoleId ?? null,
      assessments,
      attempts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, StartAssessmentSchema);

    const profile = await repository.getProfile(user.id);
    const assessment =
      (body.assessmentId ? ASSESSMENT_BY_ID.get(body.assessmentId) : undefined) ??
      (body.roleId ? ASSESSMENT_BY_ROLE.get(body.roleId) : undefined) ??
      (profile?.targetRoleId ? ASSESSMENT_BY_ROLE.get(profile.targetRoleId) : undefined) ??
      CURATED_ASSESSMENTS[0]!;

    if (!assessment) throw new NotFoundError('Assessment not found.');

    const studentSkills = await repository.getStudentSkills(user.id);
    const skillLevelById = new Map(studentSkills.map((s) => [s.skillId, s]));
    const rawQuestions = QUESTIONS_BY_ASSESSMENT.get(assessment.id) ?? [];

    // Adaptive question ordering: prioritize student's weakest / unverified role skills & match difficulty
    const targetLevel = proficiencyScore(profile?.experienceLevel ?? 'Beginner');
    const orderedQuestions = [...rawQuestions]
      .sort((a, b) => {
        const aOwned = skillLevelById.get(a.skillId);
        const bOwned = skillLevelById.get(b.skillId);
        const aUnverified = aOwned?.verifiedProficiency ? 1 : 0;
        const bUnverified = bOwned?.verifiedProficiency ? 1 : 0;
        if (aUnverified !== bUnverified) return aUnverified - bUnverified;
        const aDiffDelta = Math.abs(proficiencyScore(a.difficulty) - targetLevel);
        const bDiffDelta = Math.abs(proficiencyScore(b.difficulty) - targetLevel);
        if (aDiffDelta !== bDiffDelta) return aDiffDelta - bDiffDelta;
        return a.orderIndex - b.orderIndex;
      })
      .map((qu) => ({
        id: qu.id,
        assessmentId: qu.assessmentId,
        skillId: qu.skillId,
        skillName: SKILL_MAP.get(qu.skillId)?.name ?? 'Core Skill',
        questionType: qu.questionType,
        difficulty: qu.difficulty,
        prompt: qu.prompt,
        options: qu.options,
        orderIndex: qu.orderIndex,
      }));

    const attempt = await repository.createAssessmentAttempt(
      user.id,
      assessment.id,
      assessment.roleId
    );

    return NextResponse.json(
      {
        attempt,
        assessment,
        questions: orderedQuestions,
        adaptiveRationale: `Questions adaptively ordered for ${CAREER_MAP.get(assessment.roleId)?.title ?? 'target role'} targeting unverified skills and ${profile?.experienceLevel ?? 'Beginner'} baseline difficulty.`,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
