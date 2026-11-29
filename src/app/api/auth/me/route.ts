import { NextResponse } from 'next/server';
import { handleApiError, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { getAiStatusSummary } from '@/lib/ai/provider';
import { getPersistenceMode } from '@/lib/db/env';

export async function GET() {
  try {
    const user = await requireApiUser();
    const workspace = await repository.getWorkspaceState(user.id);
    return NextResponse.json({
      user,
      persistenceMode: getPersistenceMode(),
      ai: getAiStatusSummary(),
      workspace,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
