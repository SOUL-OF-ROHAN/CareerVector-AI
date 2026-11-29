import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sqliteRepo } from '@/lib/db/sqlite-repo';
import { resetSqliteForTests } from '@/lib/db/sqlite';
import { ForbiddenError } from '@/lib/db/errors';
import { signSessionToken, verifySessionToken } from '@/lib/db/auth-session';
import { ROLE_IDS } from '@/lib/catalog/careers';
import { SKILL_IDS } from '@/lib/catalog/skills';
import { ASSESSMENT_BY_ROLE } from '@/lib/catalog/assessments';
import { analyzeSkillGaps } from '@/lib/engines/skill-gap';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';

describe('Multi-Tenant Isolation & Persistent Student Journey (Integration)', () => {
  const tempDbPath = path.join(os.tmpdir(), `careervector-test-${Date.now()}.db`);

  beforeAll(() => {
    process.env.CAREERVECTOR_SQLITE_PATH = tempDbPath;
    resetSqliteForTests();
  });

  afterAll(() => {
    resetSqliteForTests();
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${tempDbPath}${suffix}`;
      if (fs.existsSync(f)) {
        try {
          fs.unlinkSync(f);
        } catch {
          // ignore windows handle cleanup lag
        }
      }
    }
  });

  it('rejects tampered session tokens and enforces strict user ownership across all private resources', () => {
    const token = signSessionToken({ userId: 'u-123', email: 'a@test.edu' });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe('u-123');
    expect(verifySessionToken(`${token}tampered`)).toBeNull();

    const userA = sqliteRepo.registerUser('student-a@test.edu', 'SecretPass1!', 'Student A');
    const userB = sqliteRepo.registerUser('student-b@test.edu', 'SecretPass2!', 'Student B');

    sqliteRepo.updateProfile(userA.id, {
      targetRoleId: ROLE_IDS.SOC_ANALYST_L1,
      weeklyHours: 10,
      targetTimelineWeeks: 12,
      onboardingCompleted: true,
    });

    const skillsA = sqliteRepo.replaceStudentSkills(userA.id, [
      { skillId: SKILL_IDS.PYTHON, selfProficiency: 'Intermediate', evidenceSource: 'Practical project' },
    ]);
    expect(skillsA).toHaveLength(1);

    // Create assessment attempt for Student A
    const assess = ASSESSMENT_BY_ROLE.get(ROLE_IDS.SOC_ANALYST_L1)!;
    const attemptA = sqliteRepo.createAssessmentAttempt(userA.id, assess.id, ROLE_IDS.SOC_ANALYST_L1);
    expect(() => sqliteRepo.getAttemptWithAnswers(userB.id, attemptA.id)).toThrow(ForbiddenError);

    // Create roadmap for Student A and verify Student B cannot mutate Student A's tasks
    const gapA = analyzeSkillGaps({
      userId: userA.id,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      skills: skillsA,
      evidence: [],
    });
    const roadmapA = generateAdaptiveRoadmap({
      userId: userA.id,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      totalWeeks: 12,
      weeklyHours: 10,
      learningPreferences: ['Practical labs'],
      gapAnalysis: gapA,
    });
    const savedRm = sqliteRepo.saveActiveRoadmap(userA.id, roadmapA);
    const taskA = savedRm.phases[0]!.tasks[0]!;

    expect(() => sqliteRepo.updateRoadmapTaskStatus(userB.id, taskA.id, 'completed')).toThrow(
      ForbiddenError
    );

    // Student A completes their own task successfully
    const updatedTask = sqliteRepo.updateRoadmapTaskStatus(userA.id, taskA.id, 'completed');
    expect(updatedTask.status).toBe('completed');

    // Create portfolio evidence for Student A and verify Student B cannot delete it
    const evA = sqliteRepo.addPortfolioEvidence(userA.id, {
      skillId: SKILL_IDS.PYTHON,
      projectId: null,
      evidenceType: 'github_repo',
      title: 'Student A Log Parser',
      description: 'Test',
      externalUrl: 'https://github.com/example/repo',
      filePath: '',
      verificationStatus: 'self_submitted',
      verificationDetails: {},
    });
    expect(() => sqliteRepo.deletePortfolioEvidence(userB.id, evA.id)).toThrow(ForbiddenError);

    // Create AI conversation for Student A and verify Student B cannot read or append to it
    const convRes = sqliteRepo.appendMentorMessages({
      userId: userA.id,
      conversationId: null,
      roleId: ROLE_IDS.SOC_ANALYST_L1,
      userContent: 'What should I learn today?',
      assistantContent: 'Start with networking fundamentals.',
      assistantMetadata: { aiMode: 'demo-deterministic' },
    });
    expect(() => sqliteRepo.getAiMessages(userB.id, convRes.conversation.id)).toThrow(
      ForbiddenError
    );

    // Student B workspace remains isolated
    expect(sqliteRepo.getStudentSkills(userB.id)).toHaveLength(0);
    expect(sqliteRepo.getActiveRoadmap(userB.id)).toBeNull();
    expect(sqliteRepo.getPortfolioEvidence(userB.id)).toHaveLength(0);
  });
});
