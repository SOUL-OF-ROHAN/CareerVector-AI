import { NextResponse } from 'next/server';
import { CAREER_BY_SLUG, CAREER_MAP } from '@/lib/catalog/careers';
import { PROJECTS_BY_ROLE } from '@/lib/catalog/projects';
import { RESOURCES_BY_SKILL } from '@/lib/catalog/resources';
import { getAuthenticatedUser } from '@/lib/db/auth-session';
import { repository } from '@/lib/db/repository';
import { NotFoundError } from '@/lib/db/errors';
import { handleApiError } from '@/lib/api/http';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const role = CAREER_BY_SLUG.get(slug) ?? CAREER_MAP.get(slug);
    if (!role) throw new NotFoundError('Career role not found.');

    const user = await getAuthenticatedUser();
    const matches = user ? await repository.getCareerMatches(user.id) : [];
    const match = matches.find((m) => m.roleId === role.id) ?? null;

    const projects = PROJECTS_BY_ROLE.get(role.id) ?? [];
    const resources = role.skills.flatMap((s) =>
      (RESOURCES_BY_SKILL.get(s.skillId) ?? []).map((r) => ({ ...r, skillName: s.skillName }))
    );

    return NextResponse.json({
      role,
      match,
      projects,
      resources,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
