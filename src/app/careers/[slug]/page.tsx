'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, ExternalLink, Layers, Target } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import type { CareerMatch, CareerRole, LearningResource, ProjectCatalogItem } from '@/types/domain';

export default function CareerDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { workspace, aiStatus, refresh } = useWorkspace({ redirectOnUnauth: false });
  const { toast } = useToast();

  const [role, setRole] = useState<CareerRole | null>(null);
  const [match, setMatch] = useState<CareerMatch | null>(null);
  const [projects, setProjects] = useState<ProjectCatalogItem[]>([]);
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settingTarget, setSettingTarget] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/careers/${params.slug}`, { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Role not found');
        setRole(json.role);
        setMatch(json.match);
        setProjects(json.projects ?? []);
        setResources(json.resources ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load career role');
      } finally {
        setLoading(false);
      }
    }
    if (params.slug) void load();
  }, [params.slug]);

  async function selectTarget() {
    if (!role) return;
    if (!workspace) {
      router.push('/auth');
      return;
    }
    setSettingTarget(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRoleId: role.id, regenerateRoadmap: true }),
      });
      if (!res.ok) {
        toast({ title: 'Could not update target role', variant: 'error' });
        return;
      }
      toast({
        title: `Target Role Set: ${role.title}`,
        description: 'Roadmap & Skill Gaps updated.',
        variant: 'success',
      });
      await refresh();
      router.push('/skill-gaps');
    } finally {
      setSettingTarget(false);
    }
  }

  const inner = loading ? (
    <PageSkeleton />
  ) : error || !role ? (
    <ErrorState message={error || 'Role not found'} />
  ) : (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/careers"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Career Explorer
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="cyan">{role.domain}</Badge>
            <Badge variant="default">Suggested Level: {role.suggestedExperienceLevel}</Badge>
            {match && <Badge variant="emerald">{match.matchScore}% Profile Alignment</Badge>}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">{role.title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-300">{role.description}</p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" asChild>
            <Link href={`/careers/compare?roleA=${role.id}`}>Compare Role</Link>
          </Button>
          <Button onClick={selectTarget} disabled={settingTarget}>
            <Target className="h-4 w-4" />
            {settingTarget
              ? 'Updating Plan...'
              : workspace?.profile.targetRoleId === role.id
                ? 'Active Target · View Gaps'
                : 'Set as Target Role'}
          </Button>
        </div>
      </div>

      {match && (
        <Card className="border-[#22D3EE]/30">
          <CardHeader>
            <CardTitle className="text-base">Transparent Match Breakdown ({match.matchScore}%)</CardTitle>
            <CardDescription>{match.whyMatches}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-5">
            {Object.entries(match.scoreBreakdown).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3 text-xs">
                <p className="capitalize text-slate-400">{k.replace(/([A-Z])/g, ' $1')}</p>
                <p className="mt-1 text-lg font-bold text-[#22D3EE]">{v}%</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Core Responsibilities</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-slate-300">
            {role.responsibilities.map((r) => (
              <div key={r} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <span>{r}</span>
              </div>
            ))}
            <div className="mt-4 rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 text-xs">
              <p className="font-semibold text-[#A5B4FC]">Interview Focus Areas</p>
              <p className="mt-1 text-slate-300">{role.interviewFocus.join(' · ')}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Role-to-Skill Matrix</CardTitle>
            <CardDescription>Required, prerequisite, and optional capabilities.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {role.skills.map((s) => (
              <div
                key={s.skillId}
                className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{s.skillName}</span>
                  <div className="flex gap-1.5">
                    <Badge
                      variant={
                        s.importance === 'prerequisite'
                          ? 'amber'
                          : s.importance === 'required'
                            ? 'cyan'
                            : 'slate'
                      }
                    >
                      {s.importance}
                    </Badge>
                    <Badge variant="default">Target: {s.targetProficiency}</Badge>
                  </div>
                </div>
                <p className="mt-1 text-slate-400">{s.whyRequired}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#7565F6]" />
              Recommended Role Projects
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.map((p) => (
              <div key={p.id} className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{p.title}</span>
                  <Badge variant="cyan">{p.difficulty}</Badge>
                </div>
                <p className="mt-1.5 text-slate-400">{p.problemStatement}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Traceable Curated Learning Resources</CardTitle>
            <CardDescription>Verified official documentation and lab guides.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {resources.slice(0, 6).map((r) => (
              <a
                key={r.id}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3 text-xs hover:border-[#22D3EE]"
              >
                <div>
                  <p className="font-medium text-white">{r.title}</p>
                  <p className="text-slate-400">
                    {r.provider} · {r.resourceType} · {r.estimatedMinutes}m
                  </p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
              </a>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  if (workspace) {
    return (
      <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
        {inner}
      </AppShell>
    );
  }
  return (
    <div className="cv-mesh-bg min-h-screen bg-[#080D19] px-4 py-8 text-[#F8FAFC] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">{inner}</div>
    </div>
  );
}
