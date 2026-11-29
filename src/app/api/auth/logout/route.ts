import { NextResponse } from 'next/server';
import { clearLocalSessionCookie } from '@/lib/db/auth-session';
import { isSupabaseConfigured } from '@/lib/db/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore if session already expired
    }
  }
  await clearLocalSessionCookie();
  return NextResponse.json({ success: true });
}
