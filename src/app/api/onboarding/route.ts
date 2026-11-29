import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import {
  EvidenceSourceSchema,
  LearningPreferenceSchema,
  ProficiencyLevelSchema,
} from '@/types/domain';
import { SKILL_BY_NAME, SKILL_BY_SLUG, SKILL_MAP } from '@/lib/catalog/skills';
import { CAREER_BY_SLUG, CAREER_MAP } from '@/lib/catalog/careers';

const OnboardingPayloadSchema = z.object({
  step: z.number().int().min(1).max(7).default(1),
  complete: z.boolean().default(false),
  fullName: z.string().min(1).max(100).optional(),
  education: z
    .object({
      institution: z.string().max(150).default(''),
      educationLevel: z.string().max(80).default('Undergraduate'),
      degree: z.string().max(80).default('B.Tech'),
      branch: z.string().max(100).default('Computer Science'),
      currentYear: z.string().max(60).default('Second Year'),
      graduationYear: z.number().int().min(2000).max(2040).default(2028),
      cgpa: z.number().min(0).max(10).nullable().default(null),
      achievements: z.string().max(1000).default(''),
    })
    .optional(),
  skills: z
    .array(
      z.object({
        skillId: z.string(),
        selfProficiency: ProficiencyLevelSchema.default('Beginner'),
        evidenceSource: EvidenceSourceSchema.default('Coursework'),
      })
    )
    .optional(),
  interests: z.array(z.string()).optional(),
  careerPreferences: z
    .object({
      targetRoleId: z.string().nullable().default(null),
      preferredIndustries: z.array(z.string()).default([]),
      experienceLevel: ProficiencyLevelSchema.default('Beginner'),
      targetTimelineWeeks: z.number().int().min(4).max(52).default(12),
      weeklyHours: z.number().int().min(2).max(60).default(10),
    })
    .optional(),
  learningPreferences: z.array(LearningPreferenceSchema).optional(),
});

function resolveSkillId(raw: string): string | null {
  if (SKILL_MAP.has(raw)) return raw;
  const bySlug = SKILL_BY_SLUG.get(raw.toLowerCase());
  if (bySlug) return bySlug.id;
  const byName = SKILL_BY_NAME.get(raw.toLowerCase());
  return byName?.id ?? null;
}

function resolveRoleId(raw: string | null): string | null {
  if (!raw || raw === 'not-sure') return null;
  if (CAREER_MAP.has(raw)) return raw;
  return CAREER_BY_SLUG.get(raw)?.id ?? null;
}

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);
    return NextResponse.json({ workspace });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, OnboardingPayloadSchema);

    if (body.fullName) {
      await repository.updateProfile(user.id, {
        fullName: body.fullName.trim(),
        onboardingStep: body.step,
      });
    } else {
      await repository.updateProfile(user.id, { onboardingStep: body.step });
    }

    if (body.education) {
      await repository.upsertEducation(user.id, body.education);
    }

    if (body.skills) {
      const normalized = body.skills
        .map((s) => {
          const id = resolveSkillId(s.skillId);
          return id
            ? { skillId: id, selfProficiency: s.selfProficiency, evidenceSource: s.evidenceSource }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      await repository.replaceStudentSkills(user.id, normalized);
    }

    if (body.interests) {
      await repository.replaceInterests(
        user.id,
        body.interests.map((domain, index) => ({
          domain,
          affinityScore: Math.max(65, 95 - index * 5),
        }))
      );
    }

    if (body.careerPreferences) {
      await repository.updateProfile(user.id, {
        targetRoleId: resolveRoleId(body.careerPreferences.targetRoleId),
        preferredIndustries: body.careerPreferences.preferredIndustries,
        experienceLevel: body.careerPreferences.experienceLevel,
        targetTimelineWeeks: body.careerPreferences.targetTimelineWeeks,
        weeklyHours: body.careerPreferences.weeklyHours,
      });
    }

    if (body.learningPreferences) {
      await repository.updateProfile(user.id, {
        learningPreferences: body.learningPreferences,
      });
    }

    if (body.complete) {
      await repository.updateProfile(user.id, {
        onboardingCompleted: true,
        onboardingStep: 7,
      });
      const workspace = await repository.syncIntelligencePipeline(user.id, {
        regenerateRoadmap: true,
        captureSnapshot: true,
        snapshotNotes: 'Initial Career DNA & Readiness baseline captured on onboarding completion.',
        adaptationReason: 'Initial personalized roadmap generated from onboarding Career DNA.',
      });
      return NextResponse.json({ completed: true, workspace });
    }

    const workspace = await repository.getWorkspaceState(user.id);
    return NextResponse.json({ completed: false, workspace });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  return PUT(request);
}
