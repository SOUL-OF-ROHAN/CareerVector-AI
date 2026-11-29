import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { QUESTIONS_BY_ASSESSMENT } from '@/lib/catalog/assessments';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { repository } from '@/lib/db/repository';
import { evaluateAssessmentAnswer } from '@/lib/ai/services';
import { NotFoundError, ValidationError } from '@/lib/db/errors';
import type { AiExecutionMode, ProficiencyLevel } from '@/types/domain';

const SubmitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        userAnswer: z.string(),
      })
    )
    .min(1),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { attemptId } = await context.params;
    const detail = await repository.getAttemptWithAnswers(user.id, attemptId);
    const questions = QUESTIONS_BY_ASSESSMENT.get(detail.attempt.assessmentId) ?? [];
    const qMap = new Map(questions.map((q) => [q.id, q]));

    return NextResponse.json({
      attempt: detail.attempt,
      answers: detail.answers.map((a) => ({
        ...a,
        prompt: qMap.get(a.questionId)?.prompt ?? '',
        questionType: qMap.get(a.questionId)?.questionType ?? 'mcq',
        correctAnswer: qMap.get(a.questionId)?.correctAnswer ?? '',
        skillName: SKILL_MAP.get(a.skillId)?.name ?? 'Skill',
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await requireApiUser();
    const { attemptId } = await context.params;
    const body = await parseJsonBody(request, SubmitAttemptSchema);

    const { attempt } = await repository.getAttemptWithAnswers(user.id, attemptId);
    const questions = QUESTIONS_BY_ASSESSMENT.get(attempt.assessmentId) ?? [];
    if (questions.length === 0) throw new NotFoundError('No questions found for this assessment.');

    const qById = new Map(questions.map((q) => [q.id, q]));
    const evaluatedAnswers: Array<{
      questionId: string;
      skillId: string;
      userAnswer: string;
      isCorrect: boolean;
      pointsEarned: number;
      maxPoints: number;
      feedback: string;
    }> = [];

    let aiModeUsed: AiExecutionMode = 'demo-deterministic';

    for (const submitted of body.answers) {
      const question = qById.get(submitted.questionId);
      if (!question) throw new ValidationError(`Invalid questionId: ${submitted.questionId}`);
      const evalRes = await evaluateAssessmentAnswer({
        userId: user.id,
        question,
        userAnswer: submitted.userAnswer,
      });
      if (evalRes.aiMode === 'gemini-live') aiModeUsed = 'gemini-live';
      evaluatedAnswers.push({
        questionId: question.id,
        skillId: question.skillId,
        userAnswer: submitted.userAnswer,
        isCorrect: evalRes.isCorrect,
        pointsEarned: evalRes.pointsEarned,
        maxPoints: 1,
        feedback: evalRes.feedback,
      });
    }

    const totalEarned = evaluatedAnswers.reduce((s, a) => s + a.pointsEarned, 0);
    const totalMax = evaluatedAnswers.length;
    const scorePercent = Math.round((totalEarned / Math.max(1, totalMax)) * 100);

    // Skill-wise aggregation & verified proficiency estimation
    const bySkill = new Map<
      string,
      { skillName: string; correct: number; points: number; total: number }
    >();
    for (const ans of evaluatedAnswers) {
      const cur = bySkill.get(ans.skillId) ?? {
        skillName: SKILL_MAP.get(ans.skillId)?.name ?? 'Core Skill',
        correct: 0,
        points: 0,
        total: 0,
      };
      cur.total += 1;
      cur.points += ans.pointsEarned;
      if (ans.isCorrect) cur.correct += 1;
      bySkill.set(ans.skillId, cur);
    }

    const skillBreakdown = Array.from(bySkill.entries()).map(([skillId, stats]) => {
      const pct = Math.round((stats.points / Math.max(1, stats.total)) * 100);
      const estimatedProficiency: ProficiencyLevel =
        pct >= 80 && stats.total >= 2
          ? 'Advanced'
          : pct >= 60
            ? 'Intermediate'
            : 'Beginner';
      const confidenceLabel: 'Low' | 'Moderate' | 'High' =
        stats.total >= 2 ? 'High' : 'Moderate';
      return {
        skillId,
        skillName: stats.skillName,
        correct: stats.correct,
        total: stats.total,
        scorePercent: pct,
        estimatedProficiency,
        confidenceLabel,
      };
    });

    const weaknesses = skillBreakdown
      .filter((sb) => sb.scorePercent < 65)
      .map((sb) => `${sb.skillName} (${sb.scorePercent}% accuracy)`);

    const confidenceLevel: 'Low' | 'Moderate' | 'High' =
      evaluatedAnswers.length >= 5 ? 'High' : evaluatedAnswers.length >= 3 ? 'Moderate' : 'Low';

    const estimationExplanation =
      `Estimated from ${evaluatedAnswers.length} graded responses (${scorePercent}% overall accuracy). ` +
      `Confidence is ${confidenceLevel} because single-question skill checks represent narrower evidence than multi-question labs + portfolio proof. ` +
      `Verified levels updated strictly from observed assessment accuracy, independent of self-reported claims.`;

    const completedAttempt = await repository.saveAttemptResult(user.id, attemptId, {
      scorePercent,
      skillBreakdown,
      weaknesses,
      confidenceLevel,
      estimationExplanation,
      aiMode: aiModeUsed,
      answers: evaluatedAnswers,
    });

    // Update student_skills verified proficiency & add assessment-verified portfolio evidence
    for (const sb of skillBreakdown) {
      await repository.upsertVerifiedSkill(
        user.id,
        sb.skillId,
        sb.estimatedProficiency,
        Math.max(55, Math.min(95, sb.scorePercent))
      );
      if (sb.scorePercent >= 50) {
        await repository.addPortfolioEvidence(user.id, {
          skillId: sb.skillId,
          projectId: null,
          evidenceType: 'assessment',
          title: `Diagnostic Assessment Verified: ${sb.skillName}`,
          description: `Scored ${sb.scorePercent}% (${sb.correct}/${sb.total}) — estimated ${sb.estimatedProficiency} (${sb.confidenceLabel} confidence).`,
          externalUrl: '',
          filePath: '',
          verificationStatus: 'assessment_verified',
          verificationDetails: {
            attemptId,
            scorePercent: sb.scorePercent,
            estimatedProficiency: sb.estimatedProficiency,
          },
        });
      }
    }

    const workspace = await repository.syncIntelligencePipeline(user.id, {
      regenerateRoadmap: false,
      captureSnapshot: true,
      snapshotNotes: `Assessment completed (${scorePercent}% overall) — verified skill levels updated.`,
    });

    return NextResponse.json({
      attempt: completedAttempt,
      answers: evaluatedAnswers.map((a) => ({
        ...a,
        prompt: qById.get(a.questionId)?.prompt ?? '',
        correctAnswer: qById.get(a.questionId)?.correctAnswer ?? '',
        skillName: SKILL_MAP.get(a.skillId)?.name ?? 'Skill',
      })),
      workspace,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
