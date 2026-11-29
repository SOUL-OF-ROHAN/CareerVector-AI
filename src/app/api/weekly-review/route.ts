import { NextResponse } from 'next/server';
import { handleApiError, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { runWeeklyReviewService } from '@/lib/ai/services';

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);
    return NextResponse.json({
      reviews: workspace.weeklyReviews,
      readinessSnapshots: workspace.readinessSnapshots,
      attempts: workspace.attempts,
      evidence: workspace.evidence,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);

    const res = await runWeeklyReviewService({
      userId: user.id,
      profile: workspace.profile,
      roadmap: workspace.activeRoadmap,
      skills: workspace.skills,
      studentProjects: workspace.studentProjects,
      gapAnalysis: workspace.latestGapAnalysis,
    });

    const saved = await repository.saveWeeklyReview(user.id, res.review);
    return NextResponse.json({ review: saved, note: res.note }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
