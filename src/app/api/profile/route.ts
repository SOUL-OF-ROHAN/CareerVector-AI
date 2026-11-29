import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import {
  EvidenceSourceSchema,
  LearningPreferenceSchema,
  ProficiencyLevelSchema,
  ReadinessWeightsSchema,
} from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { ValidationError } from '@/lib/db/errors';

const ProfileUpdateSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  targetRoleId: z.string().nullable().optional(),
  experienceLevel: ProficiencyLevelSchema.optional(),
  preferredIndustries: z.array(z.string()).optional(),
  weeklyHours: z.number().int().min(2).max(60).optional(),
  targetTimelineWeeks: z.number().int().min(4).max(52).optional(),
  learningPreferences: z.array(LearningPreferenceSchema).optional(),
  readinessWeights: ReadinessWeightsSchema.optional(),
  education: z
    .object({
      institution: z.string().max(150),
      educationLevel: z.string().max(80),
      degree: z.string().max(80),
      branch: z.string().max(100),
      currentYear: z.string().max(60),
      graduationYear: z.number().int().min(2000).max(2040),
      cgpa: z.number().min(0).max(10).nullable(),
      achievements: z.string().max(1000),
    })
    .optional(),
  skills: z
    .array(
      z.object({
        skillId: z.string(),
        selfProficiency: ProficiencyLevelSchema,
        evidenceSource: EvidenceSourceSchema,
      })
    )
    .optional(),
  interests: z.array(z.string()).optional(),
  regenerateRoadmap: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);
    return NextResponse.json({ workspace });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, ProfileUpdateSchema);

    if (body.targetRoleId && !CAREER_MAP.has(body.targetRoleId)) {
      throw new ValidationError('Selected target role does not exist.');
    }

    const patch: Parameters<typeof repository.updateProfile>[1] = {};
    if (body.fullName !== undefined) patch.fullName = body.fullName.trim();
    if (body.targetRoleId !== undefined) patch.targetRoleId = body.targetRoleId;
    if (body.experienceLevel !== undefined) patch.experienceLevel = body.experienceLevel;
    if (body.preferredIndustries !== undefined) patch.preferredIndustries = body.preferredIndustries;
    if (body.weeklyHours !== undefined) patch.weeklyHours = body.weeklyHours;
    if (body.targetTimelineWeeks !== undefined) patch.targetTimelineWeeks = body.targetTimelineWeeks;
    if (body.learningPreferences !== undefined) patch.learningPreferences = body.learningPreferences;
    if (body.readinessWeights !== undefined) patch.readinessWeights = body.readinessWeights;

    if (Object.keys(patch).length > 0) {
      await repository.updateProfile(user.id, patch);
    }

    if (body.education) {
      await repository.upsertEducation(user.id, body.education);
    }

    if (body.skills) {
      await repository.replaceStudentSkills(
        user.id,
        body.skills.filter((s) => SKILL_MAP.has(s.skillId))
      );
    }

    if (body.interests) {
      await repository.replaceInterests(
        user.id,
        body.interests.map((domain, idx) => ({ domain, affinityScore: Math.max(65, 95 - idx * 5) }))
      );
    }

    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: Boolean(body.regenerateRoadmap || body.targetRoleId !== undefined),
      captureSnapshot: true,
      snapshotNotes: 'Recalculated after profile or target role update.',
      adaptationReason: body.targetRoleId
        ? `Target career role updated to ${CAREER_MAP.get(body.targetRoleId)?.title ?? 'new track'}.`
        : 'Profile skills, schedule, or preferences updated.',
    });

    return NextResponse.json({ workspace });
  } catch (error) {
    return handleApiError(error);
  }
}
