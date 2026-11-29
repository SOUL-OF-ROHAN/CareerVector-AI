import crypto from 'node:crypto';
import type {
  AiConversation,
  AiMessage,
  AssessmentAnswerRecord,
  AssessmentAttempt,
  CareerDnaSummary,
  CareerInterest,
  CareerMatch,
  Education,
  LearningPreference,
  PortfolioEvidence,
  Profile,
  ProficiencyLevel,
  ReadinessSnapshot,
  ReadinessWeights,
  Roadmap,
  RoadmapPhase,
  RoadmapTask,
  SkillGapAnalysis,
  StudentProject,
  StudentSkill,
  WeeklyReview,
} from '@/types/domain';
import { getSqliteDb } from './sqlite';
import { hashPassword, verifyPassword } from './auth-session';
import { ForbiddenError, NotFoundError, ValidationError } from './errors';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { PROJECT_MAP } from '@/lib/catalog/projects';
import { ASSESSMENT_BY_ID } from '@/lib/catalog/assessments';
import { DEFAULT_READINESS_WEIGHTS } from '@/lib/engines/readiness';

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProfileRow(row: Record<string, unknown>): Profile {
  const dnaRaw = parseJson<CareerDnaSummary | Record<string, never>>(row.career_dna_summary, {});
  const weightsRaw = parseJson<ReadinessWeights>(
    row.readiness_weights,
    DEFAULT_READINESS_WEIGHTS
  );
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name ?? 'Student'),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    targetRoleId: row.target_role_id ? String(row.target_role_id) : null,
    experienceLevel: (row.experience_level as ProficiencyLevel) ?? 'Beginner',
    preferredIndustries: parseJson<string[]>(row.preferred_industries, []),
    weeklyHours: Number(row.weekly_hours ?? 10),
    targetTimelineWeeks: Number(row.target_timeline_weeks ?? 12),
    learningPreferences: parseJson<LearningPreference[]>(row.learning_preferences, [
      'Practical labs',
      'Project-based learning',
    ]),
    onboardingCompleted: Boolean(row.onboarding_completed),
    onboardingStep: Number(row.onboarding_step ?? 1),
    careerDnaSummary:
      'archetypeTitle' in dnaRaw ? (dnaRaw as CareerDnaSummary) : null,
    readinessWeights: {
      skillCoverage: weightsRaw.skillCoverage ?? 30,
      assessmentPerformance: weightsRaw.assessmentPerformance ?? 25,
      projectCompletion: weightsRaw.projectCompletion ?? 20,
      evidenceQuality: weightsRaw.evidenceQuality ?? 15,
      roadmapCompletion: weightsRaw.roadmapCompletion ?? 10,
    },
    isDemoAccount: Boolean(row.is_demo_account),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export const sqliteRepo = {
  registerUser(email: string, password: string, fullName: string): { id: string; email: string } {
    const db = getSqliteDb();
    const normEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM local_users WHERE email = ?').get(normEmail) as
      | { id?: string }
      | undefined;
    if (existing?.id) {
      throw new ValidationError('An account with this email already exists.');
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare('INSERT INTO local_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
      id,
      normEmail,
      hashPassword(password),
      now
    );

    db.prepare(`
      INSERT INTO profiles (
        id, email, full_name, experience_level, preferred_industries, weekly_hours,
        target_timeline_weeks, learning_preferences, onboarding_completed, onboarding_step,
        career_dna_summary, readiness_weights, is_demo_account, created_at, updated_at
      ) VALUES (?, ?, ?, 'Beginner', '[]', 10, 12, '["Practical labs","Project-based learning"]', 0, 1, '{}', ?, 0, ?, ?)
    `).run(id, normEmail, fullName.trim() || normEmail.split('@')[0] || 'Student', JSON.stringify(DEFAULT_READINESS_WEIGHTS), now, now);

    return { id, email: normEmail };
  },

  authenticateUser(email: string, password: string): { id: string; email: string } {
    const db = getSqliteDb();
    const normEmail = email.trim().toLowerCase();
    const row = db
      .prepare('SELECT id, email, password_hash FROM local_users WHERE email = ?')
      .get(normEmail) as { id: string; email: string; password_hash: string } | undefined;
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new ValidationError('Invalid email or password.');
    }
    return { id: row.id, email: row.email };
  },

  getProfile(userId: string): Profile | null {
    const db = getSqliteDb();
    const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;
    return row ? mapProfileRow(row) : null;
  },

  updateProfile(
    userId: string,
    patch: Partial<{
      fullName: string;
      targetRoleId: string | null;
      experienceLevel: ProficiencyLevel;
      preferredIndustries: string[];
      weeklyHours: number;
      targetTimelineWeeks: number;
      learningPreferences: LearningPreference[];
      onboardingCompleted: boolean;
      onboardingStep: number;
      careerDnaSummary: CareerDnaSummary | null;
      readinessWeights: ReadinessWeights;
    }>
  ): Profile {
    const db = getSqliteDb();
    const current = this.getProfile(userId);
    if (!current) throw new NotFoundError('Profile not found.');

    const next: Profile = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };

    db.prepare(`
      UPDATE profiles SET
        full_name = ?, target_role_id = ?, experience_level = ?,
        preferred_industries = ?, weekly_hours = ?, target_timeline_weeks = ?,
        learning_preferences = ?, onboarding_completed = ?, onboarding_step = ?,
        career_dna_summary = ?, readiness_weights = ?, updated_at = ?
      WHERE id = ?
    `).run(
      next.fullName,
      next.targetRoleId,
      next.experienceLevel,
      JSON.stringify(next.preferredIndustries),
      next.weeklyHours,
      next.targetTimelineWeeks,
      JSON.stringify(next.learningPreferences),
      next.onboardingCompleted ? 1 : 0,
      next.onboardingStep,
      JSON.stringify(next.careerDnaSummary ?? {}),
      JSON.stringify(next.readinessWeights),
      next.updatedAt,
      userId
    );

    return next;
  },

  getEducation(userId: string): Education | null {
    const db = getSqliteDb();
    const row = db.prepare('SELECT * FROM education WHERE user_id = ?').get(userId) as
      | Record<string, unknown>
      | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      userId: String(row.user_id),
      institution: String(row.institution ?? ''),
      educationLevel: String(row.education_level ?? 'Undergraduate'),
      degree: String(row.degree ?? 'B.Tech'),
      branch: String(row.branch ?? 'Computer Science'),
      currentYear: String(row.current_year ?? 'Second Year'),
      graduationYear: Number(row.graduation_year ?? 2028),
      cgpa: row.cgpa !== null && row.cgpa !== undefined ? Number(row.cgpa) : null,
      achievements: String(row.achievements ?? ''),
    };
  },

  upsertEducation(userId: string, edu: Omit<Education, 'id' | 'userId'>): Education {
    const db = getSqliteDb();
    const existing = this.getEducation(userId);
    const now = new Date().toISOString();
    if (existing) {
      db.prepare(`
        UPDATE education SET
          institution = ?, education_level = ?, degree = ?, branch = ?,
          current_year = ?, graduation_year = ?, cgpa = ?, achievements = ?, updated_at = ?
        WHERE user_id = ?
      `).run(
        edu.institution,
        edu.educationLevel,
        edu.degree,
        edu.branch,
        edu.currentYear,
        edu.graduationYear,
        edu.cgpa,
        edu.achievements,
        now,
        userId
      );
      return { ...existing, ...edu };
    }
    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO education (id, user_id, institution, education_level, degree, branch, current_year, graduation_year, cgpa, achievements, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId,
      edu.institution,
      edu.educationLevel,
      edu.degree,
      edu.branch,
      edu.currentYear,
      edu.graduationYear,
      edu.cgpa,
      edu.achievements,
      now,
      now
    );
    return { id, userId, ...edu };
  },

  getStudentSkills(userId: string): StudentSkill[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM student_skills WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((row) => {
      const skillId = String(row.skill_id);
      const meta = SKILL_MAP.get(skillId);
      return {
        id: String(row.id),
        userId: String(row.user_id),
        skillId,
        skillName: meta?.name,
        skillSlug: meta?.slug,
        skillCategory: meta?.category,
        selfProficiency: row.self_proficiency as ProficiencyLevel,
        verifiedProficiency: row.verified_proficiency
          ? (row.verified_proficiency as ProficiencyLevel)
          : null,
        evidenceSource: row.evidence_source as StudentSkill['evidenceSource'],
        confidenceScore: Number(row.confidence_score ?? 35),
        lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
      };
    });
  },

  replaceStudentSkills(
    userId: string,
    items: Array<{
      skillId: string;
      selfProficiency: ProficiencyLevel;
      evidenceSource: StudentSkill['evidenceSource'];
    }>
  ): StudentSkill[] {
    const db = getSqliteDb();
    const existing = new Map(this.getStudentSkills(userId).map((s) => [s.skillId, s]));
    const now = new Date().toISOString();

    db.prepare('DELETE FROM student_skills WHERE user_id = ?').run(userId);
    const stmt = db.prepare(`
      INSERT INTO student_skills (
        id, user_id, skill_id, self_proficiency, verified_proficiency,
        evidence_source, confidence_score, last_verified_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of items) {
      if (!SKILL_MAP.has(item.skillId)) continue;
      const prev = existing.get(item.skillId);
      const baseConf =
        item.evidenceSource === 'Assessment'
          ? 80
          : item.evidenceSource === 'Internship'
            ? 72
            : item.evidenceSource === 'Practical project'
              ? 65
              : 45;
      stmt.run(
        prev?.id ?? crypto.randomUUID(),
        userId,
        item.skillId,
        item.selfProficiency,
        prev?.verifiedProficiency ?? null,
        item.evidenceSource,
        prev?.verifiedProficiency ? Math.max(prev.confidenceScore, baseConf) : baseConf,
        prev?.lastVerifiedAt ?? null,
        now,
        now
      );
    }

    return this.getStudentSkills(userId);
  },

  upsertVerifiedSkill(
    userId: string,
    skillId: string,
    verifiedProficiency: ProficiencyLevel,
    confidenceScore: number
  ): void {
    const db = getSqliteDb();
    if (!SKILL_MAP.has(skillId)) return;
    const now = new Date().toISOString();
    const existing = db
      .prepare('SELECT * FROM student_skills WHERE user_id = ? AND skill_id = ?')
      .get(userId, skillId) as Record<string, unknown> | undefined;

    if (existing) {
      db.prepare(`
        UPDATE student_skills
        SET verified_proficiency = ?, confidence_score = ?, last_verified_at = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).run(verifiedProficiency, confidenceScore, now, now, String(existing.id), userId);
    } else {
      db.prepare(`
        INSERT INTO student_skills (
          id, user_id, skill_id, self_proficiency, verified_proficiency,
          evidence_source, confidence_score, last_verified_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'Assessment', ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        userId,
        skillId,
        verifiedProficiency,
        verifiedProficiency,
        confidenceScore,
        now,
        now,
        now
      );
    }
  },

  getInterests(userId: string): CareerInterest[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM career_interests WHERE user_id = ? ORDER BY affinity_score DESC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      domain: String(r.domain),
      affinityScore: Number(r.affinity_score ?? 80),
    }));
  },

  replaceInterests(userId: string, domains: Array<{ domain: string; affinityScore: number }>): CareerInterest[] {
    const db = getSqliteDb();
    const now = new Date().toISOString();
    db.prepare('DELETE FROM career_interests WHERE user_id = ?').run(userId);
    const stmt = db.prepare(
      'INSERT INTO career_interests (id, user_id, domain, affinity_score, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const d of domains) {
      stmt.run(crypto.randomUUID(), userId, d.domain, d.affinityScore, now);
    }
    return this.getInterests(userId);
  },

  saveCareerMatches(userId: string, matches: CareerMatch[]): void {
    const db = getSqliteDb();
    db.prepare('DELETE FROM career_matches WHERE user_id = ?').run(userId);
    const stmt = db.prepare(`
      INSERT INTO career_matches (
        id, user_id, role_id, match_score, score_breakdown, why_matches,
        matching_strengths, missing_skills, potential_challenges, suggested_first_action,
        ai_mode, computed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of matches) {
      stmt.run(
        crypto.randomUUID(),
        userId,
        m.roleId,
        m.matchScore,
        JSON.stringify(m.scoreBreakdown),
        m.whyMatches,
        JSON.stringify(m.matchingStrengths),
        JSON.stringify(m.missingSkills),
        JSON.stringify(m.potentialChallenges),
        m.suggestedFirstAction,
        m.aiMode,
        m.computedAt
      );
    }
  },

  getCareerMatches(userId: string): CareerMatch[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM career_matches WHERE user_id = ? ORDER BY match_score DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const role = CAREER_MAP.get(String(r.role_id));
      return {
        id: String(r.id),
        userId: String(r.user_id),
        roleId: String(r.role_id),
        roleTitle: role?.title ?? 'Technology Role',
        roleSlug: role?.slug ?? '',
        domain: role?.domain ?? 'Technology',
        matchScore: Number(r.match_score),
        scoreBreakdown: parseJson(r.score_breakdown, {
          interestAlignment: 50,
          skillOverlap: 50,
          proficiencyReadiness: 50,
          projectRelevance: 20,
          experienceFit: 70,
        }),
        whyMatches: String(r.why_matches),
        matchingStrengths: parseJson<string[]>(r.matching_strengths, []),
        missingSkills: parseJson<string[]>(r.missing_skills, []),
        potentialChallenges: parseJson<string[]>(r.potential_challenges, []),
        suggestedFirstAction: String(r.suggested_first_action),
        aiMode: (r.ai_mode as CareerMatch['aiMode']) ?? 'demo-deterministic',
        computedAt: String(r.computed_at),
      };
    });
  },

  getAssessmentAttempts(userId: string): AssessmentAttempt[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM assessment_attempts WHERE user_id = ? ORDER BY started_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const assess = ASSESSMENT_BY_ID.get(String(r.assessment_id));
      const role = CAREER_MAP.get(String(r.role_id));
      return {
        id: String(r.id),
        userId: String(r.user_id),
        assessmentId: String(r.assessment_id),
        assessmentTitle: assess?.title,
        roleId: String(r.role_id),
        roleTitle: role?.title,
        status: r.status as AssessmentAttempt['status'],
        scorePercent: Number(r.score_percent ?? 0),
        skillBreakdown: parseJson(r.skill_breakdown, []),
        weaknesses: parseJson<string[]>(r.weaknesses, []),
        confidenceLevel: (r.confidence_level as AssessmentAttempt['confidenceLevel']) ?? 'Low',
        estimationExplanation: String(r.estimation_explanation ?? ''),
        aiMode: (r.ai_mode as AssessmentAttempt['aiMode']) ?? 'demo-deterministic',
        startedAt: String(r.started_at),
        completedAt: r.completed_at ? String(r.completed_at) : null,
      };
    });
  },

  getAttemptWithAnswers(userId: string, attemptId: string): {
    attempt: AssessmentAttempt;
    answers: AssessmentAnswerRecord[];
  } {
    const db = getSqliteDb();
    const row = db
      .prepare('SELECT * FROM assessment_attempts WHERE id = ?')
      .get(attemptId) as Record<string, unknown> | undefined;
    if (!row) throw new NotFoundError('Assessment attempt not found.');
    if (String(row.user_id) !== userId) {
      throw new ForbiddenError('Cannot access another student’s assessment attempt.');
    }

    const ansRows = db
      .prepare('SELECT * FROM assessment_answers WHERE attempt_id = ? AND user_id = ? ORDER BY answered_at ASC')
      .all(attemptId, userId) as Array<Record<string, unknown>>;

    const assess = ASSESSMENT_BY_ID.get(String(row.assessment_id));
    const role = CAREER_MAP.get(String(row.role_id));
    const attempt: AssessmentAttempt = {
      id: String(row.id),
      userId: String(row.user_id),
      assessmentId: String(row.assessment_id),
      assessmentTitle: assess?.title,
      roleId: String(row.role_id),
      roleTitle: role?.title,
      status: row.status as AssessmentAttempt['status'],
      scorePercent: Number(row.score_percent ?? 0),
      skillBreakdown: parseJson(row.skill_breakdown, []),
      weaknesses: parseJson<string[]>(row.weaknesses, []),
      confidenceLevel: (row.confidence_level as AssessmentAttempt['confidenceLevel']) ?? 'Low',
      estimationExplanation: String(row.estimation_explanation ?? ''),
      aiMode: (row.ai_mode as AssessmentAttempt['aiMode']) ?? 'demo-deterministic',
      startedAt: String(row.started_at),
      completedAt: row.completed_at ? String(row.completed_at) : null,
    };

    const answers: AssessmentAnswerRecord[] = ansRows.map((a) => ({
      id: String(a.id),
      attemptId: String(a.attempt_id),
      userId: String(a.user_id),
      questionId: String(a.question_id),
      skillId: String(a.skill_id),
      userAnswer: String(a.user_answer),
      isCorrect: Boolean(a.is_correct),
      pointsEarned: Number(a.points_earned),
      maxPoints: Number(a.max_points),
      feedback: String(a.feedback),
      answeredAt: String(a.answered_at),
    }));

    return { attempt, answers };
  },

  createAssessmentAttempt(userId: string, assessmentId: string, roleId: string): AssessmentAttempt {
    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO assessment_attempts (id, user_id, assessment_id, role_id, status, started_at)
      VALUES (?, ?, ?, ?, 'in_progress', ?)
    `).run(id, userId, assessmentId, roleId, now);
    return this.getAttemptWithAnswers(userId, id).attempt;
  },

  saveAttemptResult(
    userId: string,
    attemptId: string,
    result: {
      scorePercent: number;
      skillBreakdown: AssessmentAttempt['skillBreakdown'];
      weaknesses: string[];
      confidenceLevel: AssessmentAttempt['confidenceLevel'];
      estimationExplanation: string;
      aiMode: AssessmentAttempt['aiMode'];
      answers: Array<{
        questionId: string;
        skillId: string;
        userAnswer: string;
        isCorrect: boolean;
        pointsEarned: number;
        maxPoints: number;
        feedback: string;
      }>;
    }
  ): AssessmentAttempt {
    const db = getSqliteDb();
    const existing = db
      .prepare('SELECT user_id FROM assessment_attempts WHERE id = ?')
      .get(attemptId) as { user_id?: string } | undefined;
    if (!existing) throw new NotFoundError('Assessment attempt not found.');
    if (existing.user_id !== userId) throw new ForbiddenError('Cannot modify another student’s attempt.');

    const now = new Date().toISOString();
    db.prepare('DELETE FROM assessment_answers WHERE attempt_id = ? AND user_id = ?').run(attemptId, userId);

    const insAns = db.prepare(`
      INSERT INTO assessment_answers (
        id, attempt_id, user_id, question_id, skill_id, user_answer,
        is_correct, points_earned, max_points, feedback, answered_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of result.answers) {
      insAns.run(
        crypto.randomUUID(),
        attemptId,
        userId,
        a.questionId,
        a.skillId,
        a.userAnswer,
        a.isCorrect ? 1 : 0,
        a.pointsEarned,
        a.maxPoints,
        a.feedback,
        now
      );
    }

    db.prepare(`
      UPDATE assessment_attempts SET
        status = 'completed', score_percent = ?, skill_breakdown = ?, weaknesses = ?,
        confidence_level = ?, estimation_explanation = ?, ai_mode = ?, completed_at = ?
      WHERE id = ? AND user_id = ?
    `).run(
      result.scorePercent,
      JSON.stringify(result.skillBreakdown),
      JSON.stringify(result.weaknesses),
      result.confidenceLevel,
      result.estimationExplanation,
      result.aiMode,
      now,
      attemptId,
      userId
    );

    return this.getAttemptWithAnswers(userId, attemptId).attempt;
  },

  saveSkillGapAnalysis(userId: string, analysis: SkillGapAnalysis): SkillGapAnalysis {
    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO skill_gap_analyses (
        id, user_id, role_id, strong_skills, critical_missing_skills, improving_skills,
        prerequisite_dependencies, priority_order, estimated_total_hours, summary, ai_mode, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId,
      analysis.roleId,
      JSON.stringify(analysis.strongSkills),
      JSON.stringify(analysis.criticalMissingSkills),
      JSON.stringify(analysis.improvingSkills),
      JSON.stringify(analysis.prerequisiteDependencies),
      JSON.stringify(analysis.priorityOrder),
      analysis.estimatedTotalHours,
      analysis.summary,
      analysis.aiMode,
      now
    );
    return { ...analysis, id, createdAt: now };
  },

  getLatestSkillGapAnalysis(userId: string, roleId?: string): SkillGapAnalysis | null {
    const db = getSqliteDb();
    const row = roleId
      ? (db
          .prepare('SELECT * FROM skill_gap_analyses WHERE user_id = ? AND role_id = ? ORDER BY created_at DESC LIMIT 1')
          .get(userId, roleId) as Record<string, unknown> | undefined)
      : (db
          .prepare('SELECT * FROM skill_gap_analyses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
          .get(userId) as Record<string, unknown> | undefined);
    if (!row) return null;
    const role = CAREER_MAP.get(String(row.role_id));
    return {
      id: String(row.id),
      userId: String(row.user_id),
      roleId: String(row.role_id),
      roleTitle: role?.title,
      strongSkills: parseJson(row.strong_skills, []),
      criticalMissingSkills: parseJson(row.critical_missing_skills, []),
      improvingSkills: parseJson(row.improving_skills, []),
      prerequisiteDependencies: parseJson(row.prerequisite_dependencies, []),
      priorityOrder: parseJson(row.priority_order, []),
      estimatedTotalHours: Number(row.estimated_total_hours ?? 0),
      summary: String(row.summary ?? ''),
      aiMode: (row.ai_mode as SkillGapAnalysis['aiMode']) ?? 'demo-deterministic',
      createdAt: String(row.created_at),
    };
  },

  getActiveRoadmap(userId: string): Roadmap | null {
    const db = getSqliteDb();
    const rmRow = db
      .prepare("SELECT * FROM roadmaps WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1")
      .get(userId) as Record<string, unknown> | undefined;
    if (!rmRow) return null;

    const roadmapId = String(rmRow.id);
    const phaseRows = db
      .prepare('SELECT * FROM roadmap_phases WHERE roadmap_id = ? AND user_id = ? ORDER BY phase_number ASC')
      .all(roadmapId, userId) as Array<Record<string, unknown>>;

    const taskRows = db
      .prepare('SELECT * FROM roadmap_tasks WHERE roadmap_id = ? AND user_id = ? ORDER BY order_index ASC')
      .all(roadmapId, userId) as Array<Record<string, unknown>>;

    const tasksByPhase = new Map<string, RoadmapTask[]>();
    for (const tr of taskRows) {
      const skillId = tr.skill_id ? String(tr.skill_id) : null;
      const skillMeta = skillId ? SKILL_MAP.get(skillId) : null;
      const task: RoadmapTask = {
        id: String(tr.id),
        roadmapId: String(tr.roadmap_id),
        phaseId: String(tr.phase_id),
        userId: String(tr.user_id),
        skillId,
        skillName: skillMeta?.name,
        weekNumber: Number(tr.week_number),
        dayLabel: String(tr.day_label),
        taskType: tr.task_type as RoadmapTask['taskType'],
        title: String(tr.title),
        description: String(tr.description),
        practicalExercise: String(tr.practical_exercise),
        resourceTitle: String(tr.resource_title),
        resourceUrl: String(tr.resource_url),
        estimatedMinutes: Number(tr.estimated_minutes),
        dependsOnTaskId: tr.depends_on_task_id ? String(tr.depends_on_task_id) : null,
        status: tr.status as RoadmapTask['status'],
        postponeReason: tr.postpone_reason ? String(tr.postpone_reason) : null,
        completedAt: tr.completed_at ? String(tr.completed_at) : null,
        orderIndex: Number(tr.order_index),
      };
      const arr = tasksByPhase.get(task.phaseId) ?? [];
      arr.push(task);
      tasksByPhase.set(task.phaseId, arr);
    }

    const phases: RoadmapPhase[] = phaseRows.map((pr) => ({
      id: String(pr.id),
      roadmapId: String(pr.roadmap_id),
      userId: String(pr.user_id),
      phaseNumber: Number(pr.phase_number),
      title: String(pr.title),
      weekStart: Number(pr.week_start),
      weekEnd: Number(pr.week_end),
      focusSkills: parseJson<string[]>(pr.focus_skills, []),
      objective: String(pr.objective),
      expectedOutcome: String(pr.expected_outcome),
      projectMilestone: String(pr.project_milestone),
      estimatedHours: Number(pr.estimated_hours),
      tasks: tasksByPhase.get(String(pr.id)) ?? [],
    }));

    const role = CAREER_MAP.get(String(rmRow.role_id));
    return {
      id: roadmapId,
      userId,
      roleId: String(rmRow.role_id),
      roleTitle: role?.title,
      title: String(rmRow.title),
      totalWeeks: Number(rmRow.total_weeks),
      weeklyHours: Number(rmRow.weekly_hours),
      status: rmRow.status as Roadmap['status'],
      generationMode: (rmRow.generation_mode as Roadmap['generationMode']) ?? 'demo-deterministic',
      adaptationLog: parseJson(rmRow.adaptation_log, []),
      phases,
      createdAt: String(rmRow.created_at),
      updatedAt: String(rmRow.updated_at),
    };
  },

  saveActiveRoadmap(userId: string, roadmap: Roadmap): Roadmap {
    const db = getSqliteDb();
    const now = new Date().toISOString();

    db.prepare("UPDATE roadmaps SET status = 'archived', updated_at = ? WHERE user_id = ? AND status = 'active'").run(
      now,
      userId
    );
    // If replacing an existing ID (e.g., recalculation), clean old rows cleanly
    db.prepare('DELETE FROM roadmaps WHERE id = ? AND user_id = ?').run(roadmap.id, userId);

    db.prepare(`
      INSERT INTO roadmaps (id, user_id, role_id, title, total_weeks, weekly_hours, status, generation_mode, adaptation_log, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(
      roadmap.id,
      userId,
      roadmap.roleId,
      roadmap.title,
      roadmap.totalWeeks,
      roadmap.weeklyHours,
      roadmap.generationMode,
      JSON.stringify(roadmap.adaptationLog),
      roadmap.createdAt || now,
      now
    );

    const insPhase = db.prepare(`
      INSERT INTO roadmap_phases (id, roadmap_id, user_id, phase_number, title, week_start, week_end, focus_skills, objective, expected_outcome, project_milestone, estimated_hours)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insTask = db.prepare(`
      INSERT INTO roadmap_tasks (
        id, roadmap_id, phase_id, user_id, skill_id, week_number, day_label, task_type,
        title, description, practical_exercise, resource_title, resource_url,
        estimated_minutes, depends_on_task_id, status, postpone_reason, completed_at, order_index
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const ph of roadmap.phases) {
      insPhase.run(
        ph.id,
        roadmap.id,
        userId,
        ph.phaseNumber,
        ph.title,
        ph.weekStart,
        ph.weekEnd,
        JSON.stringify(ph.focusSkills),
        ph.objective,
        ph.expectedOutcome,
        ph.projectMilestone,
        ph.estimatedHours
      );

      for (const tk of ph.tasks) {
        insTask.run(
          tk.id,
          roadmap.id,
          ph.id,
          userId,
          tk.skillId,
          tk.weekNumber,
          tk.dayLabel,
          tk.taskType,
          tk.title,
          tk.description,
          tk.practicalExercise,
          tk.resourceTitle,
          tk.resourceUrl,
          tk.estimatedMinutes,
          tk.dependsOnTaskId,
          tk.status,
          tk.postponeReason,
          tk.completedAt,
          tk.orderIndex
        );
      }
    }

    return this.getActiveRoadmap(userId)!;
  },

  updateRoadmapTaskStatus(
    userId: string,
    taskId: string,
    status: RoadmapTask['status'],
    postponeReason?: string | null
  ): RoadmapTask {
    const db = getSqliteDb();
    const row = db.prepare('SELECT * FROM roadmap_tasks WHERE id = ?').get(taskId) as
      | Record<string, unknown>
      | undefined;
    if (!row) throw new NotFoundError('Roadmap task not found.');
    if (String(row.user_id) !== userId) {
      throw new ForbiddenError('Cannot update another student’s roadmap task.');
    }

    const completedAt = status === 'completed' ? new Date().toISOString() : null;
    db.prepare(`
      UPDATE roadmap_tasks SET status = ?, postpone_reason = ?, completed_at = ?
      WHERE id = ? AND user_id = ?
    `).run(status, postponeReason ?? null, completedAt, taskId, userId);

    const updated = db.prepare('SELECT * FROM roadmap_tasks WHERE id = ?').get(taskId) as Record<
      string,
      unknown
    >;
    const skillId = updated.skill_id ? String(updated.skill_id) : null;
    return {
      id: String(updated.id),
      roadmapId: String(updated.roadmap_id),
      phaseId: String(updated.phase_id),
      userId: String(updated.user_id),
      skillId,
      skillName: skillId ? SKILL_MAP.get(skillId)?.name : undefined,
      weekNumber: Number(updated.week_number),
      dayLabel: String(updated.day_label),
      taskType: updated.task_type as RoadmapTask['taskType'],
      title: String(updated.title),
      description: String(updated.description),
      practicalExercise: String(updated.practical_exercise),
      resourceTitle: String(updated.resource_title),
      resourceUrl: String(updated.resource_url),
      estimatedMinutes: Number(updated.estimated_minutes),
      dependsOnTaskId: updated.depends_on_task_id ? String(updated.depends_on_task_id) : null,
      status: updated.status as RoadmapTask['status'],
      postponeReason: updated.postpone_reason ? String(updated.postpone_reason) : null,
      completedAt: updated.completed_at ? String(updated.completed_at) : null,
      orderIndex: Number(updated.order_index),
    };
  },

  getStudentProjects(userId: string): StudentProject[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM student_projects WHERE user_id = ? ORDER BY updated_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const projectId = String(r.project_id);
      return {
        id: String(r.id),
        userId: String(r.user_id),
        projectId,
        project: PROJECT_MAP.get(projectId),
        status: r.status as StudentProject['status'],
        completedMilestoneIds: parseJson<string[]>(r.completed_milestone_ids, []),
        githubUrl: String(r.github_url ?? ''),
        liveUrl: String(r.live_url ?? ''),
        notes: String(r.notes ?? ''),
        verificationStatus: (r.verification_status as StudentProject['verificationStatus']) ?? 'unverified',
        startedAt: r.started_at ? String(r.started_at) : null,
        completedAt: r.completed_at ? String(r.completed_at) : null,
        updatedAt: String(r.updated_at),
      };
    });
  },

  upsertStudentProject(
    userId: string,
    projectId: string,
    patch: Partial<{
      status: StudentProject['status'];
      completedMilestoneIds: string[];
      githubUrl: string;
      liveUrl: string;
      notes: string;
      verificationStatus: StudentProject['verificationStatus'];
    }>
  ): StudentProject {
    const db = getSqliteDb();
    if (!PROJECT_MAP.has(projectId)) throw new NotFoundError('Catalog project not found.');

    const existing = db
      .prepare('SELECT * FROM student_projects WHERE user_id = ? AND project_id = ?')
      .get(userId, projectId) as Record<string, unknown> | undefined;

    const now = new Date().toISOString();
    if (existing) {
      const nextStatus = patch.status ?? (existing.status as StudentProject['status']);
      const startedAt = existing.started_at
        ? String(existing.started_at)
        : nextStatus === 'in_progress' || nextStatus === 'completed'
          ? now
          : null;
      const completedAt = nextStatus === 'completed' ? String(existing.completed_at || now) : null;

      db.prepare(`
        UPDATE student_projects SET
          status = ?, completed_milestone_ids = ?, github_url = ?, live_url = ?,
          notes = ?, verification_status = ?, started_at = ?, completed_at = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).run(
        nextStatus,
        JSON.stringify(
          patch.completedMilestoneIds ?? parseJson<string[]>(existing.completed_milestone_ids, [])
        ),
        patch.githubUrl ?? String(existing.github_url ?? ''),
        patch.liveUrl ?? String(existing.live_url ?? ''),
        patch.notes ?? String(existing.notes ?? ''),
        patch.verificationStatus ?? String(existing.verification_status ?? 'unverified'),
        startedAt,
        completedAt,
        now,
        String(existing.id),
        userId
      );
    } else {
      const status = patch.status ?? 'saved';
      db.prepare(`
        INSERT INTO student_projects (
          id, user_id, project_id, status, completed_milestone_ids, github_url, live_url,
          notes, verification_status, started_at, completed_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        userId,
        projectId,
        status,
        JSON.stringify(patch.completedMilestoneIds ?? []),
        patch.githubUrl ?? '',
        patch.liveUrl ?? '',
        patch.notes ?? '',
        patch.verificationStatus ?? (patch.githubUrl ? 'self_submitted' : 'unverified'),
        status === 'in_progress' || status === 'completed' ? now : null,
        status === 'completed' ? now : null,
        now
      );
    }

    return this.getStudentProjects(userId).find((sp) => sp.projectId === projectId)!;
  },

  getPortfolioEvidence(userId: string): PortfolioEvidence[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM portfolio_evidence WHERE user_id = ? ORDER BY submitted_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const skillId = String(r.skill_id);
      const projectId = r.project_id ? String(r.project_id) : null;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        skillId,
        skillName: SKILL_MAP.get(skillId)?.name,
        projectId,
        projectTitle: projectId ? PROJECT_MAP.get(projectId)?.title ?? null : null,
        evidenceType: r.evidence_type as PortfolioEvidence['evidenceType'],
        title: String(r.title),
        description: String(r.description ?? ''),
        externalUrl: String(r.external_url ?? ''),
        filePath: String(r.file_path ?? ''),
        verificationStatus: r.verification_status as PortfolioEvidence['verificationStatus'],
        verificationDetails: parseJson<Record<string, unknown>>(r.verification_details, {}),
        submittedAt: String(r.submitted_at),
      };
    });
  },

  addPortfolioEvidence(
    userId: string,
    input: Omit<PortfolioEvidence, 'id' | 'userId' | 'submittedAt' | 'skillName' | 'projectTitle'>
  ): PortfolioEvidence {
    const db = getSqliteDb();
    if (!SKILL_MAP.has(input.skillId)) throw new ValidationError('Invalid skillId for portfolio evidence.');
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO portfolio_evidence (
        id, user_id, skill_id, project_id, evidence_type, title, description,
        external_url, file_path, verification_status, verification_details, submitted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId,
      input.skillId,
      input.projectId,
      input.evidenceType,
      input.title,
      input.description,
      input.externalUrl,
      input.filePath,
      input.verificationStatus,
      JSON.stringify(input.verificationDetails ?? {}),
      now
    );

    return this.getPortfolioEvidence(userId).find((e) => e.id === id)!;
  },

  deletePortfolioEvidence(userId: string, evidenceId: string): void {
    const db = getSqliteDb();
    const row = db.prepare('SELECT user_id FROM portfolio_evidence WHERE id = ?').get(evidenceId) as
      | { user_id?: string }
      | undefined;
    if (!row) throw new NotFoundError('Evidence item not found.');
    if (row.user_id !== userId) {
      throw new ForbiddenError('Cannot delete another student’s portfolio evidence.');
    }
    db.prepare('DELETE FROM portfolio_evidence WHERE id = ? AND user_id = ?').run(evidenceId, userId);
  },

  getReadinessSnapshots(userId: string): ReadinessSnapshot[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM readiness_snapshots WHERE user_id = ? ORDER BY created_at ASC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const roleId = r.role_id ? String(r.role_id) : null;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        roleId,
        roleTitle: roleId ? CAREER_MAP.get(roleId)?.title : 'General Track',
        overallScore: Number(r.overall_score),
        skillCoverageScore: Number(r.skill_coverage_score),
        assessmentScore: Number(r.assessment_score),
        projectScore: Number(r.project_score),
        evidenceScore: Number(r.evidence_score),
        roadmapScore: Number(r.roadmap_score),
        weightsUsed: parseJson<ReadinessWeights>(r.weights_used, DEFAULT_READINESS_WEIGHTS),
        remainingGaps: parseJson<string[]>(r.remaining_gaps, []),
        notes: String(r.notes ?? ''),
        createdAt: String(r.created_at),
      };
    });
  },

  saveReadinessSnapshot(userId: string, snap: ReadinessSnapshot): ReadinessSnapshot {
    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO readiness_snapshots (
        id, user_id, role_id, overall_score, skill_coverage_score, assessment_score,
        project_score, evidence_score, roadmap_score, weights_used, remaining_gaps, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId,
      snap.roleId,
      snap.overallScore,
      snap.skillCoverageScore,
      snap.assessmentScore,
      snap.projectScore,
      snap.evidenceScore,
      snap.roadmapScore,
      JSON.stringify(snap.weightsUsed),
      JSON.stringify(snap.remainingGaps),
      snap.notes,
      now
    );
    return { ...snap, id, createdAt: now };
  },

  listAiConversations(userId: string): AiConversation[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC')
      .all(userId) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      roleId: r.role_id ? String(r.role_id) : null,
      title: String(r.title),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  },

  getAiMessages(userId: string, conversationId: string): AiMessage[] {
    const db = getSqliteDb();
    const conv = db.prepare('SELECT user_id FROM ai_conversations WHERE id = ?').get(conversationId) as
      | { user_id?: string }
      | undefined;
    if (!conv) throw new NotFoundError('Conversation not found.');
    if (conv.user_id !== userId) {
      throw new ForbiddenError('Cannot access another student’s AI mentor conversation.');
    }

    const rows = db
      .prepare('SELECT * FROM ai_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC')
      .all(conversationId, userId) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      conversationId: String(r.conversation_id),
      userId: String(r.user_id),
      role: r.role as AiMessage['role'],
      content: String(r.content),
      metadata: parseJson(r.metadata, {}),
      createdAt: String(r.created_at),
    }));
  },

  appendMentorMessages(params: {
    userId: string;
    conversationId: string | null;
    roleId: string | null;
    userContent: string;
    assistantContent: string;
    assistantMetadata: AiMessage['metadata'];
  }): { conversation: AiConversation; userMessage: AiMessage; assistantMessage: AiMessage } {
    const db = getSqliteDb();
    const now = new Date().toISOString();
    let convId = params.conversationId;

    if (convId) {
      const conv = db.prepare('SELECT * FROM ai_conversations WHERE id = ?').get(convId) as
        | Record<string, unknown>
        | undefined;
      if (!conv) throw new NotFoundError('Conversation not found.');
      if (String(conv.user_id) !== params.userId) {
        throw new ForbiddenError('Cannot post to another student’s AI conversation.');
      }
      db.prepare('UPDATE ai_conversations SET updated_at = ? WHERE id = ?').run(now, convId);
    } else {
      convId = crypto.randomUUID();
      const title =
        params.userContent.length > 48
          ? `${params.userContent.slice(0, 48).trim()}…`
          : params.userContent.trim();
      db.prepare(`
        INSERT INTO ai_conversations (id, user_id, role_id, title, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(convId, params.userId, params.roleId, title || 'Career Mentor Session', now, now);
    }

    const uId = crypto.randomUUID();
    const aId = crypto.randomUUID();
    const aTime = new Date(Date.now() + 5).toISOString();

    db.prepare(`
      INSERT INTO ai_messages (id, conversation_id, user_id, role, content, metadata, created_at)
      VALUES (?, ?, ?, 'user', ?, '{}', ?)
    `).run(uId, convId, params.userId, params.userContent, now);

    db.prepare(`
      INSERT INTO ai_messages (id, conversation_id, user_id, role, content, metadata, created_at)
      VALUES (?, ?, ?, 'assistant', ?, ?, ?)
    `).run(
      aId,
      convId,
      params.userId,
      params.assistantContent,
      JSON.stringify(params.assistantMetadata ?? {}),
      aTime
    );

    const convRow = db.prepare('SELECT * FROM ai_conversations WHERE id = ?').get(convId) as Record<
      string,
      unknown
    >;

    return {
      conversation: {
        id: String(convRow.id),
        userId: String(convRow.user_id),
        roleId: convRow.role_id ? String(convRow.role_id) : null,
        title: String(convRow.title),
        createdAt: String(convRow.created_at),
        updatedAt: String(convRow.updated_at),
      },
      userMessage: {
        id: uId,
        conversationId: convId,
        userId: params.userId,
        role: 'user',
        content: params.userContent,
        metadata: {},
        createdAt: now,
      },
      assistantMessage: {
        id: aId,
        conversationId: convId,
        userId: params.userId,
        role: 'assistant',
        content: params.assistantContent,
        metadata: params.assistantMetadata,
        createdAt: aTime,
      },
    };
  },

  getWeeklyReviews(userId: string): WeeklyReview[] {
    const db = getSqliteDb();
    const rows = db
      .prepare('SELECT * FROM weekly_reviews WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      const roleId = r.role_id ? String(r.role_id) : null;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        roleId,
        roleTitle: roleId ? CAREER_MAP.get(roleId)?.title : 'Career Track',
        weekLabel: String(r.week_label),
        tasksCompletedCount: Number(r.tasks_completed_count),
        tasksPostponedCount: Number(r.tasks_postponed_count),
        hoursLogged: Number(r.hours_logged),
        skillsImproved: parseJson<string[]>(r.skills_improved, []),
        projectsProgressed: parseJson<string[]>(r.projects_progressed, []),
        nextWeekPriorities: parseJson<string[]>(r.next_week_priorities, []),
        summary: String(r.summary),
        aiMode: (r.ai_mode as WeeklyReview['aiMode']) ?? 'demo-deterministic',
        createdAt: String(r.created_at),
      };
    });
  },

  saveWeeklyReview(userId: string, review: WeeklyReview): WeeklyReview {
    const db = getSqliteDb();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO weekly_reviews (
        id, user_id, role_id, week_label, tasks_completed_count, tasks_postponed_count,
        hours_logged, skills_improved, projects_progressed, next_week_priorities, summary, ai_mode, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      userId,
      review.roleId,
      review.weekLabel,
      review.tasksCompletedCount,
      review.tasksPostponedCount,
      review.hoursLogged,
      JSON.stringify(review.skillsImproved),
      JSON.stringify(review.projectsProgressed),
      JSON.stringify(review.nextWeekPriorities),
      review.summary,
      review.aiMode,
      now
    );
    return { ...review, id, createdAt: now };
  },
};
