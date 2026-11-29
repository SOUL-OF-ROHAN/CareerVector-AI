import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody } from '@/lib/api/http';
import { isSupabaseConfigured } from '@/lib/db/env';
import { setLocalSessionCookie } from '@/lib/db/auth-session';
import { repository } from '@/lib/db/repository';
import { DEMO_STUDENT_PASSWORD, DEMO_STUDENTS } from '@/lib/catalog/demo-profiles';
import { ValidationError } from '@/lib/db/errors';

const LoginSchema = z.union([
  z.object({
    demoEmail: z.string().email(),
  }),
  z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
]);

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, LoginSchema);

    let email: string;
    let password: string;
    if ('demoEmail' in body) {
      const matchedDemo = DEMO_STUDENTS.find(
        (d) => d.email.toLowerCase() === body.demoEmail.toLowerCase()
      );
      if (!matchedDemo) {
        throw new ValidationError('Unknown synthetic demo account.');
      }
      email = matchedDemo.email;
      password = DEMO_STUDENT_PASSWORD;
    } else {
      email = body.email;
      password = body.password;
    }

    const user = await repository.authenticateUser(email, password);
    if (!isSupabaseConfigured()) {
      await setLocalSessionCookie(user.id, user.email);
    }

    const profile = await repository.getProfile(user.id);
    return NextResponse.json({
      user,
      onboardingCompleted: profile?.onboardingCompleted ?? false,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
