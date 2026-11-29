'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AiExecutionMode, StudentWorkspaceState } from '@/types/domain';

interface MeResponse {
  user: { id: string; email: string; mode: 'supabase' | 'local-sqlite' };
  persistenceMode: 'supabase' | 'local-sqlite';
  ai: { configured: boolean; activeMode: AiExecutionMode; model: string };
  workspace: StudentWorkspaceState;
}

export function useWorkspace(options?: { redirectOnUnauth?: boolean }) {
  const redirectOnUnauth = options?.redirectOnUnauth ?? true;
  const router = useRouter();
  const [data, setData] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMe = useCallback(async (): Promise<MeResponse | null> => {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (res.status === 401) {
      if (redirectOnUnauth) {
        router.replace('/auth');
      }
      return null;
    }
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Failed to load student workspace');
    }
    return json as MeResponse;
  }, [redirectOnUnauth, router]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchMe();
      setData(next);
      return next;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace');
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchMe]);

  useEffect(() => {
    let active = true;
    fetchMe()
      .then((next) => {
        if (!active) return;
        setData(next);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load workspace');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchMe]);

  return {
    data,
    workspace: data?.workspace ?? null,
    aiStatus: data?.ai ?? null,
    persistenceMode: data?.persistenceMode ?? 'local-sqlite',
    loading,
    error,
    refresh,
  };
}
