import { NextResponse } from 'next/server';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { getAuthenticatedUser } from '@/lib/db/auth-session';
import { repository } from '@/lib/db/repository';
import { handleApiError } from '@/lib/api/http';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') ?? '').trim().toLowerCase();
    const domain = (searchParams.get('domain') ?? '').trim().toLowerCase();
    const level = (searchParams.get('level') ?? '').trim().toLowerCase();

    const filtered = CURATED_CAREERS.filter((role) => {
      if (domain && domain !== 'all' && role.domain.toLowerCase() !== domain) return false;
      if (level && level !== 'all' && role.suggestedExperienceLevel.toLowerCase() !== level) {
        return false;
      }
      if (!query) return true;
      return (
        role.title.toLowerCase().includes(query) ||
        role.domain.toLowerCase().includes(query) ||
        role.shortSummary.toLowerCase().includes(query) ||
        role.skills.some((s) => s.skillName.toLowerCase().includes(query))
      );
    });

    const user = await getAuthenticatedUser();
    const matches = user ? await repository.getCareerMatches(user.id) : [];
    const matchByRoleId = new Map(matches.map((m) => [m.roleId, m]));

    const roles = filtered.map((role) => ({
      ...role,
      match: matchByRoleId.get(role.id) ?? null,
    }));

    return NextResponse.json({
      roles,
      topMatches: matches.slice(0, 3),
      disclaimer:
        'Career match percentages represent transparent alignment against skills, interests, and experience—never an employment guarantee.',
    });
  } catch (error) {
    return handleApiError(error);
  }
}
