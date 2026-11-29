'use client';

import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Sparkles, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatDateShort } from '@/lib/utils';

export default function WeeklyReviewPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);

  async function generateReview() {
    setGenerating(true);
    try {
      const res = await fetch('/api/weekly-review', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not generate weekly review', description: json.error, variant: 'error' });
        return;
      }
      toast({ title: 'Weekly Career Review Generated', variant: 'success' });
      await refresh();
    } finally {
      setGenerating(false);
    }
  }

  // Career Progress Timeline combining onboarding, assessments, evidence, and snapshots
  const timelineEvents = [
    ...(workspace?.profile.onboardingCompleted
      ? [
          {
            id: 'onboard',
            date: workspace.profile.createdAt,
            title: 'Career DNA Onboarding Completed',
            detail: `Profile initialized (${workspace.skills.length} tracked skills, ${workspace.profile.weeklyHours}h/wk).`,
          },
        ]
      : []),
    ...(workspace?.attempts
      .filter((a) => a.status === 'completed')
      .map((a) => ({
        id: `att-${a.id}`,
        date: a.completedAt ?? a.startedAt,
        title: `Assessment Completed: ${a.assessmentTitle ?? a.roleTitle}`,
        detail: `Score ${a.scorePercent}% · Confidence: ${a.confidenceLevel}`,
      })) ?? []),
    ...(workspace?.evidence.map((e) => ({
      id: `ev-${e.id}`,
      date: e.submittedAt,
      title: `Portfolio Evidence: ${e.title}`,
      detail: `${e.skillName ?? 'Skill'} · ${e.verificationStatus.replaceAll('_', ' ')}`,
    })) ?? []),
    ...(workspace?.readinessSnapshots.map((s) => ({
      id: `snap-${s.id}`,
      date: s.createdAt,
      title: `Readiness Snapshot: ${s.overallScore}/100`,
      detail: s.notes,
    })) ?? []),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">
                <CalendarCheck className="h-3 w-3" />
                Weekly Career Review & Progress Timeline
              </Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">Weekly Review</h1>
              <p className="mt-1 text-sm text-slate-400">
                Inspect completed tasks, verified skills, project momentum, missed items, and next week’s priorities.
              </p>
            </div>
            <Button onClick={generateReview} disabled={generating}>
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating Review...' : 'Generate Weekly Review'}
            </Button>
          </div>

          {!workspace || workspace.weeklyReviews.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" />}
              title="No Weekly Reviews Generated Yet"
              description="Generate your first Weekly Career Review to summarize completed roadmap work, skill gains, and priorities for next week."
              actionLabel={generating ? 'Generating...' : 'Generate Weekly Review'}
              onAction={generateReview}
            />
          ) : (
            <div className="space-y-4">
              {workspace.weeklyReviews.map((rev) => (
                <Card key={rev.id} className="border-[#7565F6]/30">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="cyan">{rev.weekLabel}</Badge>
                        {rev.roleTitle && <Badge variant="default">{rev.roleTitle}</Badge>}
                        <AiModeBadge mode={rev.aiMode} />
                      </div>
                      <span className="text-xs text-slate-400">{formatDateShort(rev.createdAt)}</span>
                    </div>
                    <CardTitle className="mt-2 text-base">Weekly Progress Synthesis</CardTitle>
                    <CardDescription>{rev.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 text-xs">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
                        <p className="text-slate-400">Tasks Completed</p>
                        <p className="mt-1 text-xl font-bold text-emerald-400">
                          {rev.tasksCompletedCount}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
                        <p className="text-slate-400">Postponed / Missed</p>
                        <p className="mt-1 text-xl font-bold text-amber-300">
                          {rev.tasksPostponedCount}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
                        <p className="text-slate-400">Logged Study Hours</p>
                        <p className="mt-1 text-xl font-bold text-[#22D3EE]">
                          {rev.hoursLogged} hrs
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5">
                        <p className="font-semibold text-[#A5B4FC]">Skills & Projects Progressed</p>
                        <p className="mt-1.5 text-slate-300">
                          <strong>Verified Skills:</strong>{' '}
                          {rev.skillsImproved.length > 0 ? rev.skillsImproved.join(', ') : 'Pending assessment'}
                        </p>
                        <p className="mt-1 text-slate-300">
                          <strong>Projects:</strong>{' '}
                          {rev.projectsProgressed.length > 0 ? rev.projectsProgressed.join(', ') : 'Start a gap project'}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5">
                        <p className="font-semibold text-[#22D3EE]">Next Week’s Top Priorities</p>
                        <ul className="mt-1.5 space-y-1 text-slate-200">
                          {rev.nextWeekPriorities.map((p) => (
                            <li key={p} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Career Progress Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-[#22D3EE]" />
                Career Progress Timeline (Onboarding → Current Readiness)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {timelineEvents.length === 0 ? (
                <p className="text-xs text-slate-400">Timeline events appear as you progress.</p>
              ) : (
                timelineEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 border-l-2 border-[#22D3EE] pl-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{ev.title}</p>
                      <p className="text-slate-400">{ev.detail}</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-slate-500">
                      <Clock className="h-3 w-3" />
                      {formatDateShort(ev.date)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
