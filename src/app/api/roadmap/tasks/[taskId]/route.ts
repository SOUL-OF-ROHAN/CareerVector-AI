import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';

const UpdateTaskSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'postponed']),
  postponeReason: z.string().max(300).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { taskId } = await context.params;
    const body = await parseJsonBody(request, UpdateTaskSchema);

    const task = await repository.updateRoadmapTaskStatus(
      user.id,
      taskId,
      body.status,
      body.postponeReason ?? null
    );

    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: false,
      captureSnapshot: body.status === 'completed',
      snapshotNotes:
        body.status === 'completed'
          ? `Completed roadmap task "${task.title}" (Week ${task.weekNumber}).`
          : undefined,
    });

    return NextResponse.json({ task, workspace });
  } catch (error) {
    return handleApiError(error);
  }
}
