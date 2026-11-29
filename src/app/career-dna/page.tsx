'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Dna, RefreshCw, ShieldCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CareerDnaRadarChart, SkillDependencyGraph } from '@/components/charts/career-charts';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';

export default function CareerDnaPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();
  const { toast } = useToast();
  const [recomputing, setRecomputing] = useState(false);

  async function recomputeDna() {
    setRecomputing(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        toast({ title: 'Could not refresh Career DNA', variant: 'error' });
        return;
      }
      await refresh();
      toast({ title: 'Career DNA refreshed from live evidence', variant: 'success' });
    } finally {
      setRecomputing(false);
    }
  }

  const dna = workspace?.profile.careerDnaSummary;

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !workspace || !dna ? (
        <EmptyState
          icon={<Dna className="h-6 w-6" />}
          title="Career DNA Not Generated Yet"
          description="Complete the 7-step onboarding flow to synthesize your Career DNA report."
          actionLabel="Complete Onboarding"
          actionHref="/onboarding"
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="cyan">Engine A · Career DNA</Badge>
                <AiModeBadge mode={dna.aiMode} />
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">{dna.archetypeTitle}</h1>
              <p className="mt-1 text-sm text-slate-300">{dna.headline}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={recomputeDna} disabled={recomputing}>
                <RefreshCw className={`h-4 w-4 ${recomputing ? 'animate-spin' : ''}`} />
                {recomputing ? 'Recomputing...' : 'Refresh DNA'}
              </Button>
              <Button size="sm" asChild>
                <Link href="/settings">Edit Profile</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Capability Signal Radar</CardTitle>
                <CardDescription>
                  Combines verified assessments, self-reported proficiency, and interest affinity.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CareerDnaRadarChart data={dna.topCapabilityDomains} />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>DNA Identity & Strategic Pivot</CardTitle>
                <CardDescription>{dna.academicAnchor}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                    <p className="text-xs text-slate-400">Verified Proof Ratio</p>
                    <p className="mt-1 text-2xl font-bold text-[#22D3EE]">
                      {dna.verifiedVsClaimedRatio}%
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Assessed vs claimed skills
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                    <p className="text-xs text-slate-400">Learning Modality</p>
                    <p className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                      {dna.learningStyleProfile}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#7565F6]/30 bg-[#7565F6]/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A5B4FC]">
                    Recommended Strategic Pivot
                  </p>
                  <p className="mt-1.5 text-sm text-slate-100">{dna.nextStrategicPivot}</p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Strongest Evidence Signals
                  </p>
                  <ul className="space-y-1.5">
                    {dna.strongestProofAreas.map((area) => (
                      <li
                        key={area}
                        className="flex items-center gap-2 rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] px-3 py-2 text-xs text-slate-200"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        {area}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Evidence Separation Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Self-Reported vs Objectively Assessed Skills</CardTitle>
                <CardDescription>
                  CareerVector strictly separates unverified claims from assessment-verified proof.
                </CardDescription>
              </div>
              <Button variant="cyan" size="sm" asChild>
                <Link href="/assessments">
                  Verify More Skills
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {workspace.skills.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F8FAFC]">{s.skillName}</span>
                      {s.verifiedProficiency ? (
                        <Badge variant="emerald">
                          <ShieldCheck className="h-3 w-3" />
                          Verified: {s.verifiedProficiency}
                        </Badge>
                      ) : (
                        <Badge variant="amber">
                          <AlertTriangle className="h-3 w-3" />
                          Unverified
                        </Badge>
                      )}
                    </div>
                    <p className="mt-2 text-slate-400">
                      Self-Reported: <strong className="text-slate-200">{s.selfProficiency}</strong> ·
                      Source: {s.evidenceSource}
                    </p>
                    <p className="mt-1 text-slate-400">
                      Confidence: <strong className="text-[#22D3EE]">{s.confidenceScore}%</strong>
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Skill Dependency Graph Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Target Track Prerequisite Dependency Graph</CardTitle>
              <CardDescription>
                Shows foundational prerequisites required before advancing to higher-order skills.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SkillDependencyGraph analysis={workspace.latestGapAnalysis} />
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
