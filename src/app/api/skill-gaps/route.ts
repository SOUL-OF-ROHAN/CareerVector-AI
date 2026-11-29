import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { runSkillGapAnalysisService } from '@/lib/ai/services';
import { CAREER_MAP, CURATED_CAREERS } from '@/lib/catalog/careers';
import { ValidationError } from '@/lib/db/errors';

const GapRequestSchema = z.object({
  roleId: z.string(),
});

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const profile = await repository.getProfile(user.id);
    const roleId = searchParams.get('roleId') || profile?.targetRoleId || CURATED_CAREERS[0]!.id;
    if (!CAREER_MAP.has(roleId)) throw new ValidationError('Invalid career roleId.');

    const [skills, evidence, existing] = await Promise.all([
      repository.getStudentSkills(user.id),
      repository.getPortfolioEvidence(user.id),
      repository.getLatestSkillGapAnalysis(user.id, roleId),
    ]);

    if (existing) {
      return NextResponse.json({ analysis: existing });
    }

    const res = await runSkillGapAnalysisService({ userId: user.id, roleId, skills, evidence });
    const saved = await repository.saveSkillGapAnalysis(user.id, res.analysis);
    return NextResponse.json({ analysis: saved, note: res.note });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, GapRequestSchema);
    if (!CAREER_MAP.has(body.roleId)) throw new ValidationError('Invalid career roleId.');

    const [skills, evidence] = await Promise.all([
      repository.getStudentSkills(user.id),
      repository.getPortfolioEvidence(user.id),
    ]);

    const res = await runSkillGapAnalysisService({
      userId: user.id,
      roleId: body.roleId,
      skills,
      evidence,
    });
    const saved = await repository.saveSkillGapAnalysis(user.id, res.analysis);
    return NextResponse.json({ analysis: saved, note: res.note });
  } catch (error) {
    return handleApiError(error);
  }
}
