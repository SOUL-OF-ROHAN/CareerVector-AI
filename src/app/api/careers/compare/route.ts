import { NextResponse } from 'next/server';
import { handleApiError, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { compareCareersWhatIf } from '@/lib/engines/career-match';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { PROJECTS_BY_ROLE } from '@/lib/catalog/projects';
import { ValidationError } from '@/lib/db/errors';

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const workspace = await repository.getWorkspaceState(user.id);

    const roleAId =
      searchParams.get('roleA') ||
      workspace.profile.targetRoleId ||
      workspace.matches[0]?.roleId ||
      CURATED_CAREERS[0]!.id;
    const roleBId =
      searchParams.get('roleB') ||
      workspace.matches.find((m) => m.roleId !== roleAId)?.roleId ||
      CURATED_CAREERS[4]!.id;

    const comparison = compareCareersWhatIf({
      roleAId,
      roleBId,
      matches: workspace.matches,
      skills: workspace.skills,
      weeklyHours: workspace.profile.weeklyHours,
    });

    if (!comparison) {
      throw new ValidationError('Invalid career roles selected for comparison.');
    }

    return NextResponse.json({
      comparison: {
        ...comparison,
        projectsA: PROJECTS_BY_ROLE.get(roleAId) ?? [],
        projectsB: PROJECTS_BY_ROLE.get(roleBId) ?? [],
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
