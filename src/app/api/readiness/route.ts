import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { ReadinessWeightsSchema } from '@/types/domain';
import { computeReadinessSnapshot, normalizeWeights } from '@/lib/engines/readiness';

const UpdateReadinessSchema = z.object({
  weights: ReadinessWeightsSchema.optional(),
  notes: z.string().max(300).optional(),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);
    const liveScore = computeReadinessSnapshot({
      userId: user.id,
      profile: workspace.profile,
      skills: workspace.skills,
      attempts: workspace.attempts,
      studentProjects: workspace.studentProjects,
      evidence: workspace.evidence,
      roadmap: workspace.activeRoadmap,
      gapAnalysis: workspace.latestGapAnalysis,
    });

    return NextResponse.json({
      liveScore,
      snapshots: workspace.readinessSnapshots,
      weights: workspace.profile.readinessWeights,
      disclaimer:
        'Career Readiness is a transparent internal progress indicator combining skill coverage, verified assessments, projects, evidence quality, and roadmap milestones—not a job placement guarantee.',
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, UpdateReadinessSchema);

    if (body.weights) {
      await repository.updateProfile(user.id, {
        readinessWeights: normalizeWeights(body.weights),
      });
    }

    const workspace = await repository.getWorkspaceState(user.id);
    const liveScore = computeReadinessSnapshot({
      userId: user.id,
      profile: workspace.profile,
      skills: workspace.skills,
      attempts: workspace.attempts,
      studentProjects: workspace.studentProjects,
      evidence: workspace.evidence,
      roadmap: workspace.activeRoadmap,
      gapAnalysis: workspace.latestGapAnalysis,
      notes: body.notes ?? 'Snapshot captured manually by student.',
    });

    const saved = await repository.saveReadinessSnapshot(user.id, liveScore);
    const snapshots = await repository.getReadinessSnapshots(user.id);

    return NextResponse.json({ snapshot: saved, snapshots, weights: workspace.profile.readinessWeights }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
