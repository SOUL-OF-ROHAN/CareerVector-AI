'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Map,
  PauseCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatDateShort, formatMinutes } from '@/lib/utils';
import type { RoadmapTask } from '@/types/domain';

export default function RoadmapPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();
  const { toast } = useToast();

  const [weeklyHours, setWeeklyHours] = useState<number | null>(null);
  const [timelineWeeks, setTimelineWeeks] = useState<number | null>(null);
  const [recalcReason, setRecalcReason] = useState('Adjusted weekly hours and postponed task recovery.');
  const [busy, setBusy] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const roadmap = workspace?.activeRoadmap ?? null;
  const activeHours = weeklyHours ?? roadmap?.weeklyHours ?? workspace?.profile.weeklyHours ?? 10;
  const activeWeeks =
    timelineWeeks ?? roadmap?.totalWeeks ?? workspace?.profile.targetTimelineWeeks ?? 12;

  async function generateFreshRoadmap() {
    setBusy(true);
    try {
      const res = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleId: workspace?.profile.targetRoleId ?? undefined,
          weeklyHours: activeHours,
          targetTimelineWeeks: activeWeeks,
          reason: 'Generated individualized roadmap from latest skill gap intelligence.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not generate roadmap', description: json.error, variant: 'error' });
        return;
      }
      toast({ title: 'Adaptive Roadmap Generated', variant: 'success' });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function recalculateRoadmap() {
    setBusy(true);
    try {
      const res = await fetch('/api/roadmap', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weeklyHours: activeHours,
          targetTimelineWeeks: activeWeeks,
          reason: recalcReason.trim() || 'Recalculated after schedule shift or verified skill updates.',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Recalculation failed', description: json.error, variant: 'error' });
        return;
      }
      toast({
        title: 'Roadmap Recalculated',
        description: 'Plan adapted while preserving completed milestones.',
        variant: 'success',
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function updateTask(
    task: RoadmapTask,
    status: RoadmapTask['status'],
    postponeReason?: string
  ) {
    setUpdatingTaskId(task.id);
    try {
      const res = await fetch(`/api/roadmap/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, postponeReason: postponeReason ?? null }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Task update failed', description: json.error, variant: 'error' });
        return;
      }
      toast({
        title:
          status === 'completed'
            ? 'Task Completed & Readiness Synced'
            : status === 'postponed'
              ? 'Task Marked Postponed'
              : 'Task Status Updated',
        variant: status === 'postponed' ? 'info' : 'success',
      });
      await refresh();
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const allTasks = roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const completedCount = allTasks.filter((t) => t.status === 'completed').length;
  const postponedCount = allTasks.filter((t) => t.status === 'postponed').length;
  const pct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !roadmap ? (
        <EmptyState
          icon={<Map className="h-6 w-6" />}
          title="No Active Learning Roadmap Yet"
          description="Generate an individualized week-by-week plan aligned to your skill gaps, schedule, and learning preferences."
          actionLabel={busy ? 'Generating...' : 'Generate Adaptive Roadmap'}
          onAction={generateFreshRoadmap}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">Engine D · Adaptive Roadmap</Badge>
                <AiModeBadge mode={roadmap.generationMode} />
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">{roadmap.title}</h1>
              <p className="mt-1 text-sm text-slate-400">
                {roadmap.totalWeeks} weeks · {roadmap.weeklyHours} hrs/week · {completedCount}/
                {allTasks.length} tasks done
                {postponedCount > 0 ? ` · ${postponedCount} postponed` : ''}
              </p>
            </div>

            <Button variant="secondary" size="sm" onClick={generateFreshRoadmap} disabled={busy}>
              <Sparkles className="h-4 w-4" />
              Rebuild Fresh Plan
            </Button>
          </div>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Overall Roadmap Completion</span>
                <span className="font-semibold text-[#22D3EE]">{pct}%</span>
              </div>
              <Progress value={pct} className="mt-2" />
            </CardContent>
          </Card>

          {/* Adaptive Recalculation Bar */}
          <Card className="border-[#7565F6]/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Adaptive Schedule & Delay Recalculator</CardTitle>
              <CardDescription>
                Adjust weekly study budget or recover postponed tasks—CareerVector explains every adaptation.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Hrs / Week</label>
                <Input
                  type="number"
                  min={2}
                  max={60}
                  value={activeHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-slate-400">Weeks</label>
                <Select
                  value={String(activeWeeks)}
                  onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                >
                  <option value="6">6 wks</option>
                  <option value="8">8 wks</option>
                  <option value="12">12 wks</option>
                  <option value="16">16 wks</option>
                  <option value="24">24 wks</option>
                </Select>
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs text-slate-400">Reason for Adjustment</label>
                <Input
                  value={recalcReason}
                  onChange={(e) => setRecalcReason(e.target.value)}
                  placeholder="e.g., Exam week delay or Python verified..."
                />
              </div>
              <div className="flex items-end sm:col-span-3">
                <Button className="w-full" onClick={recalculateRoadmap} disabled={busy}>
                  <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
                  {busy ? 'Adapting...' : 'Recalculate Roadmap'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Phases & Weekly Tasks */}
          <div className="space-y-6">
            {roadmap.phases.map((phase) => {
              const pDone = phase.tasks.filter((t) => t.status === 'completed').length;
              return (
                <Card key={phase.id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="cyan">
                          Weeks {phase.weekStart}–{phase.weekEnd}
                        </Badge>
                        <Badge variant="slate">~{phase.estimatedHours} hrs total</Badge>
                      </div>
                      <span className="text-xs font-medium text-emerald-300">
                        {pDone}/{phase.tasks.length} tasks done
                      </span>
                    </div>
                    <CardTitle className="mt-2">{phase.title}</CardTitle>
                    <CardDescription>{phase.objective}</CardDescription>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-md bg-[#0A1121] px-2.5 py-1 text-[#A5B4FC]">
                        Milestone: {phase.projectMilestone}
                      </span>
                      <span className="rounded-md bg-[#0A1121] px-2.5 py-1 text-slate-300">
                        Outcome: {phase.expectedOutcome}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {phase.tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`rounded-xl border p-4 text-xs transition ${
                          task.status === 'completed'
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : task.status === 'postponed'
                              ? 'border-amber-500/35 bg-amber-500/5'
                              : 'border-[#A5B4FC]/15 bg-[#0A1121]'
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="slate">
                                W{task.weekNumber} · {task.dayLabel}
                              </Badge>
                              <Badge variant="default">{task.taskType}</Badge>
                              {task.skillName && <Badge variant="cyan">{task.skillName}</Badge>}
                              <span className="flex items-center gap-1 text-slate-400">
                                <Clock className="h-3 w-3" />
                                {formatMinutes(task.estimatedMinutes)}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-white">{task.title}</p>
                            <p className="text-slate-300">{task.description}</p>
                            <p className="text-[#A5B4FC]">
                              <strong>Exercise:</strong> {task.practicalExercise}
                            </p>
                            {task.resourceUrl && (
                              <a
                                href={task.resourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                              >
                                {task.resourceTitle}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {task.status === 'postponed' && task.postponeReason && (
                              <p className="text-amber-300">
                                Postpone note: {task.postponeReason}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-wrap gap-2">
                            {task.status !== 'completed' ? (
                              <Button
                                size="sm"
                                disabled={updatingTaskId === task.id}
                                onClick={() => updateTask(task, 'completed')}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Complete
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={updatingTaskId === task.id}
                                onClick={() => updateTask(task, 'pending')}
                              >
                                Completed ✓
                              </Button>
                            )}
                            {task.status !== 'postponed' && task.status !== 'completed' && (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={updatingTaskId === task.id}
                                onClick={() =>
                                  updateTask(task, 'postponed', 'Rescheduled by student')
                                }
                              >
                                <PauseCircle className="h-3.5 w-3.5" />
                                Postpone
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Adaptation Log */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-[#22D3EE]" />
                Roadmap Adaptation Changelog
              </CardTitle>
              <CardDescription>
                Explains when and why your learning plan adapted.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {roadmap.adaptationLog.map((entry, idx) => (
                <div
                  key={`${entry.timestamp}-${idx}`}
                  className="rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#A5B4FC]">{entry.reason}</span>
                    <span className="text-slate-500">{formatDateShort(entry.timestamp)}</span>
                  </div>
                  <p className="mt-1 text-slate-300">{entry.changesSummary}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
