import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody } from '@/lib/api/http';
import { isSupabaseConfigured } from '@/lib/db/env';
import { setLocalSessionCookie } from '@/lib/db/auth-session';
import { repository } from '@/lib/db/repository';

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  fullName: z.string().min(2, 'Full name is required').max(100),
});

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, RegisterSchema);
    const user = await repository.registerUser(body.email, body.password, body.fullName);

    if (!isSupabaseConfigured()) {
      await setLocalSessionCookie(user.id, user.email);
    }

    return NextResponse.json(
      {
        user,
        message: 'Student account created successfully.',
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
