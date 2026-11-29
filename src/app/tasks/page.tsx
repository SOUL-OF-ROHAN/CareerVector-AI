'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CheckSquare, Clock, PauseCircle, Zap } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatMinutes } from '@/lib/utils';
import type { RoadmapTask } from '@/types/domain';

export default function DailyTasksPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();
  const { toast } = useToast();
  const [filter, setFilter] = useState<'active' | 'completed' | 'postponed' | 'all'>('active');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const allTasks = workspace?.activeRoadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const filtered = allTasks.filter((t) => {
    if (filter === 'active') return t.status === 'pending' || t.status === 'in_progress';
    if (filter === 'completed') return t.status === 'completed';
    if (filter === 'postponed') return t.status === 'postponed';
    return true;
  });

  async function setStatus(task: RoadmapTask, status: RoadmapTask['status']) {
    setUpdatingId(task.id);
    try {
      const res = await fetch(`/api/roadmap/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          postponeReason: status === 'postponed' ? 'Postponed from Daily Tasks queue' : null,
        }),
      });
      if (!res.ok) {
        toast({ title: 'Could not update task', variant: 'error' });
        return;
      }
      toast({
        title: status === 'completed' ? 'Task completed!' : `Task marked ${status}`,
        variant: 'success',
      });
      await refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !workspace?.activeRoadmap ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="No Daily Tasks Queued Yet"
          description="Generate your personalized learning roadmap first to populate actionable daily study tasks."
          actionLabel="Open Learning Roadmap"
          actionHref="/roadmap"
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">Daily Execution Workspace</Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">Daily Learning Tasks</h1>
              <p className="mt-1 text-sm text-slate-400">
                Actionable steps scheduled inside your {workspace.profile.weeklyHours}h/week budget.
              </p>
            </div>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/roadmap">Full Timeline & Recalculate</Link>
            </Button>
          </div>

          <Card className="border-[#22D3EE]/30">
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <Badge variant="cyan">
                  <Zap className="h-3 w-3" />
                  Today’s Smart Priority
                </Badge>
                <p className="mt-1.5 text-base font-semibold text-white">
                  {workspace.smartNextAction.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {workspace.smartNextAction.rationale}
                </p>
              </div>
              <Button size="sm" asChild>
                <Link href={workspace.smartNextAction.href}>Focus Now</Link>
              </Button>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'active', label: `Active (${allTasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length})` },
                { id: 'postponed', label: `Postponed (${allTasks.filter((t) => t.status === 'postponed').length})` },
                { id: 'completed', label: `Completed (${allTasks.filter((t) => t.status === 'completed').length})` },
                { id: 'all', label: `All (${allTasks.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition ${
                  filter === tab.id
                    ? 'border-[#7565F6] bg-[#7565F6]/20 text-white'
                    : 'border-[#A5B4FC]/18 bg-[#0A1121] text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.map((task) => (
              <Card key={task.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="slate">
                        Week {task.weekNumber} · {task.dayLabel}
                      </Badge>
                      <Badge variant="default">{task.taskType}</Badge>
                      {task.skillName && <Badge variant="cyan">{task.skillName}</Badge>}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {formatMinutes(task.estimatedMinutes)}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-base">{task.title}</CardTitle>
                  <CardDescription>{task.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col justify-between gap-3 pt-0 sm:flex-row sm:items-center">
                  <p className="text-xs text-[#A5B4FC]">
                    <strong>Practical Drill:</strong> {task.practicalExercise}
                  </p>
                  <div className="flex shrink-0 gap-2">
                    {task.status !== 'completed' ? (
                      <Button
                        size="sm"
                        disabled={updatingId === task.id}
                        onClick={() => setStatus(task, 'completed')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={updatingId === task.id}
                        onClick={() => setStatus(task, 'pending')}
                      >
                        Reopen
                      </Button>
                    )}
                    {task.status !== 'postponed' && task.status !== 'completed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updatingId === task.id}
                        onClick={() => setStatus(task, 'postponed')}
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        Postpone
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {filtered.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center text-sm text-slate-400">
                  No tasks in this filter category.
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
