'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GitCompare, ArrowLeftRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import type { CareerMatch, CareerRole, ProjectCatalogItem } from '@/types/domain';

interface ComparisonPayload {
  roleA: CareerRole;
  roleB: CareerRole;
  matchA: CareerMatch;
  matchB: CareerMatch;
  sharedSkills: string[];
  additionalSkillsForA: string[];
  additionalSkillsForB: string[];
  estimatedWeeksDelta: number;
  summary: string;
  projectsA: ProjectCatalogItem[];
  projectsB: ProjectCatalogItem[];
}

function CompareContent() {
  const searchParams = useSearchParams();
  const { workspace, aiStatus, loading: wsLoading } = useWorkspace();
  const [selectedRoleAId, setSelectedRoleAId] = useState<string>('');
  const [roleBId, setRoleBId] = useState(CURATED_CAREERS[4]!.id);
  const [comparison, setComparison] = useState<ComparisonPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const roleAId =
    selectedRoleAId ||
    searchParams.get('roleA') ||
    workspace?.profile.targetRoleId ||
    CURATED_CAREERS[9]!.id;

  useEffect(() => {
    if (wsLoading || !workspace) return;
    let active = true;
    fetch(
      `/api/careers/compare?roleA=${encodeURIComponent(roleAId)}&roleB=${encodeURIComponent(roleBId)}`,
      { cache: 'no-store' }
    )
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Could not compare career roles');
        return json.comparison as ComparisonPayload;
      })
      .then((comp) => {
        if (!active) return;
        setComparison(comp);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Comparison failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleAId, roleBId, wsLoading, workspace]);

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error || !comparison ? (
        <ErrorState message={error || 'Unable to compute career comparison'} />
      ) : (
        <div className="space-y-6">
          <div>
            <Badge variant="cyan">
              <GitCompare className="h-3 w-3" />
              Career What-If Simulator
            </Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">
              Compare Career Paths Side-by-Side
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Simulate switching tracks: compare missing skills, roadmap effort, and project demands before committing.
            </p>
          </div>

          <Card>
            <CardContent className="grid items-center gap-4 p-5 sm:grid-cols-11">
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-xs font-medium text-slate-400">Career Path A</label>
                <Select value={roleAId} onChange={(e) => setSelectedRoleAId(e.target.value)}>
                  {CURATED_CAREERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex justify-center sm:col-span-1">
                <ArrowLeftRight className="mt-4 h-5 w-5 text-[#22D3EE]" />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-xs font-medium text-slate-400">Career Path B</label>
                <Select value={roleBId} onChange={(e) => setRoleBId(e.target.value)}>
                  {CURATED_CAREERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#7565F6]/35">
            <CardHeader>
              <CardTitle>What-If Simulation Summary</CardTitle>
              <CardDescription>{comparison.summary}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4">
                <p className="text-xs text-slate-400">Transferable Shared Skills</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {comparison.sharedSkills.length}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {comparison.sharedSkills.join(', ') || 'Foundational CS overlap'}
                </p>
              </div>
              <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4">
                <p className="text-xs text-slate-400">Timeline Effort Delta</p>
                <p className="mt-1 text-2xl font-bold text-[#22D3EE]">
                  {comparison.estimatedWeeksDelta >= 0 ? `+${comparison.estimatedWeeksDelta}` : comparison.estimatedWeeksDelta} wks
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Relative effort switching A → B at {workspace?.profile.weeklyHours ?? 10}h/wk
                </p>
              </div>
              <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4">
                <p className="text-xs text-slate-400">Match Score Delta</p>
                <p className="mt-1 text-2xl font-bold text-[#A5B4FC]">
                  {comparison.matchA.matchScore}% vs {comparison.matchB.matchScore}%
                </p>
                <p className="mt-1 text-xs text-slate-400">Profile alignment comparison</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {[
              { role: comparison.roleA, match: comparison.matchA, extra: comparison.additionalSkillsForA, projects: comparison.projectsA },
              { role: comparison.roleB, match: comparison.matchB, extra: comparison.additionalSkillsForB, projects: comparison.projectsB },
            ].map((side) => (
              <Card key={side.role.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="default">{side.role.domain}</Badge>
                    <Badge variant="cyan">{side.match.matchScore}% Match</Badge>
                  </div>
                  <CardTitle className="mt-2">{side.role.title}</CardTitle>
                  <CardDescription>{side.role.shortSummary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div>
                    <p className="mb-1.5 font-semibold text-amber-300">
                      Additional Skills Needed Specifically for {side.role.title}
                    </p>
                    {side.extra.length > 0 ? (
                      <ul className="space-y-1">
                        {side.extra.map((s) => (
                          <li key={s} className="flex items-center gap-1.5 text-slate-300">
                            <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-emerald-300">All unique skills already covered!</p>
                    )}
                  </div>
                  <div>
                    <p className="mb-1.5 font-semibold text-[#A5B4FC]">Key Portfolio Projects</p>
                    <ul className="space-y-1">
                      {side.projects.map((p) => (
                        <li key={p.id} className="flex items-center gap-1.5 text-slate-300">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#22D3EE]" />
                          {p.title} ({p.difficulty}, {p.expectedDurationHours}h)
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CareerComparePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080D19]" />}>
      <CompareContent />
    </Suspense>
  );
}
