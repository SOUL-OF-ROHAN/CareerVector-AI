'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, GitBranch, Layers, Play, Save } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge, VerificationBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import type { AiExecutionMode, ProjectCatalogItem, StudentProject } from '@/types/domain';

interface RecommendedProjectRow {
  project: ProjectCatalogItem;
  gapMatchCount: number;
  matchedGaps: string[];
  gapRationale: string;
  studentState: StudentProject | null;
}

export default function ProjectsPage() {
  const { workspace, aiStatus, loading: wsLoading, refresh } = useWorkspace();
  const { toast } = useToast();
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');
  const [items, setItems] = useState<RecommendedProjectRow[]>([]);
  const [aiMode, setAiMode] = useState<AiExecutionMode>('demo-deterministic');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Per-project URL inputs
  const [urlInputs, setUrlInputs] = useState<Record<string, { githubUrl: string; liveUrl: string }>>({});

  const roleId = selectedRoleId || workspace?.profile.targetRoleId || CURATED_CAREERS[0]!.id;

  async function loadProjects(selectedRole: string) {
    if (!selectedRole) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects?roleId=${encodeURIComponent(selectedRole)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load projects');
      const recs = (json.recommendations ?? []) as RecommendedProjectRow[];
      setItems(recs);
      setAiMode(json.aiMode ?? 'demo-deterministic');

      const map: Record<string, { githubUrl: string; liveUrl: string }> = {};
      for (const r of recs) {
        map[r.project.id] = {
          githubUrl: r.studentState?.githubUrl ?? '',
          liveUrl: r.studentState?.liveUrl ?? '',
        };
      }
      setUrlInputs(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch projects');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (wsLoading || !workspace || !roleId) return;
    let active = true;
    fetch(`/api/projects?roleId=${encodeURIComponent(roleId)}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load projects');
        return json;
      })
      .then((json) => {
        if (!active) return;
        const recs = (json.recommendations ?? []) as RecommendedProjectRow[];
        setItems(recs);
        setAiMode(json.aiMode ?? 'demo-deterministic');
        const map: Record<string, { githubUrl: string; liveUrl: string }> = {};
        for (const r of recs) {
          map[r.project.id] = {
            githubUrl: r.studentState?.githubUrl ?? '',
            liveUrl: r.studentState?.liveUrl ?? '',
          };
        }
        setUrlInputs(map);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to fetch projects');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleId, wsLoading, workspace]);

  async function saveProjectState(
    projectId: string,
    patch: {
      status?: StudentProject['status'];
      completedMilestoneIds?: string[];
      githubUrl?: string;
      liveUrl?: string;
      verifyGitHub?: boolean;
    }
  ) {
    setSavingId(projectId);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, ...patch }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not update project', description: json.error, variant: 'error' });
        return;
      }
      toast({
        title: 'Project Progress Saved',
        description:
          json.studentProject?.verificationStatus === 'github_api_verified'
            ? 'GitHub repository verified via GitHub API and recorded in Portfolio.'
            : 'Updated project milestones & readiness metrics.',
        variant: 'success',
      });
      await refresh();
      await loadProjects(roleId);
    } finally {
      setSavingId(null);
    }
  }

  const visible = items.filter((it) =>
    difficultyFilter === 'all' ? true : it.project.difficulty === difficultyFilter
  );

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadProjects(roleId)} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">
                  <Layers className="h-3 w-3" />
                  Project Recommendation Engine
                </Badge>
                <AiModeBadge mode={aiMode} />
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                Gap-Aligned Portfolio Projects
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Practical projects ranked by how directly they close your active skill gaps.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Select className="w-56" value={roleId} onChange={(e) => setSelectedRoleId(e.target.value)}>
                {CURATED_CAREERS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </Select>
              <Select
                className="w-36"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
              >
                <option value="all">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
            </div>
          </div>

          <div className="space-y-4">
            {visible.map(({ project, matchedGaps, gapRationale, studentState }) => {
              const completedMs = studentState?.completedMilestoneIds ?? [];
              const inputs = urlInputs[project.id] ?? { githubUrl: '', liveUrl: '' };

              return (
                <Card key={project.id} className="border-[#A5B4FC]/18">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            project.difficulty === 'Beginner'
                              ? 'emerald'
                              : project.difficulty === 'Intermediate'
                                ? 'cyan'
                                : 'default'
                          }
                        >
                          {project.difficulty}
                        </Badge>
                        <Badge variant="slate">
                          <Clock className="h-3 w-3" />~{project.expectedDurationHours} hrs
                        </Badge>
                        {matchedGaps.length > 0 && (
                          <Badge variant="amber">Closes {matchedGaps.length} Active Gap(s)</Badge>
                        )}
                        {studentState && <VerificationBadge status={studentState.verificationStatus} />}
                      </div>

                      <div className="flex gap-2">
                        {!studentState && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={savingId === project.id}
                            onClick={() => saveProjectState(project.id, { status: 'saved' })}
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save
                          </Button>
                        )}
                        {studentState?.status !== 'in_progress' && studentState?.status !== 'completed' && (
                          <Button
                            size="sm"
                            disabled={savingId === project.id}
                            onClick={() => saveProjectState(project.id, { status: 'in_progress' })}
                          >
                            <Play className="h-3.5 w-3.5" />
                            Start Project
                          </Button>
                        )}
                        {studentState?.status === 'in_progress' && (
                          <Button
                            size="sm"
                            variant="cyan"
                            disabled={savingId === project.id}
                            onClick={() => saveProjectState(project.id, { status: 'completed' })}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Completed
                          </Button>
                        )}
                        {studentState?.status === 'completed' && (
                          <Badge variant="emerald">Project Completed</Badge>
                        )}
                      </div>
                    </div>

                    <CardTitle className="mt-2 text-lg">{project.title}</CardTitle>
                    <CardDescription>{project.problemStatement}</CardDescription>
                    <p className="mt-2 text-xs text-[#22D3EE]">{gapRationale}</p>
                  </CardHeader>

                  <CardContent className="space-y-4 text-xs">
                    <div className="grid gap-4 lg:grid-cols-3">
                      <div className="rounded-xl border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5">
                        <p className="font-semibold text-[#A5B4FC]">Tech Stack & Skills</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {project.techStack.map((t) => (
                            <Badge key={t} variant="slate">
                              {t}
                            </Badge>
                          ))}
                        </div>
                        <p className="mt-3 text-slate-400">
                          <strong className="text-slate-200">Portfolio Value:</strong>{' '}
                          {project.portfolioValue}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5">
                        <p className="font-semibold text-[#A5B4FC]">Milestones (Click to Toggle)</p>
                        <div className="mt-2 space-y-1.5">
                          {project.milestones.map((ms) => {
                            const done = completedMs.includes(ms.id);
                            return (
                              <button
                                key={ms.id}
                                type="button"
                                disabled={savingId === project.id}
                                onClick={() => {
                                  const next = done
                                    ? completedMs.filter((id) => id !== ms.id)
                                    : [...completedMs, ms.id];
                                  void saveProjectState(project.id, {
                                    status: studentState?.status ?? 'in_progress',
                                    completedMilestoneIds: next,
                                  });
                                }}
                                className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                                  done
                                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                                    : 'border-slate-800 bg-[#080D19] text-slate-300 hover:border-[#7565F6]'
                                }`}
                              >
                                <CheckCircle2
                                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                    done ? 'text-emerald-400' : 'text-slate-500'
                                  }`}
                                />
                                <span>{ms.title}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5">
                        <p className="font-semibold text-[#A5B4FC]">Evaluation & Deliverables</p>
                        <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-300">
                          {project.evaluationChecklist.map((chk) => (
                            <li key={chk}>{chk}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Repository & Deployment Submission */}
                    <div className="grid items-end gap-3 rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          GitHub Repository URL
                        </label>
                        <Input
                          value={inputs.githubUrl}
                          onChange={(e) =>
                            setUrlInputs((prev) => ({
                              ...prev,
                              [project.id]: { ...inputs, githubUrl: e.target.value },
                            }))
                          }
                          placeholder="https://github.com/username/repo"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Live Deployment URL (Optional)
                        </label>
                        <Input
                          value={inputs.liveUrl}
                          onChange={(e) =>
                            setUrlInputs((prev) => ({
                              ...prev,
                              [project.id]: { ...inputs, liveUrl: e.target.value },
                            }))
                          }
                          placeholder="https://my-project.vercel.app"
                        />
                      </div>
                      <div className="flex gap-2 sm:col-span-3">
                        <Button
                          size="sm"
                          variant="cyan"
                          className="w-full"
                          disabled={savingId === project.id || !inputs.githubUrl.trim()}
                          onClick={() =>
                            saveProjectState(project.id, {
                              status: studentState?.status ?? 'in_progress',
                              githubUrl: inputs.githubUrl,
                              liveUrl: inputs.liveUrl,
                              verifyGitHub: true,
                            })
                          }
                        >
                          <GitBranch className="h-3.5 w-3.5" />
                          Save & Verify Repo
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
