'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, CheckCircle2, Clock, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, Textarea } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatDateShort } from '@/lib/utils';
import type { Assessment, AssessmentAttempt, ProficiencyLevel, QuestionType } from '@/types/domain';

interface AssessmentCatalogRow extends Assessment {
  roleTitle: string;
  questionCount: number;
}

interface ClientQuestion {
  id: string;
  skillId: string;
  skillName: string;
  questionType: QuestionType;
  difficulty: ProficiencyLevel;
  prompt: string;
  options: string[];
}

interface GradedAnswer {
  questionId: string;
  skillName: string;
  userAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  feedback: string;
  prompt: string;
  correctAnswer: string;
}

export default function AssessmentsPage() {
  const { workspace, aiStatus, loading: wsLoading, refresh } = useWorkspace();
  const { toast } = useToast();

  const [catalog, setCatalog] = useState<AssessmentCatalogRow[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active runner state
  const [activeAttempt, setActiveAttempt] = useState<AssessmentAttempt | null>(null);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [adaptiveNote, setAdaptiveNote] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [completedResult, setCompletedResult] = useState<{
    attempt: AssessmentAttempt;
    answers: GradedAnswer[];
  } | null>(null);

  async function loadCatalog() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/assessments', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load assessments');
      const rows = (json.assessments ?? []) as AssessmentCatalogRow[];
      setCatalog(rows);
      setAttempts(json.attempts ?? []);
      const defaultAssess =
        rows.find((a) => a.roleId === json.targetRoleId) ?? rows[0];
      if (defaultAssess) setSelectedAssessmentId(defaultAssess.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assessments');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (wsLoading || !workspace) return;
    let active = true;
    fetch('/api/assessments', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load assessments');
        return json;
      })
      .then((json) => {
        if (!active) return;
        const rows = (json.assessments ?? []) as AssessmentCatalogRow[];
        setCatalog(rows);
        setAttempts(json.attempts ?? []);
        const defaultAssess = rows.find((a) => a.roleId === json.targetRoleId) ?? rows[0];
        if (defaultAssess) setSelectedAssessmentId((prev) => prev || defaultAssess.id);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load assessments');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wsLoading, workspace]);

  useEffect(() => {
    if (!activeAttempt || !timerEnabled) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeAttempt, timerEnabled]);

  async function startAssessment(assessmentIdOverride?: string) {
    const targetId = assessmentIdOverride || selectedAssessmentId;
    if (!targetId) return;
    setCompletedResult(null);
    const res = await fetch('/api/assessments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assessmentId: targetId }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: 'Could not start assessment', description: json.error, variant: 'error' });
      return;
    }
    setActiveAttempt(json.attempt);
    setQuestions(json.questions ?? []);
    setAdaptiveNote(json.adaptiveRationale ?? '');
    setCurrentIdx(0);
    setAnswersMap({});
    setSecondsLeft((json.assessment?.estimatedMinutes ?? 12) * 60);
  }

  async function submitAttempt() {
    if (!activeAttempt) return;
    setSubmitting(true);
    try {
      const payload = {
        answers: questions.map((q) => ({
          questionId: q.id,
          userAnswer: answersMap[q.id] ?? '',
        })),
      };
      const res = await fetch(`/api/assessments/${activeAttempt.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Submission error', description: json.error, variant: 'error' });
        return;
      }
      setCompletedResult({ attempt: json.attempt, answers: json.answers ?? [] });
      setActiveAttempt(null);
      toast({
        title: `Assessment Graded: ${json.attempt.scorePercent}%`,
        description: 'Verified skill proficiency and Readiness Score updated.',
        variant: 'success',
      });
      await refresh();
      await loadCatalog();
    } finally {
      setSubmitting(false);
    }
  }

  const currentQuestion = questions[currentIdx];

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={loadCatalog} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge variant="cyan">
                <Activity className="h-3 w-3" />
                Adaptive Skill Assessment Engine
              </Badge>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                Objective Skill Verification
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Multi-format evaluations (MCQ, scenario, concept, practical, short-answer) verifying skills with confidence levels.
              </p>
            </div>
            {activeAttempt && (
              <Button variant="ghost" size="sm" onClick={() => setTimerEnabled((t) => !t)}>
                <Clock className="h-4 w-4 text-[#22D3EE]" />
                {timerEnabled
                  ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} (Hide Timer)`
                  : 'Timer Paused/Hidden'}
              </Button>
            )}
          </div>

          {/* Active Question Runner (One question at a time) */}
          {activeAttempt && currentQuestion ? (
            <Card className="border-[#7565F6]/40">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="cyan">
                      Question {currentIdx + 1} of {questions.length}
                    </Badge>
                    <Badge variant="default">{currentQuestion.skillName}</Badge>
                    <Badge variant="slate">{currentQuestion.questionType.replace('_', ' ')}</Badge>
                    <Badge variant="amber">{currentQuestion.difficulty}</Badge>
                  </div>
                  <span className="text-xs text-slate-400">{adaptiveNote}</span>
                </div>
                <Progress
                  value={Math.round(((currentIdx + 1) / questions.length) * 100)}
                  className="mt-3"
                />
                <CardTitle className="mt-4 text-lg leading-relaxed">
                  {currentQuestion.prompt}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentQuestion.options.length > 0 ? (
                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt) => {
                      const selected = answersMap[currentQuestion.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setAnswersMap((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                          }
                          className={`w-full rounded-xl border p-3.5 text-left text-sm transition ${
                            selected
                              ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-white'
                              : 'border-[#A5B4FC]/18 bg-[#0A1121] text-slate-200 hover:border-[#7565F6]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-400">
                      Write your concise technical answer (evaluated against rubric):
                    </label>
                    <Textarea
                      rows={4}
                      value={answersMap[currentQuestion.id] ?? ''}
                      onChange={(e) =>
                        setAnswersMap((prev) => ({
                          ...prev,
                          [currentQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="Explain the key principle and actionable verification steps..."
                    />
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#A5B4FC]/12 pt-4">
                  <Button
                    variant="secondary"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </Button>
                  {currentIdx < questions.length - 1 ? (
                    <Button
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    >
                      Next Question
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={submitAttempt} disabled={submitting}>
                      {submitting ? 'Evaluating Answers...' : 'Submit Assessment'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : completedResult ? (
            /* Detailed Diagnostic Results */
            <div className="space-y-6">
              <Card className="border-emerald-500/35">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="emerald">Assessment Complete</Badge>
                      <Badge variant="cyan">
                        Confidence: {completedResult.attempt.confidenceLevel}
                      </Badge>
                      <AiModeBadge mode={completedResult.attempt.aiMode} />
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => startAssessment(completedResult.attempt.assessmentId)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retake Assessment
                    </Button>
                  </div>
                  <CardTitle className="mt-2 text-2xl">
                    Score: {completedResult.attempt.scorePercent}%
                  </CardTitle>
                  <CardDescription>
                    {completedResult.attempt.estimationExplanation}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Skill-Wise Verified Performance
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {completedResult.attempt.skillBreakdown.map((sb) => (
                        <div
                          key={sb.skillId}
                          className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">{sb.skillName}</span>
                            <Badge variant="cyan">{sb.estimatedProficiency}</Badge>
                          </div>
                          <p className="mt-1.5 text-slate-300">
                            {sb.scorePercent}% ({sb.correct}/{sb.total} correct) ·{' '}
                            {sb.confidenceLabel} confidence
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {completedResult.attempt.weaknesses.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs">
                      <p className="font-semibold text-amber-200">Detected Weakness Focus</p>
                      <p className="mt-1 text-slate-200">
                        {completedResult.attempt.weaknesses.join(' · ')}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Question-by-Question Explanations
                    </p>
                    {completedResult.answers.map((ans, idx) => (
                      <div
                        key={ans.questionId}
                        className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-white">
                            Q{idx + 1} ({ans.skillName}): {ans.prompt}
                          </p>
                          {ans.isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                          )}
                        </div>
                        <p className="mt-2 text-slate-300">
                          <strong>Your Answer:</strong> {ans.userAnswer || '(No answer)'}
                        </p>
                        <p className="mt-1 text-slate-300">{ans.feedback}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button asChild>
                      <Link href="/skill-gaps">Inspect Updated Skill Gaps</Link>
                    </Button>
                    <Button variant="secondary" asChild>
                      <Link href="/readiness">Check Career Readiness</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* Launch & History View */
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Start Adaptive Diagnostic Assessment</CardTitle>
                  <CardDescription>
                    Questions adapt to your unverified skills and target experience level.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Select Career Role Assessment
                    </label>
                    <Select
                      value={selectedAssessmentId}
                      onChange={(e) => setSelectedAssessmentId(e.target.value)}
                    >
                      {catalog.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.roleTitle} — {a.questionCount} questions (~{a.estimatedMinutes}m)
                        </option>
                      ))}
                    </Select>
                  </div>
                  {catalog
                    .filter((a) => a.id === selectedAssessmentId)
                    .map((selected) => (
                      <div
                        key={selected.id}
                        className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-4 text-xs"
                      >
                        <p className="font-semibold text-white">{selected.title}</p>
                        <p className="mt-1 text-slate-400">{selected.description}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {selected.topics.map((t) => (
                            <Badge key={t} variant="slate">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  <Button className="w-full" onClick={() => startAssessment()}>
                    <ShieldCheck className="h-4 w-4" />
                    Launch Adaptive Assessment
                  </Button>
                </CardContent>
              </Card>

              <Card className="lg:col-span-6">
                <CardHeader>
                  <CardTitle>Past Assessment Attempts</CardTitle>
                  <CardDescription>
                    Verified evidence history connected to your Skill Gap and Readiness scores.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {attempts.length === 0 ? (
                    <p className="text-sm text-slate-400">
                      No completed assessments yet. Launch one on the left to establish objective skill verification.
                    </p>
                  ) : (
                    attempts.map((att) => (
                      <div
                        key={att.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5 text-xs sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="font-semibold text-white">
                            {att.assessmentTitle ?? att.roleTitle ?? 'Assessment'}
                          </p>
                          <p className="mt-0.5 text-slate-400">
                            {formatDateShort(att.completedAt ?? att.startedAt)} · Confidence:{' '}
                            {att.confidenceLevel}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={att.status === 'completed' ? 'emerald' : 'amber'}>
                            {att.status === 'completed' ? `${att.scorePercent}%` : 'In Progress'}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startAssessment(att.assessmentId)}
                          >
                            Retake
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
