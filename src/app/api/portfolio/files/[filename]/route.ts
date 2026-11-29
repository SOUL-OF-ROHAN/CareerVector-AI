import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { handleApiError, requireApiUser } from '@/lib/api/http';
import { isSupabaseConfigured } from '@/lib/db/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { NotFoundError, ValidationError } from '@/lib/db/errors';

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const user = await requireApiUser();
    const { filename } = await context.params;
    const safeName = path.basename(decodeURIComponent(filename));
    if (!safeName || safeName.includes('..')) {
      throw new ValidationError('Invalid file name.');
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.storage
        .from('portfolio-evidence')
        .download(`${user.id}/${safeName}`);
      if (error || !data) throw new NotFoundError('Evidence file not found.');
      const buf = Buffer.from(await data.arrayBuffer());
      return new NextResponse(buf, {
        status: 200,
        headers: {
          'Content-Type': data.type || 'application/octet-stream',
          'Content-Disposition': `inline; filename="${safeName}"`,
        },
      });
    }

    const filePath = path.join(process.cwd(), '.data', 'uploads', user.id, safeName);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundError('Evidence file not found for this student.');
    }
    const bytes = fs.readFileSync(filePath);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `inline; filename="${safeName}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
