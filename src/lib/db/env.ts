export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return false;
  if (
    url.includes('your-project-id') ||
    anonKey.includes('your-supabase-anon-key') ||
    !url.startsWith('https://')
  ) {
    return false;
  }
  return true;
}

export function isSupabaseAdminConfigured(): boolean {
  if (!isSupabaseConfigured()) return false;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(serviceKey && !serviceKey.includes('your-supabase-service-role-key'));
}

export function getPersistenceMode(): 'supabase' | 'local-sqlite' {
  return isSupabaseConfigured() ? 'supabase' : 'local-sqlite';
}
