'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Compass, GitCompare, Search, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/input';
import { PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import type { CareerMatch, CareerRole } from '@/types/domain';

type RoleWithMatch = CareerRole & { match: CareerMatch | null };

export default function CareersExplorerPage() {
  const { workspace, aiStatus, refresh } = useWorkspace({ redirectOnUnauth: false });
  const { toast } = useToast();
  const [roles, setRoles] = useState<RoleWithMatch[]>([]);
  const [topMatches, setTopMatches] = useState<CareerMatch[]>([]);
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  async function loadRoles(q = query, domain = domainFilter, level = levelFilter) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (domain !== 'all') params.set('domain', domain);
      if (level !== 'all') params.set('level', level);
      const res = await fetch(`/api/careers?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      setRoles(data.roles ?? []);
      setTopMatches(data.topMatches ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch('/api/careers', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setRoles(data.roles ?? []);
        setTopMatches(data.topMatches ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function setAsTarget(roleId: string, title: string) {
    if (!workspace) {
      toast({ title: 'Sign in required', description: 'Sign in to set your target career.', variant: 'info' });
      return;
    }
    setUpdatingRoleId(roleId);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRoleId: roleId, regenerateRoadmap: true }),
      });
      if (!res.ok) {
        toast({ title: 'Could not update target role', variant: 'error' });
        return;
      }
      toast({
        title: `Target Role Updated: ${title}`,
        description: 'Skill gaps and adaptive roadmap recalculated for this role.',
        variant: 'success',
      });
      await refresh();
      await loadRoles();
    } finally {
      setUpdatingRoleId(null);
    }
  }

  const domains = Array.from(new Set(roles.map((r) => r.domain)));

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="cyan">Engine B · Career Discovery</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Technology Career Explorer</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search 15 curated career tracks with transparent role-to-skill matching and explainable reasoning.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/careers/compare">
              <GitCompare className="h-4 w-4" />
              What-If Simulator
            </Link>
          </Button>
          {!workspace && (
            <Button size="sm" asChild>
              <Link href="/auth">Sign In for Personalized Scores</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Top 3 Recommendations */}
      {topMatches.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="h-4 w-4 text-[#22D3EE]" />
              Your Top 3 Career Matches
            </h2>
            <span className="text-xs text-slate-400">
              Alignment score reflects profile fit—never a job placement guarantee.
            </span>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {topMatches.slice(0, 3).map((m, idx) => (
              <Card key={m.id} className="border-[#7565F6]/35">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant={idx === 0 ? 'cyan' : 'default'}>Rank #{idx + 1}</Badge>
                    <span className="text-lg font-bold text-[#22D3EE]">{m.matchScore}%</span>
                  </div>
                  <CardTitle className="mt-2">{m.roleTitle}</CardTitle>
                  <CardDescription>{m.domain}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <p className="text-slate-300">{m.whyMatches}</p>
                  <div className="rounded-lg bg-[#0A1121] p-2.5">
                    <p className="font-semibold text-emerald-300">Matching Strengths</p>
                    <p className="mt-1 text-slate-300">{m.matchingStrengths.slice(0, 3).join(', ')}</p>
                  </div>
                  <div className="rounded-lg bg-[#0A1121] p-2.5">
                    <p className="font-semibold text-amber-300">Missing Skills</p>
                    <p className="mt-1 text-slate-300">
                      {m.missingSkills.length > 0 ? m.missingSkills.slice(0, 3).join(', ') : 'Core baseline met'}
                    </p>
                  </div>
                  <p className="text-[#A5B4FC]">
                    <strong>First Action:</strong> {m.suggestedFirstAction}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" variant="secondary" className="flex-1" asChild>
                      <Link href={`/careers/${m.roleSlug}`}>Inspect Role</Link>
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={updatingRoleId === m.roleId || workspace?.profile.targetRoleId === m.roleId}
                      onClick={() => setAsTarget(m.roleId, m.roleTitle)}
                    >
                      {workspace?.profile.targetRoleId === m.roleId ? 'Active Target' : 'Select Target'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search role, skill (e.g., Python, SIEM, React, Kubernetes)..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                void loadRoles(e.target.value, domainFilter, levelFilter);
              }}
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value);
                void loadRoles(query, e.target.value, levelFilter);
              }}
            >
              <option value="all">All Domains</option>
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                void loadRoles(query, domainFilter, e.target.value);
              }}
            >
              <option value="all">All Experience Levels</option>
              <option value="Beginner">Beginner Friendly</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <PageSkeleton />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => {
            const isTarget = workspace?.profile.targetRoleId === role.id;
            return (
              <Card key={role.id} className="cv-glass-interactive flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="slate">{role.domain}</Badge>
                    {role.match ? (
                      <Badge variant="cyan">{role.match.matchScore}% Match</Badge>
                    ) : (
                      <Badge variant="default">{role.suggestedExperienceLevel}</Badge>
                    )}
                  </div>
                  <CardTitle className="mt-2 flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#A5B4FC]" />
                    {role.title}
                  </CardTitle>
                  <CardDescription>{role.shortSummary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {role.skills.slice(0, 5).map((sk) => (
                      <span
                        key={sk.skillId}
                        className="rounded-md border border-[#A5B4FC]/15 bg-[#0A1121] px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {sk.skillName}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button variant="secondary" size="sm" className="flex-1" asChild>
                      <Link href={`/careers/${role.slug}`}>
                        Details <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {workspace && (
                      <Button
                        size="sm"
                        variant={isTarget ? 'cyan' : 'default'}
                        disabled={isTarget || updatingRoleId === role.id}
                        onClick={() => setAsTarget(role.id, role.title)}
                      >
                        {isTarget ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Target
                          </>
                        ) : updatingRoleId === role.id ? (
                          'Setting...'
                        ) : (
                          'Set Target'
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  if (workspace) {
    return (
      <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
        {content}
      </AppShell>
    );
  }

  return (
    <div className="cv-mesh-bg min-h-screen bg-[#080D19] px-4 py-8 text-[#F8FAFC] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">{content}</div>
    </div>
  );
}
