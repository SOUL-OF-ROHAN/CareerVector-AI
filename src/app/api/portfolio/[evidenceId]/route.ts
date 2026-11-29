import { NextResponse } from 'next/server';
import { handleApiError, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ evidenceId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { evidenceId } = await context.params;
    await repository.deletePortfolioEvidence(user.id, evidenceId);
    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: false,
      captureSnapshot: true,
      snapshotNotes: 'Evidence item removed; readiness recalculated.',
    });
    return NextResponse.json({ success: true, workspace });
  } catch (error) {
    return handleApiError(error);
  }
}
