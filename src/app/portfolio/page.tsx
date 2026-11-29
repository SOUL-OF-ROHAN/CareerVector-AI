'use client';

import React, { useState } from 'react';
import { ExternalLink, FileText, FolderGit2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select, Textarea } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { VerificationBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { CURATED_SKILLS } from '@/lib/catalog/skills';
import { formatDateShort } from '@/lib/utils';
import type { PortfolioEvidence } from '@/types/domain';

export default function PortfolioPage() {
  const { workspace, aiStatus, loading, error, refresh } = useWorkspace();
  const { toast } = useToast();

  const [skillId, setSkillId] = useState(CURATED_SKILLS[0]!.id);
  const [evidenceType, setEvidenceType] =
    useState<PortfolioEvidence['evidenceType']>('github_repo');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [verifyGitHub, setVerifyGitHub] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submitEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast({ title: 'Title is required', variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      let res: Response;
      if (file) {
        const form = new FormData();
        form.append('skillId', skillId);
        form.append('evidenceType', evidenceType);
        form.append('title', title.trim());
        form.append('description', description.trim());
        form.append('externalUrl', externalUrl.trim());
        form.append('verifyGitHub', String(verifyGitHub));
        form.append('file', file);
        res = await fetch('/api/portfolio', { method: 'POST', body: form });
      } else {
        res = await fetch('/api/portfolio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skillId,
            evidenceType,
            title: title.trim(),
            description: description.trim(),
            externalUrl: externalUrl.trim(),
            verifyGitHub,
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Submission failed', description: json.error, variant: 'error' });
        return;
      }

      toast({
        title: 'Portfolio Evidence Recorded',
        description:
          json.item?.verificationStatus === 'github_api_verified'
            ? 'GitHub repository verified via GitHub API.'
            : 'Saved honestly as Self-Submitted until external/assessment proof verifies it.',
        variant: 'success',
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setFile(null);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteEvidence(id: string) {
    const res = await fetch(`/api/portfolio/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast({ title: 'Could not delete evidence', variant: 'error' });
      return;
    }
    toast({ title: 'Evidence removed', variant: 'info' });
    await refresh();
  }

  const evidence = workspace?.evidence ?? [];
  const groupedBySkill = new Map<string, PortfolioEvidence[]>();
  for (const ev of evidence) {
    const key = ev.skillName ?? 'General Skill';
    const arr = groupedBySkill.get(key) ?? [];
    arr.push(ev);
    groupedBySkill.set(key, arr);
  }

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <div className="space-y-6">
          <div>
            <Badge variant="cyan">
              <FolderGit2 className="h-3 w-3" />
              Engine E · Proof-of-Skill Portfolio
            </Badge>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">My Proof-of-Skill Portfolio</h1>
            <p className="mt-1 text-sm text-slate-400">
              Connect skills to verifiable proof—we never mark links verified unless actually checked.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Submit Evidence Form */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Submit New Skill Evidence</CardTitle>
                <CardDescription>
                  Record GitHub repos, live deployments, certifications, labs, or uploaded docs.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitEvidence} className="space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Skill Proven</label>
                    <Select value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                      {CURATED_SKILLS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.category})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Evidence Type</label>
                    <Select
                      value={evidenceType}
                      onChange={(e) =>
                        setEvidenceType(e.target.value as PortfolioEvidence['evidenceType'])
                      }
                    >
                      <option value="github_repo">GitHub Repository</option>
                      <option value="live_deployment">Live Deployment</option>
                      <option value="certification">Certification</option>
                      <option value="lab">Practical Lab Achievement</option>
                      <option value="documentation">Project Documentation</option>
                    </Select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Evidence Title</label>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Python SSH Auth Log Detector"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      URL (GitHub / Live Demo / Credential)
                    </label>
                    <Input
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://github.com/user/repo"
                    />
                  </div>

                  {evidenceType === 'github_repo' && (
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={verifyGitHub}
                        onChange={(e) => setVerifyGitHub(e.target.checked)}
                        className="rounded border-slate-600"
                      />
                      Verify public GitHub repository metadata via GitHub API
                    </label>
                  )}

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Notes / Reflection
                    </label>
                    <Textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What did you implement, test, or verify?"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Upload Supporting Artifact (Optional, max 4 MB)
                    </label>
                    <Input
                      type="file"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={submitting}>
                    <Plus className="h-4 w-4" />
                    {submitting ? 'Saving Evidence...' : 'Record Evidence'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Skill Evidence Matrix & Timeline */}
            <div className="space-y-6 lg:col-span-7">
              <Card>
                <CardHeader>
                  <CardTitle>Evidence Organized by Skill</CardTitle>
                  <CardDescription>
                    Assessment-verified and GitHub-verified artifacts carry higher readiness weight.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {groupedBySkill.size === 0 ? (
                    <p className="text-sm text-slate-400">
                      No evidence recorded yet. Submit a repository, lab, or complete a skill assessment.
                    </p>
                  ) : (
                    Array.from(groupedBySkill.entries()).map(([skillName, rows]) => (
                      <div
                        key={skillName}
                        className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4"
                      >
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-sm font-semibold text-white">{skillName}</span>
                          <Badge variant="default">{rows.length} item(s)</Badge>
                        </div>
                        <div className="space-y-2.5">
                          {rows.map((ev) => (
                            <div
                              key={ev.id}
                              className="flex flex-col justify-between gap-2 rounded-lg border border-slate-800 bg-[#080D19] p-3 text-xs sm:flex-row sm:items-center"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-[#F8FAFC]">{ev.title}</span>
                                  <VerificationBadge status={ev.verificationStatus} />
                                </div>
                                {ev.description && (
                                  <p className="text-slate-400">{ev.description}</p>
                                )}
                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                                  <span>{ev.evidenceType.replace('_', ' ')}</span>
                                  <span>{formatDateShort(ev.submittedAt)}</span>
                                  {ev.externalUrl && (
                                    <a
                                      href={ev.externalUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                                    >
                                      Open Link <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                  {ev.filePath && (
                                    <a
                                      href={ev.filePath}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#A5B4FC] hover:underline"
                                    >
                                      <FileText className="h-3 w-3" /> Uploaded File
                                    </a>
                                  )}
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${ev.title}`}
                                onClick={() => deleteEvidence(ev.id)}
                              >
                                <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-400" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    Chronological Skill Evidence Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {evidence.map((ev) => (
                    <div
                      key={`tl-${ev.id}`}
                      className="flex items-center justify-between gap-3 border-l-2 border-[#7565F6] pl-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-white">{ev.title}</p>
                        <p className="text-slate-400">
                          {ev.skillName} · {ev.verificationStatus.replaceAll('_', ' ')}
                        </p>
                      </div>
                      <span className="shrink-0 text-slate-500">
                        {formatDateShort(ev.submittedAt)}
                      </span>
                    </div>
                  ))}
                  {evidence.length === 0 && (
                    <p className="text-xs text-slate-400">Timeline populates as you verify skills.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
