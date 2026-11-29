'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Compass,
  FolderGit2,
  Map,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { EmptyState, ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { ReadinessHistoryChart } from '@/components/charts/career-charts';
import { AiModeBadge, InfoTooltip } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { formatDateShort } from '@/lib/utils';

export default function DashboardPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();

  const targetRole = workspace?.profile.targetRoleId
    ? CAREER_MAP.get(workspace.profile.targetRoleId)
    : null;
  const latestReadiness =
    workspace?.readinessSnapshots[workspace.readinessSnapshots.length - 1] ?? null;

  const allTasks = workspace?.activeRoadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const completedTasks = allTasks.filter((t) => t.status === 'completed').length;
  const roadmapPct = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !workspace ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="No active student workspace"
          description="Sign in or launch a demo student profile to explore CareerVector AI."
          actionLabel="Go to Sign In"
          actionHref="/auth"
        />
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Welcome back, {workspace.profile.fullName}
              </h1>
              <p className="text-sm text-slate-400">
                {workspace.education
                  ? `${workspace.education.degree} ${workspace.education.branch} · ${workspace.education.currentYear}`
                  : 'Complete onboarding to anchor your academic profile'}{' '}
                · {workspace.profile.weeklyHours} hrs/week target pace
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" asChild>
                <Link href="/assessments">
                  <Activity className="h-4 w-4" />
                  Take Assessment
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/mentor">
                  <Bot className="h-4 w-4" />
                  Ask AI Mentor
                </Link>
              </Button>
            </div>
          </div>

          {!workspace.profile.onboardingCompleted && (
            <Card className="border-amber-500/40 bg-amber-500/10">
              <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="font-semibold text-amber-200">
                    Finish Onboarding to Unlock Full Career Intelligence
                  </p>
                  <p className="text-xs text-slate-300">
                    Resume your 7-step setup to generate Career DNA, personalized matches, and a custom roadmap.
                  </p>
                </div>
                <Button size="sm" asChild>
                  <Link href="/onboarding">Resume Onboarding</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Smart Next Action Banner */}
          <Card className="border-[#22D3EE]/35 bg-gradient-to-r from-[#111C32] via-[#132240] to-[#111C32]">
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="cyan">
                    <Zap className="h-3 w-3" />
                    Smart Next Action · {workspace.smartNextAction.priorityLabel}
                  </Badge>
                  <span className="text-xs text-slate-400">
                    ~{workspace.smartNextAction.estimatedMinutes} min
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-white">
                  {workspace.smartNextAction.title}
                </h2>
                <p className="max-w-2xl text-sm text-slate-300">
                  {workspace.smartNextAction.rationale}
                </p>
              </div>
              <Button className="shrink-0" asChild>
                <Link href={workspace.smartNextAction.href}>
                  Start Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Key Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-1">
                <div className="flex items-center justify-between">
                  <CardDescription>Career Readiness Score</CardDescription>
                  <InfoTooltip text="Weighted internal indicator across skills, assessments, projects, evidence, and roadmap progress. Not a job placement guarantee." />
                </div>
                <CardTitle className="text-3xl font-bold text-[#22D3EE]">
                  {latestReadiness?.overallScore ?? 0}
                  <span className="text-base font-normal text-slate-400">/100</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={latestReadiness?.overallScore ?? 0} className="mt-1" />
                <Link
                  href="/readiness"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A5B4FC] hover:text-white"
                >
                  Inspect score breakdown <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Roadmap Progress</CardDescription>
                <CardTitle className="text-3xl font-bold text-[#F8FAFC]">
                  {roadmapPct}%
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={roadmapPct} className="mt-1" />
                <p className="mt-2 text-xs text-slate-400">
                  {completedTasks} of {allTasks.length} actionable tasks complete
                </p>
                <Link
                  href="/roadmap"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#A5B4FC] hover:text-white"
                >
                  Open {workspace.activeRoadmap?.totalWeeks ?? 12}-week plan <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Critical & Improving Gaps</CardDescription>
                <CardTitle className="text-3xl font-bold text-amber-300">
                  {(workspace.latestGapAnalysis?.criticalMissingSkills.length ?? 0) +
                    (workspace.latestGapAnalysis?.improvingSkills.length ?? 0)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-400">
                  {workspace.latestGapAnalysis?.strongSkills.length ?? 0} strong skills ·{' '}
                  {workspace.latestGapAnalysis?.estimatedTotalHours ?? 0}h gap effort
                </p>
                <Link
                  href="/skill-gaps"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A5B4FC] hover:text-white"
                >
                  View gap priority order <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-1">
                <CardDescription>Proof-of-Skill Evidence</CardDescription>
                <CardTitle className="text-3xl font-bold text-emerald-400">
                  {workspace.evidence.length}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-400">
                  {workspace.skills.filter((s) => s.verifiedProficiency !== null).length} of{' '}
                  {workspace.skills.length} skills objectively verified
                </p>
                <Link
                  href="/portfolio"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A5B4FC] hover:text-white"
                >
                  Manage evidence timeline <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Middle Grid: Top Career Matches + Readiness Trajectory */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#22D3EE]" />
                    Top 3 Career Matches
                  </CardTitle>
                  <CardDescription>
                    Transparent alignment across interests, skills, and projects.
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/careers">Explore All 15</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {workspace.matches.slice(0, 3).map((m, idx) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={idx === 0 ? 'cyan' : 'default'}>#{idx + 1}</Badge>
                        <Link
                          href={`/careers/${m.roleSlug}`}
                          className="font-semibold text-white hover:text-[#22D3EE]"
                        >
                          {m.roleTitle}
                        </Link>
                      </div>
                      <span className="text-sm font-bold text-[#22D3EE]">{m.matchScore}% match</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300">{m.whyMatches}</p>
                    <p className="mt-2 text-[11px] text-[#A5B4FC]">
                      Next: {m.suggestedFirstAction}
                    </p>
                  </div>
                ))}
                {workspace.matches.length === 0 && (
                  <p className="text-sm text-slate-400">
                    Complete onboarding to generate personalized career matches.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#7565F6]" />
                    Readiness Progress Trajectory
                  </CardTitle>
                  <CardDescription>
                    Target: {targetRole?.title ?? 'Unassigned'} (Internal Progress Metric)
                  </CardDescription>
                </div>
                <AiModeBadge mode={workspace.profile.careerDnaSummary?.aiMode} />
              </CardHeader>
              <CardContent>
                <ReadinessHistoryChart snapshots={workspace.readinessSnapshots} />
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row: Active Tasks, Projects, Evidence */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Map className="h-4 w-4 text-[#22D3EE]" />
                  Upcoming Daily Tasks
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {allTasks
                  .filter((t) => t.status !== 'completed')
                  .slice(0, 4)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="slate">Week {t.weekNumber}</Badge>
                        <span className="text-slate-400">{t.estimatedMinutes}m</span>
                      </div>
                      <p className="mt-1.5 font-medium text-[#F8FAFC]">{t.title}</p>
                    </div>
                  ))}
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link href="/tasks">Open Daily Tasks</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="h-4 w-4 text-[#7565F6]" />
                  Priority Gap Sequence
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(workspace.latestGapAnalysis?.priorityOrder ?? []).slice(0, 5).map((name, i) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-200">
                      {i + 1}. {name}
                    </span>
                    <Badge variant="amber">Priority</Badge>
                  </div>
                ))}
                {(workspace.latestGapAnalysis?.priorityOrder.length ?? 0) === 0 && (
                  <p className="text-xs text-slate-400">No critical gaps detected.</p>
                )}
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link href="/skill-gaps">Analyze All Gaps</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FolderGit2 className="h-4 w-4 text-emerald-400" />
                  Recent Evidence & Assessments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {workspace.evidence.slice(0, 3).map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#F8FAFC] truncate">{ev.title}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    </div>
                    <p className="mt-1 text-slate-400">
                      {ev.skillName} · {formatDateShort(ev.submittedAt)}
                    </p>
                  </div>
                ))}
                {workspace.evidence.length === 0 && (
                  <p className="text-xs text-slate-400">
                    No portfolio evidence recorded yet. Complete an assessment or submit a GitHub repo.
                  </p>
                )}
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <Link href="/portfolio">Open Proof-of-Skill Portfolio</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
