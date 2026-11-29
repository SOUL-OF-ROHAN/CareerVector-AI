'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Dna, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { PageSkeleton } from '@/components/ui/state-blocks';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { CURATED_SKILLS } from '@/lib/catalog/skills';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import type {
  EvidenceSource,
  LearningPreference,
  ProficiencyLevel,
  StudentWorkspaceState,
} from '@/types/domain';

const STEP_TITLES = [
  'Personal & Academic Profile',
  'Technical Background',
  'Skill Proficiency & Source',
  'Technology Interests',
  'Career Preferences & Schedule',
  'Learning Style Preferences',
  'Generate Career DNA Report',
];

const INTEREST_OPTIONS = [
  'Software Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Cloud Computing',
  'DevOps',
  'Networking',
  'UI/UX',
  'Other Technology Domains',
];

const LEARNING_PREFS: LearningPreference[] = [
  'Video learning',
  'Documentation',
  'Practical labs',
  'Coding exercises',
  'Project-based learning',
];

const EVIDENCE_SOURCES: EvidenceSource[] = [
  'Coursework',
  'Self-learning',
  'Practical project',
  'Internship',
  'Assessment',
];

export default function OnboardingPage() {
  const { workspace, aiStatus, loading, refresh } = useWorkspace();

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {loading || !workspace ? (
        <PageSkeleton />
      ) : (
        <OnboardingWizard
          key={workspace.profile.updatedAt}
          workspace={workspace}
          onRefresh={refresh}
        />
      )}
    </AppShell>
  );
}

