import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository, verifyGitHubRepositoryUrl } from '@/lib/db/repository';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { isSupabaseConfigured } from '@/lib/db/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ValidationError } from '@/lib/db/errors';

const EvidenceJsonSchema = z.object({
  skillId: z.string(),
  projectId: z.string().nullable().optional(),
  evidenceType: z.enum([
    'github_repo',
    'live_deployment',
    'certification',
    'assessment',
    'lab',
    'documentation',
  ]),
  title: z.string().min(2).max(140),
  description: z.string().max(1000).default(''),
  externalUrl: z.string().max(400).default(''),
  verifyGitHub: z.boolean().default(false),
});

export async function GET() {
  try {
    const user = await requireApiUser();
    const [evidence, skills] = await Promise.all([
      repository.getPortfolioEvidence(user.id),
      repository.getStudentSkills(user.id),
    ]);

    return NextResponse.json({ evidence, skills });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const contentType = request.headers.get('content-type') ?? '';

    let payload: z.infer<typeof EvidenceJsonSchema>;
    let savedFilePath = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const parsed = EvidenceJsonSchema.safeParse({
        skillId: String(form.get('skillId') ?? ''),
        projectId: form.get('projectId') ? String(form.get('projectId')) : null,
        evidenceType: String(form.get('evidenceType') ?? 'documentation'),
        title: String(form.get('title') ?? ''),
        description: String(form.get('description') ?? ''),
        externalUrl: String(form.get('externalUrl') ?? ''),
        verifyGitHub: String(form.get('verifyGitHub') ?? 'false') === 'true',
      });
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues[0]?.message ?? 'Invalid evidence form data.');
      }
      payload = parsed.data;

      const file = form.get('file');
      if (file instanceof File && file.size > 0) {
        if (file.size > 4 * 1024 * 1024) {
          throw new ValidationError('Evidence file size must be 4 MB or smaller.');
        }
        const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
        const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}`;
        const bytes = Buffer.from(await file.arrayBuffer());

        if (isSupabaseConfigured()) {
          const supabase = await createSupabaseServerClient();
          const objectPath = `${user.id}/${filename}`;
          const { error: uploadErr } = await supabase.storage
            .from('portfolio-evidence')
            .upload(objectPath, bytes, { contentType: file.type || 'application/octet-stream' });
          if (uploadErr) {
            throw new ValidationError(`File upload failed: ${uploadErr.message}`);
          }
          savedFilePath = `/api/portfolio/files/${encodeURIComponent(filename)}`;
        } else {
          const userDir = path.join(process.cwd(), '.data', 'uploads', user.id);
          fs.mkdirSync(userDir, { recursive: true });
          fs.writeFileSync(path.join(userDir, filename), bytes);
          savedFilePath = `/api/portfolio/files/${encodeURIComponent(filename)}`;
        }
      }
    } else {
      payload = await parseJsonBody(request, EvidenceJsonSchema);
    }

    if (!SKILL_MAP.has(payload.skillId)) {
      throw new ValidationError('Selected skill does not exist.');
    }

    let verificationStatus: 'self_submitted' | 'assessment_verified' | 'github_api_verified' =
      'self_submitted';
    let verificationDetails: Record<string, unknown> = {
      note: 'Submitted by student; external claim not automatically verified.',
    };

    if (payload.evidenceType === 'github_repo' && payload.externalUrl && payload.verifyGitHub) {
      const gh = await verifyGitHubRepositoryUrl(payload.externalUrl);
      if (gh.verified) {
        verificationStatus = 'github_api_verified';
        verificationDetails = gh.details;
      } else {
        verificationDetails = gh.details;
      }
    }

    const item = await repository.addPortfolioEvidence(user.id, {
      skillId: payload.skillId,
      projectId: payload.projectId ?? null,
      evidenceType: payload.evidenceType,
      title: payload.title.trim(),
      description: payload.description.trim(),
      externalUrl: payload.externalUrl.trim(),
      filePath: savedFilePath,
      verificationStatus,
      verificationDetails,
    });

    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: false,
      captureSnapshot: true,
      snapshotNotes: `Portfolio evidence submitted: ${item.title} (${item.verificationStatus}).`,
    });

    return NextResponse.json({ item, workspace }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
