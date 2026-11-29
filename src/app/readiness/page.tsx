'use client';

import React, { useEffect, useState } from 'react';
import { Award, Camera, Info, Sliders } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ReadinessBreakdownChart, ReadinessHistoryChart } from '@/components/charts/career-charts';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatDateShort } from '@/lib/utils';
import type { ReadinessSnapshot, ReadinessWeights } from '@/types/domain';

export default function ReadinessPage() {
  const { workspace, aiStatus, loading: wsLoading, refresh } = useWorkspace();
  const { toast } = useToast();

  const [liveScore, setLiveScore] = useState<ReadinessSnapshot | null>(null);
  const [snapshots, setSnapshots] = useState<ReadinessSnapshot[]>([]);
  const [weights, setWeights] = useState<ReadinessWeights>({
    skillCoverage: 30,
    assessmentPerformance: 25,
    projectCompletion: 20,
    evidenceQuality: 15,
    roadmapCompletion: 10,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadReadiness() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/readiness', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to fetch readiness');
      setLiveScore(json.liveScore);
      setSnapshots(json.snapshots ?? []);
      if (json.weights) setWeights(json.weights);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load readiness');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (wsLoading || !workspace) return;
    let active = true;
    fetch('/api/readiness', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to fetch readiness');
        return json;
      })
      .then((json) => {
        if (!active) return;
        setLiveScore(json.liveScore);
        setSnapshots(json.snapshots ?? []);
        if (json.weights) setWeights(json.weights);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load readiness');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wsLoading, workspace]);

  async function saveWeightsAndCapture() {
    setSaving(true);
    try {
      const res = await fetch('/api/readiness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weights,
          notes: 'Manual readiness snapshot & weight calibration.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not save snapshot', description: json.error, variant: 'error' });
        return;
      }
      toast({
        title: `Readiness Snapshot Captured: ${json.snapshot.overallScore}/100`,
        variant: 'success',
      });
      await refresh();
      await loadReadiness();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error || !liveScore ? (
        <ErrorState message={error || 'Unable to compute readiness'} onRetry={loadReadiness} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">
                <Award className="h-3 w-3" />
                Engine E · Career Readiness Intelligence
              </Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                Career Readiness · {liveScore.overallScore}/100
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Target Role: {liveScore.roleTitle} · Transparent metric breakdown with configurable weights.
              </p>
            </div>
            <Button onClick={saveWeightsAndCapture} disabled={saving}>
              <Camera className="h-4 w-4" />
              {saving ? 'Capturing...' : 'Save Weights & Snapshot'}
            </Button>
          </div>

          {/* Honest Disclaimer Banner */}
          <Card className="border-[#22D3EE]/30 bg-[#22D3EE]/5">
            <CardContent className="flex items-start gap-3 p-4 text-xs text-slate-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
              <p>
                <strong>Transparency Notice:</strong> This Career Readiness Score is an internal
                learning-progress indicator derived strictly from your verified skills, assessments,
                projects, evidence quality, and roadmap completion. It is <strong>not</strong> a
                job placement probability or employment guarantee.
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-5">
            {[
              { label: 'Skill Coverage', val: liveScore.skillCoverageScore, w: liveScore.weightsUsed.skillCoverage },
              { label: 'Assessments', val: liveScore.assessmentScore, w: liveScore.weightsUsed.assessmentPerformance },
              { label: 'Projects', val: liveScore.projectScore, w: liveScore.weightsUsed.projectCompletion },
              { label: 'Evidence Quality', val: liveScore.evidenceScore, w: liveScore.weightsUsed.evidenceQuality },
              { label: 'Roadmap Tasks', val: liveScore.roadmapScore, w: liveScore.weightsUsed.roadmapCompletion },
            ].map((m) => (
              <Card key={m.label}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{m.label}</span>
                    <span>{m.w}% wt</span>
                  </div>
                  <p className="mt-1 text-2xl font-bold text-white">{m.val}%</p>
                  <Progress value={m.val} className="mt-2" />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Component Contribution Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ReadinessBreakdownChart snapshot={liveScore} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Historical Readiness Progression</CardTitle>
              </CardHeader>
              <CardContent>
                <ReadinessHistoryChart snapshots={snapshots} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sliders className="h-4 w-4 text-[#A5B4FC]" />
                  Configurable Weighted Scoring Model
                </CardTitle>
                <CardDescription>
                  Weights automatically normalize to 100% when saved.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {(
                  [
                    ['skillCoverage', 'Required Skill Coverage'],
                    ['assessmentPerformance', 'Verified Assessment Performance'],
                    ['projectCompletion', 'Project & Milestone Completion'],
                    ['evidenceQuality', 'Portfolio Evidence Quality'],
                    ['roadmapCompletion', 'Roadmap Task Completion'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">{label}</span>
                      <span className="font-semibold text-[#22D3EE]">{weights[key]}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={weights[key]}
                      onChange={(e) =>
                        setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                      }
                      className="w-full accent-[#7565F6]"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle className="text-base">Remaining Gaps & Snapshot Log</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div>
                  <p className="mb-1.5 font-semibold text-amber-300">Active Gaps Holding Back Score</p>
                  <div className="flex flex-wrap gap-1.5">
                    {liveScore.remainingGaps.length > 0 ? (
                      liveScore.remainingGaps.map((g) => (
                        <Badge key={g} variant="amber">
                          {g}
                        </Badge>
                      ))
                    ) : (
                      <Badge variant="emerald">All core role gaps closed</Badge>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-slate-300">Recorded Snapshots ({snapshots.length})</p>
                  {[...snapshots].reverse().slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] p-2.5"
                    >
                      <div>
                        <span className="font-semibold text-white">{s.overallScore}/100</span>
                        <span className="ml-2 text-slate-400">{s.notes}</span>
                      </div>
                      <span className="shrink-0 text-slate-500">{formatDateShort(s.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