function OnboardingWizard({
  workspace,
  onRefresh,
}: {
  workspace: StudentWorkspaceState;
  onRefresh: () => Promise<unknown>;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = useState(
    Math.min(7, Math.max(1, workspace.profile.onboardingStep || 1))
  );
  const [saving, setSaving] = useState(false);

  // Step 1
  const [fullName, setFullName] = useState(workspace.profile.fullName || '');
  const [institution, setInstitution] = useState(workspace.education?.institution ?? '');
  const [educationLevel, setEducationLevel] = useState(
    workspace.education?.educationLevel ?? 'Undergraduate'
  );
  const [degree, setDegree] = useState(workspace.education?.degree ?? 'B.Tech');
  const [branch, setBranch] = useState(workspace.education?.branch ?? 'Computer Science');
  const [currentYear, setCurrentYear] = useState(
    workspace.education?.currentYear ?? 'Second Year'
  );
  const [graduationYear, setGraduationYear] = useState(
    workspace.education?.graduationYear ?? 2028
  );

  // Step 2 & 3
  const [achievements, setAchievements] = useState(workspace.education?.achievements ?? '');
  const [selectedSkills, setSelectedSkills] = useState<
    Array<{ skillId: string; selfProficiency: ProficiencyLevel; evidenceSource: EvidenceSource }>
  >(() =>
    workspace.skills.map((s) => ({
      skillId: s.skillId,
      selfProficiency: s.selfProficiency,
      evidenceSource: s.evidenceSource,
    }))
  );

  // Step 4
  const [interests, setInterests] = useState<string[]>(() =>
    workspace.interests.length > 0
      ? workspace.interests.map((i) => i.domain)
      : ['Software Development']
  );

  // Step 5
  const [targetRoleId, setTargetRoleId] = useState<string>(
    workspace.profile.targetRoleId ?? 'not-sure'
  );
  const [preferredIndustriesText, setPreferredIndustriesText] = useState(
    workspace.profile.preferredIndustries.length > 0
      ? workspace.profile.preferredIndustries.join(', ')
      : 'SaaS, AI Products, FinTech'
  );
  const [experienceLevel, setExperienceLevel] = useState<ProficiencyLevel>(
    workspace.profile.experienceLevel
  );
  const [targetTimelineWeeks, setTargetTimelineWeeks] = useState(
    workspace.profile.targetTimelineWeeks
  );
  const [weeklyHours, setWeeklyHours] = useState(workspace.profile.weeklyHours);

  // Step 6
  const [learningPreferences, setLearningPreferences] = useState<LearningPreference[]>(
    workspace.profile.learningPreferences
  );

  function toggleSkill(skillId: string) {
    setSelectedSkills((prev) => {
      if (prev.some((s) => s.skillId === skillId)) {
        return prev.filter((s) => s.skillId !== skillId);
      }
      return [...prev, { skillId, selfProficiency: 'Beginner', evidenceSource: 'Coursework' }];
    });
  }

  function updateSkillField(
    skillId: string,
    field: 'selfProficiency' | 'evidenceSource',
    val: string
  ) {
    setSelectedSkills((prev) =>
      prev.map((s) => (s.skillId === skillId ? { ...s, [field]: val } : s))
    );
  }

  function toggleInterest(domain: string) {
    setInterests((prev) =>
      prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain]
    );
  }

  function toggleLearningPref(pref: LearningPreference) {
    setLearningPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  }

  async function saveProgress(nextStep: number, complete = false) {
    setSaving(true);
    try {
      const res = await fetch('/api/onboarding', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: nextStep,
          complete,
          fullName: fullName.trim() || 'Student',
          education: {
            institution,
            educationLevel,
            degree,
            branch,
            currentYear,
            graduationYear: Number(graduationYear) || 2028,
            cgpa: null,
            achievements,
          },
          skills: selectedSkills,
          interests,
          careerPreferences: {
            targetRoleId: targetRoleId === 'not-sure' ? null : targetRoleId,
            preferredIndustries: preferredIndustriesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            experienceLevel,
            targetTimelineWeeks: Number(targetTimelineWeeks) || 12,
            weeklyHours: Number(weeklyHours) || 10,
          },
          learningPreferences:
            learningPreferences.length > 0 ? learningPreferences : ['Practical labs'],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Could not save onboarding', description: json.error, variant: 'error' });
        return;
      }

      if (complete) {
        toast({
          title: 'Career DNA & Adaptive Roadmap Ready!',
          description: 'All 5 Career Intelligence Engines are now synced to your profile.',
          variant: 'success',
        });
        await onRefresh();
        router.push('/career-dna');
      } else {
        setStep(nextStep);
      }
    } finally {
      setSaving(false);
    }
  }

  const skillCategories = Array.from(new Set(CURATED_SKILLS.map((s) => s.category)));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">Step {step} of 7</Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                {STEP_TITLES[step - 1]}
              </h1>
              <p className="text-sm text-slate-400">
                Sensible defaults are provided and progress saves incrementally so you can resume anytime.
              </p>
            </div>
            <div className="w-full sm:w-48">
              <Progress value={Math.round((step / 7) * 100)} />
              <p className="mt-1 text-right text-xs text-slate-400">
                {Math.round((step / 7) * 100)}% complete
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{STEP_TITLES[step - 1]}</CardTitle>
              <CardDescription>
                {step === 1 && 'Tell us your academic stage so recommendations respect your year and branch.'}
                {step === 2 && 'Select languages, frameworks, databases, and tools you already touched.'}
                {step === 3 && 'Rate proficiency honestly and note how you gained each skill.'}
                {step === 4 && 'Choose the technology domains that excite you most.'}
                {step === 5 && 'Pick a target role (or choose Not Sure) and set your weekly study budget.'}
                {step === 6 && 'Tell the Adaptive Roadmap Engine how you learn fastest.'}
                {step === 7 && 'Review your profile and generate your Career DNA, Matches, Skill Gaps & Roadmap.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Institution / University (Optional)</label>
                    <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="e.g., Institute of Technology" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Education Level</label>
                    <Select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)}>
                      <option value="Undergraduate">Undergraduate</option>
                      <option value="Postgraduate">Postgraduate</option>
                      <option value="Diploma">Diploma / Polytechnic</option>
                      <option value="Self-Taught / Graduate">Recent Graduate</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Degree</label>
                    <Input value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="B.Tech / B.E / BCA / B.Sc" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Branch / Major</label>
                    <Input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="Computer Science" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Current Year</label>
                    <Select value={currentYear} onChange={(e) => setCurrentYear(e.target.value)}>
                      <option value="First Year">First Year</option>
                      <option value="Second Year">Second Year</option>
                      <option value="Third Year">Third Year</option>
                      <option value="Final Year">Final Year</option>
                      <option value="Graduate">Graduate</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Graduation Year</label>
                    <Input
                      type="number"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div className="space-y-4">
                    {skillCategories.map((cat) => (
                      <div key={cat}>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                          {cat}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {CURATED_SKILLS.filter((s) => s.category === cat).map((skill) => {
                            const selected = selectedSkills.some((x) => x.skillId === skill.id);
                            return (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleSkill(skill.id)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                                  selected
                                    ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                                    : 'border-[#A5B4FC]/20 bg-[#0A1121] text-slate-300 hover:border-[#7565F6]'
                                }`}
                              >
                                {selected ? '✓ ' : '+ '}
                                {skill.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Previous Projects, Labs & Certifications (Optional)
                    </label>
                    <Textarea
                      value={achievements}
                      onChange={(e) => setAchievements(e.target.value)}
                      placeholder="Briefly list coursework mini-projects, hackathon builds, or certifications..."
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  {selectedSkills.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#A5B4FC]/25 p-5 text-center text-sm text-slate-400">
                      No existing skills selected yet—that’s totally fine! Go back to Step 2 to pick skills or continue as a beginner.
                    </p>
                  ) : (
                    selectedSkills.map((sel) => {
                      const meta = CURATED_SKILLS.find((s) => s.id === sel.skillId);
                      return (
                        <div
                          key={sel.skillId}
                          className="grid items-center gap-3 rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 sm:grid-cols-12"
                        >
                          <div className="sm:col-span-4">
                            <p className="text-sm font-semibold">{meta?.name ?? 'Skill'}</p>
                            <p className="text-xs text-slate-400">{meta?.category}</p>
                          </div>
                          <div className="sm:col-span-4">
                            <label className="mb-1 block text-[11px] text-slate-400">Self-Reported Level</label>
                            <Select
                              value={sel.selfProficiency}
                              onChange={(e) =>
                                updateSkillField(sel.skillId, 'selfProficiency', e.target.value)
                              }
                            >
                              <option value="Beginner">Beginner</option>
                              <option value="Intermediate">Intermediate</option>
                              <option value="Advanced">Advanced</option>
                            </Select>
                          </div>
                          <div className="sm:col-span-4">
                            <label className="mb-1 block text-[11px] text-slate-400">How Gained</label>
                            <Select
                              value={sel.evidenceSource}
                              onChange={(e) =>
                                updateSkillField(sel.skillId, 'evidenceSource', e.target.value)
                              }
                            >
                              {EVIDENCE_SOURCES.map((src) => (
                                <option key={src} value={src}>
                                  {src}
                                </option>
                              ))}
                            </Select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {INTEREST_OPTIONS.map((domain) => {
                    const active = interests.includes(domain);
                    return (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => toggleInterest(domain)}
                        className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-sm font-medium transition ${
                          active
                            ? 'border-[#7565F6] bg-[#7565F6]/20 text-white'
                            : 'border-[#A5B4FC]/15 bg-[#0A1121] text-slate-300 hover:border-[#A5B4FC]/40'
                        }`}
                      >
                        <span>{domain}</span>
                        {active && <CheckCircle2 className="h-4 w-4 text-[#22D3EE]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 5 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Target Technology Career
                    </label>
                    <Select
                      value={targetRoleId}
                      onChange={(e) => setTargetRoleId(e.target.value)}
                    >
                      <option value="not-sure">Not Sure Yet (Let Career Match Engine Recommend)</option>
                      {CURATED_CAREERS.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.title} ({role.domain})
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Current Experience Level
                    </label>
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
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Preferred Industries (Comma-separated)
                    </label>
                    <Input
                      value={preferredIndustriesText}
                      onChange={(e) => setPreferredIndustriesText(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Weekly Learning Availability (Hours/Week)
                    </label>
                    <Input
                      type="number"
                      min={2}
                      max={60}
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Target Timeline (Weeks)
                    </label>
                    <Select
                      value={String(targetTimelineWeeks)}
                      onChange={(e) => setTargetTimelineWeeks(Number(e.target.value))}
                    >
                      <option value="6">6 Weeks (Sprint)</option>
                      <option value="8">8 Weeks</option>
                      <option value="12">12 Weeks (Standard)</option>
                      <option value="16">16 Weeks (Comprehensive)</option>
                      <option value="24">24 Weeks (Deep Mastery)</option>
                    </Select>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {LEARNING_PREFS.map((pref) => {
                    const active = learningPreferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => toggleLearningPref(pref)}
                        className={`flex items-center justify-between rounded-xl border p-4 text-left text-sm font-medium transition ${
                          active
                            ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-white'
                            : 'border-[#A5B4FC]/15 bg-[#0A1121] text-slate-300 hover:border-[#A5B4FC]/40'
                        }`}
                      >
                        <span>{pref}</span>
                        {active && <CheckCircle2 className="h-4 w-4 text-[#22D3EE]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 7 && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#7565F6]/35 bg-[#7565F6]/10 p-5">
                    <div className="flex items-center gap-2.5">
                      <Dna className="h-5 w-5 text-[#22D3EE]" />
                      <h3 className="text-base font-semibold">Ready to Synthesize Your Career DNA</h3>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">
                      Completing Step 7 will compute your Career DNA Report, rank your Top 3 Career
                      Matches across 15 curated tracks, calculate verified vs self-reported Skill Gaps,
                      generate a personalized {targetTimelineWeeks}-week roadmap at {weeklyHours} hrs/week,
                      and initialize your Career Readiness Baseline.
                    </p>
                  </div>

                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                      <p className="text-xs text-slate-400">Student & Academic</p>
                      <p className="mt-1 font-semibold">{fullName || 'Student'}</p>
                      <p className="text-xs text-slate-400">
                        {degree} {branch} · {currentYear} ({graduationYear})
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                      <p className="text-xs text-slate-400">Skills & Schedule</p>
                      <p className="mt-1 font-semibold">
                        {selectedSkills.length} Skills · {interests.length} Interest Domains
                      </p>
                      <p className="text-xs text-slate-400">
                        {weeklyHours} hrs/week · {targetTimelineWeeks} weeks ·{' '}
                        {targetRoleId === 'not-sure'
                          ? 'Auto-match Best Role'
                          : CURATED_CAREERS.find((r) => r.id === targetRoleId)?.title}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#A5B4FC]/12 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={step === 1 || saving}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>

                {step < 7 ? (
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => saveProgress(step + 1, false)}
                  >
                    {saving ? 'Saving...' : 'Save & Continue'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => saveProgress(7, true)}
                  >
                    <Sparkles className="h-4 w-4" />
                    {saving ? 'Generating Career DNA...' : 'Generate Career DNA Report'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
    </div>
  );
}
