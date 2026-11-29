'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Clock, RefreshCw, ShieldCheck, Target } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/input';
import { SkillDependencyGraph } from '@/components/charts/career-charts';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import type { SkillGapAnalysis, SkillGapItem } from '@/types/domain';

function GapItemRow({ item }: { item: SkillGapItem }) {
  return (
    <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {item.priorityRank > 0 && <Badge variant="slate">#{item.priorityRank}</Badge>}
          <span className="text-sm font-semibold text-white">{item.skillName}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge
            variant={
              item.gapLevel === 'Met'
                ? 'emerald'
                : item.gapLevel === 'Critical Gap'
                  ? 'rose'
                  : 'amber'
            }
          >
            {item.gapLevel}
          </Badge>
          {item.estimatedHours > 0 && (
            <Badge variant="slate">
              <Clock className="h-3 w-3" />~{item.estimatedHours}h
            </Badge>
          )}
        </div>
      </div>

      <div className="mt-3 grid gap-2 rounded-lg border border-[#A5B4FC]/10 bg-[#080D19] p-2.5 sm:grid-cols-3">
        <div>
          <span className="text-slate-500">Self-Reported:</span>{' '}
          <strong className="text-slate-200">{item.currentSelfProficiency}</strong>
        </div>
        <div>
          <span className="text-slate-500">Assessed Proof:</span>{' '}
          <strong
            className={
              item.verifiedProficiency === 'Unverified' ? 'text-amber-300' : 'text-emerald-300'
            }
          >
            {item.verifiedProficiency}
          </strong>
        </div>
        <div>
          <span className="text-slate-500">Target Level:</span>{' '}
          <strong className="text-[#22D3EE]">{item.targetProficiency}</strong>
        </div>
      </div>

      <p className="mt-2.5 text-slate-300">
        <strong className="text-[#A5B4FC]">Why Required:</strong> {item.whyRequired}
      </p>
      <p className="mt-1 text-slate-200">
        <strong className="text-[#22D3EE]">Action:</strong> {item.recommendedAction}
      </p>
      {item.prerequisites.length > 0 && (
        <p className="mt-1 text-[11px] text-slate-400">
          Prerequisites: {item.prerequisites.join(', ')}
        </p>
      )}
    </div>
  );
}

export default function SkillGapsPage() {
  const { workspace, aiStatus, loading: wsLoading } = useWorkspace();
  const { toast } = useToast();
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [analysis, setAnalysis] = useState<SkillGapAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roleId = selectedRoleId || workspace?.profile.targetRoleId || CURATED_CAREERS[0]!.id;

  async function fetchAnalysis(targetId: string, forceRun = false) {
    if (!targetId) return;
    if (forceRun) setAnalyzing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        forceRun ? '/api/skill-gaps' : `/api/skill-gaps?roleId=${encodeURIComponent(targetId)}`,
        {
          method: forceRun ? 'POST' : 'GET',
          headers: forceRun ? { 'Content-Type': 'application/json' } : undefined,
          body: forceRun ? JSON.stringify({ roleId: targetId }) : undefined,
          cache: 'no-store',
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to analyze skill gaps');
      setAnalysis(json.analysis);
      if (forceRun) {
        toast({ title: 'Skill gap intelligence refreshed', variant: 'success' });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load skill gaps');
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    if (wsLoading || !workspace || !roleId) return;
    let active = true;
    fetch(`/api/skill-gaps?roleId=${encodeURIComponent(roleId)}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to analyze skill gaps');
        return json.analysis as SkillGapAnalysis;
      })
      .then((resAnalysis) => {
        if (!active) return;
        setAnalysis(resAnalysis);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load skill gaps');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleId, wsLoading, workspace]);

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error || !analysis ? (
        <ErrorState message={error || 'No gap analysis available'} onRetry={() => fetchAnalysis(roleId, true)} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="cyan">
                  <Target className="h-3 w-3" />
                  Engine C · Skill Gap Intelligence
                </Badge>
                <AiModeBadge mode={analysis.aiMode} />
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                Skill Gap Analysis · {analysis.roleTitle}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{analysis.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                className="w-56"
                value={roleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
              >
                {CURATED_CAREERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fetchAnalysis(roleId, true)}
                disabled={analyzing}
              >
                <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
                Re-Analyze
              </Button>
            </div>
          </div>

          {/* Summary Bar */}
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-400">Strong Skills</p>
                <p className="mt-1 text-2xl font-bold text-emerald-400">
                  {analysis.strongSkills.length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-400">Critical Missing</p>
                <p className="mt-1 text-2xl font-bold text-rose-400">
                  {analysis.criticalMissingSkills.length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-400">Need Improvement / Proof</p>
                <p className="mt-1 text-2xl font-bold text-amber-300">
                  {analysis.improvingSkills.length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-slate-400">Estimated Gap Effort</p>
                <p className="mt-1 text-2xl font-bold text-[#22D3EE]">
                  {analysis.estimatedTotalHours} hrs
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Priority Learning Order */}
          {analysis.priorityOrder.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Priority Learning Order (Foundations First)</CardTitle>
                  <CardDescription>
                    Sequenced respecting prerequisite dependencies and target role weights.
                  </CardDescription>
                </div>
                <Button size="sm" asChild>
                  <Link href="/roadmap">Open Adaptive Roadmap</Link>
                </Button>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {analysis.priorityOrder.map((skill, idx) => (
                  <Badge key={skill} variant={idx < 2 ? 'cyan' : 'default'}>
                    {idx + 1}. {skill}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Critical Missing Skills */}
          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-rose-300">
              <AlertCircle className="h-4 w-4" />
              Critical Missing & Prerequisite Gaps ({analysis.criticalMissingSkills.length})
            </h2>
            {analysis.criticalMissingSkills.length === 0 ? (
              <p className="text-sm text-slate-400">No critical missing gaps for this role.</p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {analysis.criticalMissingSkills.map((item) => (
                  <GapItemRow key={item.skillId} item={item} />
                ))}
              </div>
            )}
          </div>

          {/* Skills Requiring Improvement */}
          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              Skills Requiring Improvement or Objective Proof ({analysis.improvingSkills.length})
            </h2>
            {analysis.improvingSkills.length === 0 ? (
              <p className="text-sm text-slate-400">No moderate improvement items right now.</p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {analysis.improvingSkills.map((item) => (
                  <GapItemRow key={item.skillId} item={item} />
                ))}
              </div>
            )}
          </div>

          {/* Strong Existing Skills */}
          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Strong Existing Skills ({analysis.strongSkills.length})
            </h2>
            {analysis.strongSkills.length === 0 ? (
              <p className="text-sm text-slate-400">
                Verify your existing skills via diagnostic assessments to move them into verified strengths.
              </p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {analysis.strongSkills.map((item) => (
                  <GapItemRow key={item.skillId} item={item} />
                ))}
              </div>
            )}
          </div>

          {/* Skill Dependency Graph */}
          <Card>
            <CardHeader>
              <CardTitle>Skill Prerequisite Dependency Graph</CardTitle>
              <CardDescription>
                Shows which foundational capabilities unlock intermediate and advanced topics.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SkillDependencyGraph analysis={analysis} />
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
