import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository, verifyGitHubRepositoryUrl } from '@/lib/db/repository';
import { runProjectRecommendationService } from '@/lib/ai/services';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { PROJECT_MAP } from '@/lib/catalog/projects';
import { SKILL_BY_NAME } from '@/lib/catalog/skills';
import { ValidationError } from '@/lib/db/errors';

const UpdateStudentProjectSchema = z.object({
  projectId: z.string(),
  status: z.enum(['saved', 'in_progress', 'completed']).optional(),
  completedMilestoneIds: z.array(z.string()).optional(),
  githubUrl: z.string().max(300).optional(),
  liveUrl: z.string().max(300).optional(),
  notes: z.string().max(1500).optional(),
  verifyGitHub: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const profile = await repository.getProfile(user.id);
    const roleId = searchParams.get('roleId') || profile?.targetRoleId || CURATED_CAREERS[0]!.id;

    const [gapAnalysis, studentProjects] = await Promise.all([
      repository.getLatestSkillGapAnalysis(user.id, roleId),
      repository.getStudentProjects(user.id),
    ]);

    const recs = await runProjectRecommendationService({
      userId: user.id,
      roleId,
      gapAnalysis,
    });

    const studentMap = new Map(studentProjects.map((sp) => [sp.projectId, sp]));
    return NextResponse.json({
      aiMode: recs.aiMode,
      note: recs.note,
      recommendations: recs.items.map((item) => ({
        ...item,
        studentState: studentMap.get(item.project.id) ?? null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, UpdateStudentProjectSchema);
    const catalogProject = PROJECT_MAP.get(body.projectId);
    if (!catalogProject) throw new ValidationError('Invalid projectId.');

    let verificationStatus: 'unverified' | 'github_api_verified' | 'self_submitted' | undefined;
    let verificationDetails: Record<string, unknown> = {};

    if (body.githubUrl?.trim()) {
      if (body.verifyGitHub) {
        const ghCheck = await verifyGitHubRepositoryUrl(body.githubUrl);
        verificationStatus = ghCheck.verified ? 'github_api_verified' : 'self_submitted';
        verificationDetails = ghCheck.details;
      } else {
        verificationStatus = 'self_submitted';
      }
    }

    const studentProject = await repository.upsertStudentProject(user.id, body.projectId, {
      status: body.status,
      completedMilestoneIds: body.completedMilestoneIds,
      githubUrl: body.githubUrl?.trim(),
      liveUrl: body.liveUrl?.trim(),
      notes: body.notes,
      verificationStatus,
    });

    // If student submitted a GitHub URL or completed the project, record traceable portfolio evidence
    if (body.githubUrl?.trim()) {
      const primarySkillName = catalogProject.requiredSkills[0]?.toLowerCase() ?? 'python';
      const primarySkillId =
        SKILL_BY_NAME.get(primarySkillName)?.id ?? '10000000-0000-4000-8000-000000000001';
      await repository.addPortfolioEvidence(user.id, {
        skillId: primarySkillId,
        projectId: catalogProject.id,
        evidenceType: 'github_repo',
        title: `${catalogProject.title} · Repository Proof`,
        description: `Project repository submitted (${studentProject.status}).`,
        externalUrl: body.githubUrl.trim(),
        filePath: '',
        verificationStatus: verificationStatus === 'github_api_verified' ? 'github_api_verified' : 'self_submitted',
        verificationDetails,
      });
    }

    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: false,
      captureSnapshot: body.status === 'completed' || Boolean(body.githubUrl?.trim()),
      snapshotNotes: `Project progress updated: ${catalogProject.title} (${studentProject.status}).`,
    });

    return NextResponse.json({ studentProject, verificationDetails, workspace });
  } catch (error) {
    return handleApiError(error);
  }
}
