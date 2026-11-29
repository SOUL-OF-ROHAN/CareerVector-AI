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
  RoadmapTask,
  SkillGapAnalysis,
  StudentProject,
  StudentSkill,
  WeeklyReview,
} from '@/types/domain';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { ForbiddenError, NotFoundError, ValidationError } from './errors';
import { SKILL_MAP } from '@/lib/catalog/skills';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { PROJECT_MAP } from '@/lib/catalog/projects';
import { ASSESSMENT_BY_ID } from '@/lib/catalog/assessments';
import { DEFAULT_READINESS_WEIGHTS } from '@/lib/engines/readiness';

function mapProfile(row: Record<string, unknown>): Profile {
  const dna = (row.career_dna_summary as CareerDnaSummary | Record<string, never>) ?? {};
  const weights = (row.readiness_weights as ReadinessWeights) ?? DEFAULT_READINESS_WEIGHTS;
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name ?? 'Student'),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    targetRoleId: row.target_role_id ? String(row.target_role_id) : null,
    experienceLevel: (row.experience_level as ProficiencyLevel) ?? 'Beginner',
    preferredIndustries: (row.preferred_industries as string[]) ?? [],
    weeklyHours: Number(row.weekly_hours ?? 10),
    targetTimelineWeeks: Number(row.target_timeline_weeks ?? 12),
    learningPreferences: (row.learning_preferences as LearningPreference[]) ?? [
      'Practical labs',
      'Project-based learning',
    ],
    onboardingCompleted: Boolean(row.onboarding_completed),
    onboardingStep: Number(row.onboarding_step ?? 1),
    careerDnaSummary:
      'archetypeTitle' in dna ? (dna as CareerDnaSummary) : null,
    readinessWeights: {
      skillCoverage: weights.skillCoverage ?? 30,
      assessmentPerformance: weights.assessmentPerformance ?? 25,
      projectCompletion: weights.projectCompletion ?? 20,
      evidenceQuality: weights.evidenceQuality ?? 15,
      roadmapCompletion: weights.roadmapCompletion ?? 10,
    },
    isDemoAccount: Boolean(row.is_demo_account),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export const supabaseRepo = {
  async registerUser(email: string, password: string, fullName: string): Promise<{ id: string; email: string }> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error || !data.user) {
      throw new ValidationError(error?.message ?? 'Could not register student account.');
    }
    return { id: data.user.id, email: data.user.email ?? email };
  },

  async authenticateUser(email: string, password: string): Promise<{ id: string; email: string }> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      throw new ValidationError(error?.message ?? 'Invalid email or password.');
    }
    return { id: data.user.id, email: data.user.email ?? email };
  },

  async getProfile(userId: string): Promise<Profile | null> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    return data ? mapProfile(data as Record<string, unknown>) : null;
  },

  async updateProfile(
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
  ): Promise<Profile> {
    const supabase = await createSupabaseServerClient();
    const payload: Record<string, unknown> = {};
    if (patch.fullName !== undefined) payload.full_name = patch.fullName;
    if (patch.targetRoleId !== undefined) payload.target_role_id = patch.targetRoleId;
    if (patch.experienceLevel !== undefined) payload.experience_level = patch.experienceLevel;
    if (patch.preferredIndustries !== undefined) payload.preferred_industries = patch.preferredIndustries;
    if (patch.weeklyHours !== undefined) payload.weekly_hours = patch.weeklyHours;
    if (patch.targetTimelineWeeks !== undefined) payload.target_timeline_weeks = patch.targetTimelineWeeks;
    if (patch.learningPreferences !== undefined) payload.learning_preferences = patch.learningPreferences;
    if (patch.onboardingCompleted !== undefined) payload.onboarding_completed = patch.onboardingCompleted;
    if (patch.onboardingStep !== undefined) payload.onboarding_step = patch.onboardingStep;
    if (patch.careerDnaSummary !== undefined) payload.career_dna_summary = patch.careerDnaSummary ?? {};
    if (patch.readinessWeights !== undefined) payload.readiness_weights = patch.readinessWeights;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error || !data) throw new NotFoundError(error?.message ?? 'Profile not found.');
    return mapProfile(data as Record<string, unknown>);
  },

  async getEducation(userId: string): Promise<Education | null> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from('education').select('*').eq('user_id', userId).maybeSingle();
    if (!data) return null;
    return {
      id: String(data.id),
      userId: String(data.user_id),
      institution: String(data.institution ?? ''),
      educationLevel: String(data.education_level ?? 'Undergraduate'),
      degree: String(data.degree ?? 'B.Tech'),
      branch: String(data.branch ?? 'Computer Science'),
      currentYear: String(data.current_year ?? 'Second Year'),
      graduationYear: Number(data.graduation_year ?? 2028),
      cgpa: data.cgpa !== null && data.cgpa !== undefined ? Number(data.cgpa) : null,
      achievements: String(data.achievements ?? ''),
    };
  },

  async upsertEducation(userId: string, edu: Omit<Education, 'id' | 'userId'>): Promise<Education> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('education')
      .upsert(
        {
          user_id: userId,
          institution: edu.institution,
          education_level: edu.educationLevel,
          degree: edu.degree,
          branch: edu.branch,
          current_year: edu.currentYear,
          graduation_year: edu.graduationYear,
          cgpa: edu.cgpa,
          achievements: edu.achievements,
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Could not save education.');
    return {
      id: String(data.id),
      userId,
      ...edu,
    };
  },

  async getStudentSkills(userId: string): Promise<StudentSkill[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('student_skills')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    return (data ?? []).map((row) => {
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
        verifiedProficiency: row.verified_proficiency ? (row.verified_proficiency as ProficiencyLevel) : null,
        evidenceSource: row.evidence_source as StudentSkill['evidenceSource'],
        confidenceScore: Number(row.confidence_score ?? 35),
        lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
      };
    });
  },

  async replaceStudentSkills(
    userId: string,
    items: Array<{
      skillId: string;
      selfProficiency: ProficiencyLevel;
      evidenceSource: StudentSkill['evidenceSource'];
    }>
  ): Promise<StudentSkill[]> {
    const supabase = await createSupabaseServerClient();
    const existing = new Map((await this.getStudentSkills(userId)).map((s) => [s.skillId, s]));
    await supabase.from('student_skills').delete().eq('user_id', userId);
    const rows = items
      .filter((i) => SKILL_MAP.has(i.skillId))
      .map((i) => {
        const prev = existing.get(i.skillId);
        const baseConf =
          i.evidenceSource === 'Assessment'
            ? 80
            : i.evidenceSource === 'Internship'
              ? 72
              : i.evidenceSource === 'Practical project'
                ? 65
                : 45;
        return {
          user_id: userId,
          skill_id: i.skillId,
          self_proficiency: i.selfProficiency,
          verified_proficiency: prev?.verifiedProficiency ?? null,
          evidence_source: i.evidenceSource,
          confidence_score: prev?.verifiedProficiency ? Math.max(prev.confidenceScore, baseConf) : baseConf,
          last_verified_at: prev?.lastVerifiedAt ?? null,
        };
      });
    if (rows.length > 0) {
      await supabase.from('student_skills').insert(rows);
    }
    return this.getStudentSkills(userId);
  },

  async upsertVerifiedSkill(
    userId: string,
    skillId: string,
    verifiedProficiency: ProficiencyLevel,
    confidenceScore: number
  ): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const now = new Date().toISOString();
    await supabase.from('student_skills').upsert(
      {
        user_id: userId,
        skill_id: skillId,
        self_proficiency: verifiedProficiency,
        verified_proficiency: verifiedProficiency,
        evidence_source: 'Assessment',
        confidence_score: confidenceScore,
        last_verified_at: now,
      },
      { onConflict: 'user_id,skill_id' }
    );
  },

  async getInterests(userId: string): Promise<CareerInterest[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('career_interests')
      .select('*')
      .eq('user_id', userId)
      .order('affinity_score', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      domain: String(r.domain),
      affinityScore: Number(r.affinity_score ?? 80),
    }));
  },

  async replaceInterests(
    userId: string,
    domains: Array<{ domain: string; affinityScore: number }>
  ): Promise<CareerInterest[]> {
    const supabase = await createSupabaseServerClient();
    await supabase.from('career_interests').delete().eq('user_id', userId);
    if (domains.length > 0) {
      await supabase.from('career_interests').insert(
        domains.map((d) => ({
          user_id: userId,
          domain: d.domain,
          affinity_score: d.affinityScore,
        }))
      );
    }
    return this.getInterests(userId);
  },

  async saveCareerMatches(userId: string, matches: CareerMatch[]): Promise<void> {
    const supabase = await createSupabaseServerClient();
    await supabase.from('career_matches').delete().eq('user_id', userId);
    if (matches.length === 0) return;
    await supabase.from('career_matches').insert(
      matches.map((m) => ({
        user_id: userId,
        role_id: m.roleId,
        match_score: m.matchScore,
        score_breakdown: m.scoreBreakdown,
        why_matches: m.whyMatches,
        matching_strengths: m.matchingStrengths,
        missing_skills: m.missingSkills,
        potential_challenges: m.potentialChallenges,
        suggested_first_action: m.suggestedFirstAction,
        ai_mode: m.aiMode,
        computed_at: m.computedAt,
      }))
    );
  },

  async getCareerMatches(userId: string): Promise<CareerMatch[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('career_matches')
      .select('*')
      .eq('user_id', userId)
      .order('match_score', { ascending: false });
    return (data ?? []).map((r) => {
      const role = CAREER_MAP.get(String(r.role_id));
      return {
        id: String(r.id),
        userId: String(r.user_id),
        roleId: String(r.role_id),
        roleTitle: role?.title ?? 'Technology Role',
        roleSlug: role?.slug ?? '',
        domain: role?.domain ?? 'Technology',
        matchScore: Number(r.match_score),
        scoreBreakdown: r.score_breakdown as CareerMatch['scoreBreakdown'],
        whyMatches: String(r.why_matches ?? ''),
        matchingStrengths: (r.matching_strengths as string[]) ?? [],
        missingSkills: (r.missing_skills as string[]) ?? [],
        potentialChallenges: (r.potential_challenges as string[]) ?? [],
        suggestedFirstAction: String(r.suggested_first_action ?? ''),
        aiMode: (r.ai_mode as CareerMatch['aiMode']) ?? 'demo-deterministic',
        computedAt: String(r.computed_at),
      };
    });
  },

  async getAssessmentAttempts(userId: string): Promise<AssessmentAttempt[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('assessment_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      assessmentId: String(r.assessment_id),
      assessmentTitle: ASSESSMENT_BY_ID.get(String(r.assessment_id))?.title,
      roleId: String(r.role_id),
      roleTitle: CAREER_MAP.get(String(r.role_id))?.title,
      status: r.status as AssessmentAttempt['status'],
      scorePercent: Number(r.score_percent ?? 0),
      skillBreakdown: (r.skill_breakdown as AssessmentAttempt['skillBreakdown']) ?? [],
      weaknesses: (r.weaknesses as string[]) ?? [],
      confidenceLevel: (r.confidence_level as AssessmentAttempt['confidenceLevel']) ?? 'Low',
      estimationExplanation: String(r.estimation_explanation ?? ''),
      aiMode: (r.ai_mode as AssessmentAttempt['aiMode']) ?? 'demo-deterministic',
      startedAt: String(r.started_at),
      completedAt: r.completed_at ? String(r.completed_at) : null,
    }));
  },

  async getAttemptWithAnswers(
    userId: string,
    attemptId: string
  ): Promise<{ attempt: AssessmentAttempt; answers: AssessmentAnswerRecord[] }> {
    const supabase = await createSupabaseServerClient();
    const { data: r } = await supabase
      .from('assessment_attempts')
      .select('*')
      .eq('id', attemptId)
      .maybeSingle();
    if (!r) throw new NotFoundError('Assessment attempt not found.');
    if (String(r.user_id) !== userId) throw new ForbiddenError('Unauthorized attempt access.');

    const { data: ans } = await supabase
      .from('assessment_answers')
      .select('*')
      .eq('attempt_id', attemptId)
      .eq('user_id', userId);

    const attempt: AssessmentAttempt = {
      id: String(r.id),
      userId: String(r.user_id),
      assessmentId: String(r.assessment_id),
      assessmentTitle: ASSESSMENT_BY_ID.get(String(r.assessment_id))?.title,
      roleId: String(r.role_id),
      roleTitle: CAREER_MAP.get(String(r.role_id))?.title,
      status: r.status as AssessmentAttempt['status'],
      scorePercent: Number(r.score_percent ?? 0),
      skillBreakdown: (r.skill_breakdown as AssessmentAttempt['skillBreakdown']) ?? [],
      weaknesses: (r.weaknesses as string[]) ?? [],
      confidenceLevel: (r.confidence_level as AssessmentAttempt['confidenceLevel']) ?? 'Low',
      estimationExplanation: String(r.estimation_explanation ?? ''),
      aiMode: (r.ai_mode as AssessmentAttempt['aiMode']) ?? 'demo-deterministic',
      startedAt: String(r.started_at),
      completedAt: r.completed_at ? String(r.completed_at) : null,
    };

    const answers: AssessmentAnswerRecord[] = (ans ?? []).map((a) => ({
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

  async createAssessmentAttempt(userId: string, assessmentId: string, roleId: string): Promise<AssessmentAttempt> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('assessment_attempts')
      .insert({
        user_id: userId,
        assessment_id: assessmentId,
        role_id: roleId,
        status: 'in_progress',
      })
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Could not start assessment.');
    return (await this.getAttemptWithAnswers(userId, String(data.id))).attempt;
  },

  async saveAttemptResult(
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
  ): Promise<AssessmentAttempt> {
    const supabase = await createSupabaseServerClient();
    await supabase.from('assessment_answers').delete().eq('attempt_id', attemptId).eq('user_id', userId);
    if (result.answers.length > 0) {
      await supabase.from('assessment_answers').insert(
        result.answers.map((a) => ({
          attempt_id: attemptId,
          user_id: userId,
          question_id: a.questionId,
          skill_id: a.skillId,
          user_answer: a.userAnswer,
          is_correct: a.isCorrect,
          points_earned: a.pointsEarned,
          max_points: a.maxPoints,
          feedback: a.feedback,
        }))
      );
    }

    await supabase
      .from('assessment_attempts')
      .update({
        status: 'completed',
        score_percent: result.scorePercent,
        skill_breakdown: result.skillBreakdown,
        weaknesses: result.weaknesses,
        confidence_level: result.confidenceLevel,
        estimation_explanation: result.estimationExplanation,
        ai_mode: result.aiMode,
        completed_at: new Date().toISOString(),
      })
      .eq('id', attemptId)
      .eq('user_id', userId);

    return (await this.getAttemptWithAnswers(userId, attemptId)).attempt;
  },

  async saveSkillGapAnalysis(userId: string, analysis: SkillGapAnalysis): Promise<SkillGapAnalysis> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('skill_gap_analyses')
      .insert({
        user_id: userId,
        role_id: analysis.roleId,
        strong_skills: analysis.strongSkills,
        critical_missing_skills: analysis.criticalMissingSkills,
        improving_skills: analysis.improvingSkills,
        prerequisite_dependencies: analysis.prerequisiteDependencies,
        priority_order: analysis.priorityOrder,
        estimated_total_hours: analysis.estimatedTotalHours,
        summary: analysis.summary,
        ai_mode: analysis.aiMode,
      })
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Failed to save skill gap analysis.');
    return { ...analysis, id: String(data.id), createdAt: String(data.created_at) };
  },

  async getLatestSkillGapAnalysis(userId: string, roleId?: string): Promise<SkillGapAnalysis | null> {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from('skill_gap_analyses').select('*').eq('user_id', userId);
    if (roleId) query = query.eq('role_id', roleId);
    const { data } = await query.order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!data) return null;
    return {
      id: String(data.id),
      userId: String(data.user_id),
      roleId: String(data.role_id),
      roleTitle: CAREER_MAP.get(String(data.role_id))?.title,
      strongSkills: (data.strong_skills as SkillGapAnalysis['strongSkills']) ?? [],
      criticalMissingSkills: (data.critical_missing_skills as SkillGapAnalysis['criticalMissingSkills']) ?? [],
      improvingSkills: (data.improving_skills as SkillGapAnalysis['improvingSkills']) ?? [],
      prerequisiteDependencies: (data.prerequisite_dependencies as SkillGapAnalysis['prerequisiteDependencies']) ?? [],
      priorityOrder: (data.priority_order as string[]) ?? [],
      estimatedTotalHours: Number(data.estimated_total_hours ?? 0),
      summary: String(data.summary ?? ''),
      aiMode: (data.ai_mode as SkillGapAnalysis['aiMode']) ?? 'demo-deterministic',
      createdAt: String(data.created_at),
    };
  },

  async getActiveRoadmap(userId: string): Promise<Roadmap | null> {
    const supabase = await createSupabaseServerClient();
    const { data: rm } = await supabase
      .from('roadmaps')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!rm) return null;

    const { data: phases } = await supabase
      .from('roadmap_phases')
      .select('*')
      .eq('roadmap_id', rm.id)
      .eq('user_id', userId)
      .order('phase_number', { ascending: true });

    const { data: tasks } = await supabase
      .from('roadmap_tasks')
      .select('*')
      .eq('roadmap_id', rm.id)
      .eq('user_id', userId)
      .order('order_index', { ascending: true });

    const tasksByPhase = new Map<string, RoadmapTask[]>();
    for (const tr of tasks ?? []) {
      const skillId = tr.skill_id ? String(tr.skill_id) : null;
      const item: RoadmapTask = {
        id: String(tr.id),
        roadmapId: String(tr.roadmap_id),
        phaseId: String(tr.phase_id),
        userId: String(tr.user_id),
        skillId,
        skillName: skillId ? SKILL_MAP.get(skillId)?.name : undefined,
        weekNumber: Number(tr.week_number),
        dayLabel: String(tr.day_label),
        taskType: tr.task_type as RoadmapTask['taskType'],
        title: String(tr.title),
        description: String(tr.description ?? ''),
        practicalExercise: String(tr.practical_exercise ?? ''),
        resourceTitle: String(tr.resource_title ?? ''),
        resourceUrl: String(tr.resource_url ?? ''),
        estimatedMinutes: Number(tr.estimated_minutes ?? 60),
        dependsOnTaskId: tr.depends_on_task_id ? String(tr.depends_on_task_id) : null,
        status: tr.status as RoadmapTask['status'],
        postponeReason: tr.postpone_reason ? String(tr.postpone_reason) : null,
        completedAt: tr.completed_at ? String(tr.completed_at) : null,
        orderIndex: Number(tr.order_index),
      };
      const arr = tasksByPhase.get(item.phaseId) ?? [];
      arr.push(item);
      tasksByPhase.set(item.phaseId, arr);
    }

    return {
      id: String(rm.id),
      userId,
      roleId: String(rm.role_id),
      roleTitle: CAREER_MAP.get(String(rm.role_id))?.title,
      title: String(rm.title),
      totalWeeks: Number(rm.total_weeks),
      weeklyHours: Number(rm.weekly_hours),
      status: rm.status as Roadmap['status'],
      generationMode: (rm.generation_mode as Roadmap['generationMode']) ?? 'demo-deterministic',
      adaptationLog: (rm.adaptation_log as Roadmap['adaptationLog']) ?? [],
      phases: (phases ?? []).map((p) => ({
        id: String(p.id),
        roadmapId: String(p.roadmap_id),
        userId,
        phaseNumber: Number(p.phase_number),
        title: String(p.title),
        weekStart: Number(p.week_start),
        weekEnd: Number(p.week_end),
        focusSkills: (p.focus_skills as string[]) ?? [],
        objective: String(p.objective ?? ''),
        expectedOutcome: String(p.expected_outcome ?? ''),
        projectMilestone: String(p.project_milestone ?? ''),
        estimatedHours: Number(p.estimated_hours ?? 10),
        tasks: tasksByPhase.get(String(p.id)) ?? [],
      })),
      createdAt: String(rm.created_at),
      updatedAt: String(rm.updated_at),
    };
  },

  async saveActiveRoadmap(userId: string, roadmap: Roadmap): Promise<Roadmap> {
    const supabase = await createSupabaseServerClient();
    await supabase.from('roadmaps').update({ status: 'archived' }).eq('user_id', userId).eq('status', 'active');
    await supabase.from('roadmaps').delete().eq('id', roadmap.id).eq('user_id', userId);

    await supabase.from('roadmaps').insert({
      id: roadmap.id,
      user_id: userId,
      role_id: roadmap.roleId,
      title: roadmap.title,
      total_weeks: roadmap.totalWeeks,
      weekly_hours: roadmap.weeklyHours,
      status: 'active',
      generation_mode: roadmap.generationMode,
      adaptation_log: roadmap.adaptationLog,
    });

    if (roadmap.phases.length > 0) {
      await supabase.from('roadmap_phases').insert(
        roadmap.phases.map((p) => ({
          id: p.id,
          roadmap_id: roadmap.id,
          user_id: userId,
          phase_number: p.phaseNumber,
          title: p.title,
          week_start: p.weekStart,
          week_end: p.weekEnd,
          focus_skills: p.focusSkills,
          objective: p.objective,
          expected_outcome: p.expectedOutcome,
          project_milestone: p.projectMilestone,
          estimated_hours: p.estimatedHours,
        }))
      );
    }

    const allTasks = roadmap.phases.flatMap((p) => p.tasks);
    if (allTasks.length > 0) {
      await supabase.from('roadmap_tasks').insert(
        allTasks.map((t) => ({
          id: t.id,
          roadmap_id: roadmap.id,
          phase_id: t.phaseId,
          user_id: userId,
          skill_id: t.skillId,
          week_number: t.weekNumber,
          day_label: t.dayLabel,
          task_type: t.taskType,
          title: t.title,
          description: t.description,
          practical_exercise: t.practicalExercise,
          resource_title: t.resourceTitle,
          resource_url: t.resourceUrl,
          estimated_minutes: t.estimatedMinutes,
          depends_on_task_id: t.dependsOnTaskId,
          status: t.status,
          postpone_reason: t.postponeReason,
          completed_at: t.completedAt,
          order_index: t.orderIndex,
        }))
      );
    }

    return (await this.getActiveRoadmap(userId))!;
  },

  async updateRoadmapTaskStatus(
    userId: string,
    taskId: string,
    status: RoadmapTask['status'],
    postponeReason?: string | null
  ): Promise<RoadmapTask> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('roadmap_tasks')
      .update({
        status,
        postpone_reason: postponeReason ?? null,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
      })
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (error || !data) throw new NotFoundError('Roadmap task not found or unauthorized.');
    const skillId = data.skill_id ? String(data.skill_id) : null;
    return {
      id: String(data.id),
      roadmapId: String(data.roadmap_id),
      phaseId: String(data.phase_id),
      userId: String(data.user_id),
      skillId,
      skillName: skillId ? SKILL_MAP.get(skillId)?.name : undefined,
      weekNumber: Number(data.week_number),
      dayLabel: String(data.day_label),
      taskType: data.task_type as RoadmapTask['taskType'],
      title: String(data.title),
      description: String(data.description ?? ''),
      practicalExercise: String(data.practical_exercise ?? ''),
      resourceTitle: String(data.resource_title ?? ''),
      resourceUrl: String(data.resource_url ?? ''),
      estimatedMinutes: Number(data.estimated_minutes ?? 60),
      dependsOnTaskId: data.depends_on_task_id ? String(data.depends_on_task_id) : null,
      status: data.status as RoadmapTask['status'],
      postponeReason: data.postpone_reason ? String(data.postpone_reason) : null,
      completedAt: data.completed_at ? String(data.completed_at) : null,
      orderIndex: Number(data.order_index),
    };
  },

  async getStudentProjects(userId: string): Promise<StudentProject[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('student_projects')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      projectId: String(r.project_id),
      project: PROJECT_MAP.get(String(r.project_id)),
      status: r.status as StudentProject['status'],
      completedMilestoneIds: (r.completed_milestone_ids as string[]) ?? [],
      githubUrl: String(r.github_url ?? ''),
      liveUrl: String(r.live_url ?? ''),
      notes: String(r.notes ?? ''),
      verificationStatus: (r.verification_status as StudentProject['verificationStatus']) ?? 'unverified',
      startedAt: r.started_at ? String(r.started_at) : null,
      completedAt: r.completed_at ? String(r.completed_at) : null,
      updatedAt: String(r.updated_at),
    }));
  },

  async upsertStudentProject(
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
  ): Promise<StudentProject> {
    const supabase = await createSupabaseServerClient();
    if (!PROJECT_MAP.has(projectId)) throw new NotFoundError('Catalog project not found.');
    const existing = (await this.getStudentProjects(userId)).find((p) => p.projectId === projectId);
    const now = new Date().toISOString();
    const status = patch.status ?? existing?.status ?? 'saved';
    await supabase.from('student_projects').upsert(
      {
        user_id: userId,
        project_id: projectId,
        status,
        completed_milestone_ids: patch.completedMilestoneIds ?? existing?.completedMilestoneIds ?? [],
        github_url: patch.githubUrl ?? existing?.githubUrl ?? '',
        live_url: patch.liveUrl ?? existing?.liveUrl ?? '',
        notes: patch.notes ?? existing?.notes ?? '',
        verification_status: patch.verificationStatus ?? existing?.verificationStatus ?? 'unverified',
        started_at: existing?.startedAt ?? (status !== 'saved' ? now : null),
        completed_at: status === 'completed' ? existing?.completedAt ?? now : null,
      },
      { onConflict: 'user_id,project_id' }
    );
    return (await this.getStudentProjects(userId)).find((p) => p.projectId === projectId)!;
  },

  async getPortfolioEvidence(userId: string): Promise<PortfolioEvidence[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('portfolio_evidence')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      skillId: String(r.skill_id),
      skillName: SKILL_MAP.get(String(r.skill_id))?.name,
      projectId: r.project_id ? String(r.project_id) : null,
      projectTitle: r.project_id ? PROJECT_MAP.get(String(r.project_id))?.title ?? null : null,
      evidenceType: r.evidence_type as PortfolioEvidence['evidenceType'],
      title: String(r.title),
      description: String(r.description ?? ''),
      externalUrl: String(r.external_url ?? ''),
      filePath: String(r.file_path ?? ''),
      verificationStatus: r.verification_status as PortfolioEvidence['verificationStatus'],
      verificationDetails: (r.verification_details as Record<string, unknown>) ?? {},
      submittedAt: String(r.submitted_at),
    }));
  },

  async addPortfolioEvidence(
    userId: string,
    input: Omit<PortfolioEvidence, 'id' | 'userId' | 'submittedAt' | 'skillName' | 'projectTitle'>
  ): Promise<PortfolioEvidence> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('portfolio_evidence')
      .insert({
        user_id: userId,
        skill_id: input.skillId,
        project_id: input.projectId,
        evidence_type: input.evidenceType,
        title: input.title,
        description: input.description,
        external_url: input.externalUrl,
        file_path: input.filePath,
        verification_status: input.verificationStatus,
        verification_details: input.verificationDetails,
      })
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Failed to add portfolio evidence.');
    return (await this.getPortfolioEvidence(userId)).find((e) => e.id === String(data.id))!;
  },

  async deletePortfolioEvidence(userId: string, evidenceId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('portfolio_evidence')
      .delete()
      .eq('id', evidenceId)
      .eq('user_id', userId);
    if (error) throw new NotFoundError('Evidence not found or unauthorized.');
  },

  async getReadinessSnapshots(userId: string): Promise<ReadinessSnapshot[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('readiness_snapshots')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      roleId: r.role_id ? String(r.role_id) : null,
      roleTitle: r.role_id ? CAREER_MAP.get(String(r.role_id))?.title : 'General Track',
      overallScore: Number(r.overall_score),
      skillCoverageScore: Number(r.skill_coverage_score),
      assessmentScore: Number(r.assessment_score),
      projectScore: Number(r.project_score),
      evidenceScore: Number(r.evidence_score),
      roadmapScore: Number(r.roadmap_score),
      weightsUsed: (r.weights_used as ReadinessWeights) ?? DEFAULT_READINESS_WEIGHTS,
      remainingGaps: (r.remaining_gaps as string[]) ?? [],
      notes: String(r.notes ?? ''),
      createdAt: String(r.created_at),
    }));
  },

  async saveReadinessSnapshot(userId: string, snap: ReadinessSnapshot): Promise<ReadinessSnapshot> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('readiness_snapshots')
      .insert({
        user_id: userId,
        role_id: snap.roleId,
        overall_score: snap.overallScore,
        skill_coverage_score: snap.skillCoverageScore,
        assessment_score: snap.assessmentScore,
        project_score: snap.projectScore,
        evidence_score: snap.evidenceScore,
        roadmap_score: snap.roadmapScore,
        weights_used: snap.weightsUsed,
        remaining_gaps: snap.remainingGaps,
        notes: snap.notes,
      })
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Failed to save readiness snapshot.');
    return { ...snap, id: String(data.id), createdAt: String(data.created_at) };
  },

  async listAiConversations(userId: string): Promise<AiConversation[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('ai_conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      roleId: r.role_id ? String(r.role_id) : null,
      title: String(r.title),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  },

  async getAiMessages(userId: string, conversationId: string): Promise<AiMessage[]> {
    const supabase = await createSupabaseServerClient();
    const { data: conv } = await supabase
      .from('ai_conversations')
      .select('user_id')
      .eq('id', conversationId)
      .maybeSingle();
    if (!conv) throw new NotFoundError('Conversation not found.');
    if (String(conv.user_id) !== userId) throw new ForbiddenError('Unauthorized conversation.');

    const { data } = await supabase
      .from('ai_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      conversationId: String(r.conversation_id),
      userId: String(r.user_id),
      role: r.role as AiMessage['role'],
      content: String(r.content),
      metadata: (r.metadata as AiMessage['metadata']) ?? {},
      createdAt: String(r.created_at),
    }));
  },

  async appendMentorMessages(params: {
    userId: string;
    conversationId: string | null;
    roleId: string | null;
    userContent: string;
    assistantContent: string;
    assistantMetadata: AiMessage['metadata'];
  }): Promise<{ conversation: AiConversation; userMessage: AiMessage; assistantMessage: AiMessage }> {
    const supabase = await createSupabaseServerClient();
    let convId = params.conversationId;
    if (!convId) {
      const title =
        params.userContent.length > 48
          ? `${params.userContent.slice(0, 48).trim()}…`
          : params.userContent.trim();
      const { data, error } = await supabase
        .from('ai_conversations')
        .insert({
          user_id: params.userId,
          role_id: params.roleId,
          title: title || 'Career Mentor Session',
        })
        .select('*')
        .single();
      if (error || !data) throw new ValidationError('Could not create conversation.');
      convId = String(data.id);
    }

    const uId = crypto.randomUUID();
    const aId = crypto.randomUUID();
    const now = new Date().toISOString();
    const aTime = new Date(Date.now() + 5).toISOString();

    await supabase.from('ai_messages').insert([
      {
        id: uId,
        conversation_id: convId,
        user_id: params.userId,
        role: 'user',
        content: params.userContent,
        metadata: {},
        created_at: now,
      },
      {
        id: aId,
        conversation_id: convId,
        user_id: params.userId,
        role: 'assistant',
        content: params.assistantContent,
        metadata: params.assistantMetadata,
        created_at: aTime,
      },
    ]);

    const { data: conv } = await supabase
      .from('ai_conversations')
      .update({ updated_at: aTime })
      .eq('id', convId)
      .eq('user_id', params.userId)
      .select('*')
      .single();

    return {
      conversation: {
        id: convId,
        userId: params.userId,
        roleId: conv?.role_id ? String(conv.role_id) : params.roleId,
        title: String(conv?.title ?? 'Career Mentor Session'),
        createdAt: String(conv?.created_at ?? now),
        updatedAt: aTime,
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

  async getWeeklyReviews(userId: string): Promise<WeeklyReview[]> {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('weekly_reviews')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      roleId: r.role_id ? String(r.role_id) : null,
      roleTitle: r.role_id ? CAREER_MAP.get(String(r.role_id))?.title : 'Career Track',
      weekLabel: String(r.week_label),
      tasksCompletedCount: Number(r.tasks_completed_count),
      tasksPostponedCount: Number(r.tasks_postponed_count),
      hoursLogged: Number(r.hours_logged),
      skillsImproved: (r.skills_improved as string[]) ?? [],
      projectsProgressed: (r.projects_progressed as string[]) ?? [],
      nextWeekPriorities: (r.next_week_priorities as string[]) ?? [],
      summary: String(r.summary),
      aiMode: (r.ai_mode as WeeklyReview['aiMode']) ?? 'demo-deterministic',
      createdAt: String(r.created_at),
    }));
  },

  async saveWeeklyReview(userId: string, review: WeeklyReview): Promise<WeeklyReview> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('weekly_reviews')
      .insert({
        user_id: userId,
        role_id: review.roleId,
        week_label: review.weekLabel,
        tasks_completed_count: review.tasksCompletedCount,
        tasks_postponed_count: review.tasksPostponedCount,
        hours_logged: review.hoursLogged,
        skills_improved: review.skillsImproved,
        projects_progressed: review.projectsProgressed,
        next_week_priorities: review.nextWeekPriorities,
        summary: review.summary,
        ai_mode: review.aiMode,
      })
      .select('*')
      .single();
    if (error || !data) throw new ValidationError(error?.message ?? 'Failed to save weekly review.');
    return { ...review, id: String(data.id), createdAt: String(data.created_at) };
  },
};
