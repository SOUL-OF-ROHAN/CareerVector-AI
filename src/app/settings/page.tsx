'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Save, Settings, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select, Textarea } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { CURATED_SKILLS } from '@/lib/catalog/skills';
import type {
  EvidenceSource,
  LearningPreference,
  ProficiencyLevel,
  StudentWorkspaceState,
} from '@/types/domain';

const LEARNING_PREFS: LearningPreference[] = [
  'Video learning',
  'Documentation',
  'Practical labs',
  'Coding exercises',
  'Project-based learning',
];

export default function SettingsPage() {
  const { workspace, aiStatus, persistenceMode, loading, error, refresh } = useWorkspace();

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading ? (
        <PageSkeleton />
      ) : error || !workspace ? (
        <ErrorState message={error || 'Unable to load settings'} onRetry={refresh} />
      ) : (
        <SettingsForm
          key={workspace.profile.updatedAt}
          workspace={workspace}
          aiStatus={aiStatus}
          persistenceMode={persistenceMode}
          onRefresh={refresh}
        />
      )}
    </AppShell>
  );
}

function SettingsForm({
  workspace,
  aiStatus,
  persistenceMode,
  onRefresh,
}: {
  workspace: StudentWorkspaceState;
  aiStatus: { configured: boolean; activeMode: 'gemini-live' | 'demo-deterministic'; model: string } | null;
  persistenceMode: 'supabase' | 'local-sqlite';
  onRefresh: () => Promise<unknown>;
}) {
  const { toast } = useToast();

  const [fullName, setFullName] = useState(workspace.profile.fullName);
  const [targetRoleId, setTargetRoleId] = useState(
    workspace.profile.targetRoleId ?? CURATED_CAREERS[0]!.id
  );
  const [experienceLevel, setExperienceLevel] = useState<ProficiencyLevel>(
    workspace.profile.experienceLevel
  );
  const [weeklyHours, setWeeklyHours] = useState(workspace.profile.weeklyHours);
  const [targetTimelineWeeks, setTargetTimelineWeeks] = useState(
    workspace.profile.targetTimelineWeeks
  );
  const [learningPreferences, setLearningPreferences] = useState<LearningPreference[]>(
    workspace.profile.learningPreferences
  );
  const [degree, setDegree] = useState(workspace.education?.degree ?? 'B.Tech');
  const [branch, setBranch] = useState(workspace.education?.branch ?? 'Computer Science');
  const [currentYear, setCurrentYear] = useState(
    workspace.education?.currentYear ?? 'Second Year'
  );
  const [graduationYear, setGraduationYear] = useState(
    workspace.education?.graduationYear ?? 2028
  );
  const [institution, setInstitution] = useState(workspace.education?.institution ?? '');
  const [achievements, setAchievements] = useState(workspace.education?.achievements ?? '');

  const [skills, setSkills] = useState<
    Array<{ skillId: string; selfProficiency: ProficiencyLevel; evidenceSource: EvidenceSource }>
  >(() =>
    workspace.skills.map((s) => ({
      skillId: s.skillId,
      selfProficiency: s.selfProficiency,
      evidenceSource: s.evidenceSource,
    }))
  );
  const [newSkillId, setNewSkillId] = useState(CURATED_SKILLS[0]!.id);
  const [saving, setSaving] = useState(false);

  async function saveChanges(regenerateRoadmap: boolean) {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          targetRoleId,
          experienceLevel,
          weeklyHours: Number(weeklyHours),
          targetTimelineWeeks: Number(targetTimelineWeeks),
          learningPreferences:
            learningPreferences.length > 0 ? learningPreferences : ['Practical labs'],
          education: {
            institution,
            educationLevel: 'Undergraduate',
            degree,
            branch,
            currentYear,
            graduationYear: Number(graduationYear),
            cgpa: null,
            achievements,
          },
          skills,
          regenerateRoadmap,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not save settings', description: json.error, variant: 'error' });
        return;
      }
      toast({
        title: 'Profile & Intelligence Engines Updated',
        description: regenerateRoadmap
          ? 'Career DNA, matches, gaps, and roadmap regenerated.'
          : 'Career DNA, matches, and gaps recalculated.',
        variant: 'success',
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">
                <Settings className="h-3 w-3" />
                Unified Student Profile
              </Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">Profile & Settings</h1>
              <p className="mt-1 text-sm text-slate-400">
                Updating your profile propagates immediately across all five Career Intelligence Engines.
              </p>
            </div>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/onboarding">Re-Open Onboarding Wizard</Link>
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Environment & Provider Status</CardTitle>
              <CardDescription>
                Transparent runtime configuration without exposing secrets.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3 text-xs">
              <AiModeBadge mode={aiStatus?.activeMode} />
              <Badge variant="slate">Model: {aiStatus?.model ?? 'deterministic'}</Badge>
              <Badge variant="emerald">
                <ShieldCheck className="h-3 w-3" />
                Persistence: {persistenceMode === 'supabase' ? 'Supabase PostgreSQL + RLS' : 'Local SQLite Mirror'}
              </Badge>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal & Career Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Full Name</label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Target Role</label>
                  <Select value={targetRoleId} onChange={(e) => setTargetRoleId(e.target.value)}>
                    {CURATED_CAREERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.domain})
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Level</label>
                    <Select
                      value={experienceLevel}
                      onChange={(e) => setExperienceLevel(e.target.value as ProficiencyLevel)}
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Hours/Wk</label>
                    <Input
                      type="number"
                      min={2}
                      max={60}
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Weeks</label>
                    <Input
                      type="number"
                      min={4}
                      max={52}
                      value={targetTimelineWeeks}
                      onChange={(e) => setTargetTimelineWeeks(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">Learning Preferences</label>
                  <div className="flex flex-wrap gap-2">
                    {LEARNING_PREFS.map((p) => {
                      const active = learningPreferences.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() =>
                            setLearningPreferences((prev) =>
                              prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs ${
                            active
                              ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                              : 'border-[#A5B4FC]/20 bg-[#0A1121] text-slate-400'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Academic Background</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Institution</label>
                  <Input value={institution} onChange={(e) => setInstitution(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Degree</label>
                    <Input value={degree} onChange={(e) => setDegree(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Branch</label>
                    <Input value={branch} onChange={(e) => setBranch(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Current Year</label>
                    <Input value={currentYear} onChange={(e) => setCurrentYear(e.target.value)} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">Graduation Year</label>
                    <Input
                      type="number"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Achievements / Notes</label>
                  <Textarea
                    rows={3}
                    value={achievements}
                    onChange={(e) => setAchievements(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tracked Skills & Provenance</CardTitle>
              <CardDescription>
                Add or adjust self-reported proficiency; verified assessment proficiency remains separate.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Select
                  className="w-64"
                  value={newSkillId}
                  onChange={(e) => setNewSkillId(e.target.value)}
                >
                  {CURATED_SKILLS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.category})
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (skills.some((s) => s.skillId === newSkillId)) return;
                    setSkills((prev) => [
                      ...prev,
                      { skillId: newSkillId, selfProficiency: 'Beginner', evidenceSource: 'Self-learning' },
                    ]);
                  }}
                >
                  + Add Skill
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {skills.map((s) => {
                  const meta = CURATED_SKILLS.find((cs) => cs.id === s.skillId);
                  return (
                    <div
                      key={s.skillId}
                      className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white">{meta?.name ?? s.skillId}</span>
                        <button
                          type="button"
                          className="text-rose-400 hover:underline"
                          onClick={() =>
                            setSkills((prev) => prev.filter((x) => x.skillId !== s.skillId))
                          }
                        >
                          Remove
                        </button>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Select
                          value={s.selfProficiency}
                          onChange={(e) =>
                            setSkills((prev) =>
                              prev.map((x) =>
                                x.skillId === s.skillId
                                  ? { ...x, selfProficiency: e.target.value as ProficiencyLevel }
                                  : x
                              )
                            )
                          }
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </Select>
                        <Select
                          value={s.evidenceSource}
                          onChange={(e) =>
                            setSkills((prev) =>
                              prev.map((x) =>
                                x.skillId === s.skillId
                                  ? { ...x, evidenceSource: e.target.value as EvidenceSource }
                                  : x
                              )
                            )
                          }
                        >
                          <option value="Coursework">Coursework</option>
                          <option value="Self-learning">Self-learning</option>
                          <option value="Practical project">Practical project</option>
                          <option value="Internship">Internship</option>
                          <option value="Assessment">Assessment</option>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Button disabled={saving} onClick={() => saveChanges(false)}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile & Recalculate Gaps'}
            </Button>
            <Button variant="cyan" disabled={saving} onClick={() => saveChanges(true)}>
              Save & Regenerate Roadmap
            </Button>
          </div>
    </div>
  );
}
