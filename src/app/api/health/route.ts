import { NextResponse } from 'next/server';
import { getPersistenceMode } from '@/lib/db/env';
import { getAiStatusSummary } from '@/lib/ai/provider';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { CURATED_SKILLS } from '@/lib/catalog/skills';
import { CURATED_PROJECTS } from '@/lib/catalog/projects';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'CareerVector AI',
    persistenceMode: getPersistenceMode(),
    ai: getAiStatusSummary(),
    catalog: {
      careers: CURATED_CAREERS.length,
      skills: CURATED_SKILLS.length,
      projects: CURATED_PROJECTS.length,
    },
    timestamp: new Date().toISOString(),
  });
}
