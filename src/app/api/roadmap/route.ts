import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { runRoadmapGenerationService, runSkillGapAnalysisService } from '@/lib/ai/services';
import { recalculateRoadmapAfterChanges } from '@/lib/engines/roadmap';
import { CAREER_MAP, CURATED_CAREERS } from '@/lib/catalog/careers';
import { NotFoundError, ValidationError } from '@/lib/db/errors';

const GenerateSchema = z.object({
  roleId: z.string().optional(),
  weeklyHours: z.number().int().min(2).max(60).optional(),
  targetTimelineWeeks: z.number().int().min(4).max(52).optional(),
  reason: z.string().max(300).optional(),
});

const RecalculateSchema = z.object({
  weeklyHours: z.number().int().min(2).max(60).optional(),
  targetTimelineWeeks: z.number().int().min(4).max(52).optional(),
  reason: z.string().min(3).max(300).default('Schedule recalibration requested by student.'),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    const roadmap = await repository.getActiveRoadmap(user.id);
    return NextResponse.json({ roadmap });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, GenerateSchema);
    const profile = await repository.getProfile(user.id);
    if (!profile) throw new NotFoundError('Profile not found.');

    const roleId = body.roleId || profile.targetRoleId || CURATED_CAREERS[0]!.id;
    if (!CAREER_MAP.has(roleId)) throw new ValidationError('Invalid target career role.');

    const updatedProfile = await repository.updateProfile(user.id, {
      targetRoleId: roleId,
      weeklyHours: body.weeklyHours ?? profile.weeklyHours,
      targetTimelineWeeks: body.targetTimelineWeeks ?? profile.targetTimelineWeeks,
    });

    const [skills, evidence] = await Promise.all([
      repository.getStudentSkills(user.id),
      repository.getPortfolioEvidence(user.id),
    ]);

    const gapRes = await runSkillGapAnalysisService({ userId: user.id, roleId, skills, evidence });
    const savedGap = await repository.saveSkillGapAnalysis(user.id, gapRes.analysis);

    const rmRes = await runRoadmapGenerationService({
      userId: user.id,
      profile: updatedProfile,
      gapAnalysis: savedGap,
      adaptationReason:
        body.reason ?? `Generated personalized ${updatedProfile.targetTimelineWeeks}-week plan for ${CAREER_MAP.get(roleId)?.title}.`,
    });

    const roadmap = await repository.saveActiveRoadmap(user.id, rmRes.roadmap);
    return NextResponse.json({ roadmap, gapAnalysis: savedGap, note: rmRes.note }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, RecalculateSchema);
    const [profile, existing] = await Promise.all([
      repository.getProfile(user.id),
      repository.getActiveRoadmap(user.id),
    ]);
    if (!profile) throw new NotFoundError('Profile not found.');
    if (!existing) throw new NotFoundError('No active roadmap found to recalculate.');

    const nextWeeklyHours = body.weeklyHours ?? profile.weeklyHours;
    const nextWeeks = body.targetTimelineWeeks ?? profile.targetTimelineWeeks;

    if (body.weeklyHours || body.targetTimelineWeeks) {
      await repository.updateProfile(user.id, {
        weeklyHours: nextWeeklyHours,
        targetTimelineWeeks: nextWeeks,
      });
    }

    const [skills, evidence] = await Promise.all([
      repository.getStudentSkills(user.id),
      repository.getPortfolioEvidence(user.id),
    ]);

    const gapRes = await runSkillGapAnalysisService({
      userId: user.id,
      roleId: existing.roleId,
      skills,
      evidence,
    });
    const savedGap = await repository.saveSkillGapAnalysis(user.id, gapRes.analysis);

    const recalculated = recalculateRoadmapAfterChanges({
      existing,
      gapAnalysis: savedGap,
      weeklyHours: nextWeeklyHours,
      targetTimelineWeeks: nextWeeks,
      learningPreferences: profile.learningPreferences,
      reason: body.reason,
      aiMode: gapRes.aiMode,
    });

    const saved = await repository.saveActiveRoadmap(user.id, recalculated);
    return NextResponse.json({ roadmap: saved, gapAnalysis: savedGap });
  } catch (error) {
    return handleApiError(error);
  }
}
