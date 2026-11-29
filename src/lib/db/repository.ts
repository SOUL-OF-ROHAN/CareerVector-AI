import type {
  AiConversation,
  AiMessage,
  AssessmentAnswerRecord,
  AssessmentAttempt,
  CareerDnaSummary,
  CareerInterest,
  CareerMatch,
  Education,
  PortfolioEvidence,
  Profile,
  ProficiencyLevel,
  ReadinessSnapshot,
  Roadmap,
  RoadmapTask,
  SkillGapAnalysis,
  StudentProject,
  StudentSkill,
  StudentWorkspaceState,
  WeeklyReview,
} from '@/types/domain';
import { isSupabaseConfigured } from './env';
import { sqliteRepo } from './sqlite-repo';
import { supabaseRepo } from './supabase-repo';
import { NotFoundError } from './errors';
import { buildCareerDna } from '@/lib/engines/career-dna';
import { computeReadinessSnapshot, computeSmartNextAction } from '@/lib/engines/readiness';
import { runCareerRecommendationService, runRoadmapGenerationService, runSkillGapAnalysisService } from '@/lib/ai/services';

function activeRepo() {
  return isSupabaseConfigured() ? supabaseRepo : sqliteRepo;
}

export const repository = {
  async registerUser(email: string, password: string, fullName: string) {
    return activeRepo().registerUser(email, password, fullName);
  },

  async authenticateUser(email: string, password: string) {
    return activeRepo().authenticateUser(email, password);
  },

  async getProfile(userId: string): Promise<Profile | null> {
    return activeRepo().getProfile(userId);
  },

  async updateProfile(
    userId: string,
    patch: Parameters<typeof sqliteRepo.updateProfile>[1]
  ): Promise<Profile> {
    return activeRepo().updateProfile(userId, patch);
  },

  async getEducation(userId: string): Promise<Education | null> {
    return activeRepo().getEducation(userId);
  },

  async upsertEducation(userId: string, edu: Omit<Education, 'id' | 'userId'>): Promise<Education> {
    return activeRepo().upsertEducation(userId, edu);
  },

  async getStudentSkills(userId: string): Promise<StudentSkill[]> {
    return activeRepo().getStudentSkills(userId);
  },

  async replaceStudentSkills(
    userId: string,
    items: Array<{
      skillId: string;
      selfProficiency: ProficiencyLevel;
      evidenceSource: StudentSkill['evidenceSource'];
    }>
  ): Promise<StudentSkill[]> {
    return activeRepo().replaceStudentSkills(userId, items);
  },

  async upsertVerifiedSkill(
    userId: string,
    skillId: string,
    verifiedProficiency: ProficiencyLevel,
    confidenceScore: number
  ): Promise<void> {
    return activeRepo().upsertVerifiedSkill(userId, skillId, verifiedProficiency, confidenceScore);
  },

  async getInterests(userId: string): Promise<CareerInterest[]> {
    return activeRepo().getInterests(userId);
  },

  async replaceInterests(
    userId: string,
    domains: Array<{ domain: string; affinityScore: number }>
  ): Promise<CareerInterest[]> {
    return activeRepo().replaceInterests(userId, domains);
  },

  async saveCareerMatches(userId: string, matches: CareerMatch[]): Promise<void> {
    return activeRepo().saveCareerMatches(userId, matches);
  },

  async getCareerMatches(userId: string): Promise<CareerMatch[]> {
    return activeRepo().getCareerMatches(userId);
  },

  async getAssessmentAttempts(userId: string): Promise<AssessmentAttempt[]> {
    return activeRepo().getAssessmentAttempts(userId);
  },

  async getAttemptWithAnswers(
    userId: string,
    attemptId: string
  ): Promise<{ attempt: AssessmentAttempt; answers: AssessmentAnswerRecord[] }> {
    return activeRepo().getAttemptWithAnswers(userId, attemptId);
  },

  async createAssessmentAttempt(userId: string, assessmentId: string, roleId: string): Promise<AssessmentAttempt> {
    return activeRepo().createAssessmentAttempt(userId, assessmentId, roleId);
  },

  async saveAttemptResult(
    userId: string,
    attemptId: string,
    result: Parameters<typeof sqliteRepo.saveAttemptResult>[2]
  ): Promise<AssessmentAttempt> {
    return activeRepo().saveAttemptResult(userId, attemptId, result);
  },

  async saveSkillGapAnalysis(userId: string, analysis: SkillGapAnalysis): Promise<SkillGapAnalysis> {
    return activeRepo().saveSkillGapAnalysis(userId, analysis);
  },

  async getLatestSkillGapAnalysis(userId: string, roleId?: string): Promise<SkillGapAnalysis | null> {
    return activeRepo().getLatestSkillGapAnalysis(userId, roleId);
  },

  async getActiveRoadmap(userId: string): Promise<Roadmap | null> {
    return activeRepo().getActiveRoadmap(userId);
  },

  async saveActiveRoadmap(userId: string, roadmap: Roadmap): Promise<Roadmap> {
    return activeRepo().saveActiveRoadmap(userId, roadmap);
  },

  async updateRoadmapTaskStatus(
    userId: string,
    taskId: string,
    status: RoadmapTask['status'],
    postponeReason?: string | null
  ): Promise<RoadmapTask> {
    return activeRepo().updateRoadmapTaskStatus(userId, taskId, status, postponeReason);
  },

  async getStudentProjects(userId: string): Promise<StudentProject[]> {
    return activeRepo().getStudentProjects(userId);
  },

  async upsertStudentProject(
    userId: string,
    projectId: string,
    patch: Parameters<typeof sqliteRepo.upsertStudentProject>[2]
  ): Promise<StudentProject> {
    return activeRepo().upsertStudentProject(userId, projectId, patch);
  },

  async getPortfolioEvidence(userId: string): Promise<PortfolioEvidence[]> {
    return activeRepo().getPortfolioEvidence(userId);
  },

  async addPortfolioEvidence(
    userId: string,
    input: Omit<PortfolioEvidence, 'id' | 'userId' | 'submittedAt' | 'skillName' | 'projectTitle'>
  ): Promise<PortfolioEvidence> {
    return activeRepo().addPortfolioEvidence(userId, input);
  },

  async deletePortfolioEvidence(userId: string, evidenceId: string): Promise<void> {
    return activeRepo().deletePortfolioEvidence(userId, evidenceId);
  },

  async getReadinessSnapshots(userId: string): Promise<ReadinessSnapshot[]> {
    return activeRepo().getReadinessSnapshots(userId);
  },

  async saveReadinessSnapshot(userId: string, snap: ReadinessSnapshot): Promise<ReadinessSnapshot> {
    return activeRepo().saveReadinessSnapshot(userId, snap);
  },

  async listAiConversations(userId: string): Promise<AiConversation[]> {
    return activeRepo().listAiConversations(userId);
  },

  async getAiMessages(userId: string, conversationId: string): Promise<AiMessage[]> {
    return activeRepo().getAiMessages(userId, conversationId);
  },

  async appendMentorMessages(params: Parameters<typeof sqliteRepo.appendMentorMessages>[0]) {
    return activeRepo().appendMentorMessages(params);
  },

  async getWeeklyReviews(userId: string): Promise<WeeklyReview[]> {
    return activeRepo().getWeeklyReviews(userId);
  },

  async saveWeeklyReview(userId: string, review: WeeklyReview): Promise<WeeklyReview> {
    return activeRepo().saveWeeklyReview(userId, review);
  },

  /**
   * Recomputes Career DNA, Career Matches, Skill Gaps (if target role selected),
   * optionally generates initial Roadmap, and captures a Readiness Snapshot.
   */
  async syncIntelligencePipeline(
    userId: string,
    options?: {
      regenerateRoadmap?: boolean;
      captureSnapshot?: boolean;
      snapshotNotes?: string;
      adaptationReason?: string;
    }
  ): Promise<StudentWorkspaceState> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new NotFoundError('Student profile not found.');

    const [education, skills, interests, attempts, studentProjects, evidence] = await Promise.all([
      this.getEducation(userId),
      this.getStudentSkills(userId),
      this.getInterests(userId),
      this.getAssessmentAttempts(userId),
      this.getStudentProjects(userId),
      this.getPortfolioEvidence(userId),
    ]);

    const matchResult = await runCareerRecommendationService({
      userId,
      profile,
      education,
      skills,
      interests,
      projects: studentProjects,
    });
    await this.saveCareerMatches(userId, matchResult.matches);

    let effectiveRoleId = profile.targetRoleId;
    if (!effectiveRoleId && matchResult.matches[0]) {
      effectiveRoleId = matchResult.matches[0].roleId;
      await this.updateProfile(userId, { targetRoleId: effectiveRoleId });
    }

    let gapAnalysis: SkillGapAnalysis | null = null;
    if (effectiveRoleId) {
      const gapRes = await runSkillGapAnalysisService({
        userId,
        roleId: effectiveRoleId,
        skills,
        evidence,
      });
      gapAnalysis = await this.saveSkillGapAnalysis(userId, gapRes.analysis);
    }

    let activeRoadmap = await this.getActiveRoadmap(userId);
    if (gapAnalysis && (options?.regenerateRoadmap || !activeRoadmap)) {
      const rmRes = await runRoadmapGenerationService({
        userId,
        profile: { ...profile, targetRoleId: effectiveRoleId },
        gapAnalysis,
        adaptationReason: options?.adaptationReason,
      });
      activeRoadmap = await this.saveActiveRoadmap(userId, rmRes.roadmap);
    }

    const dna: CareerDnaSummary = buildCareerDna({
      profile: { ...profile, targetRoleId: effectiveRoleId },
      education,
      skills,
      interests,
      attempts,
      projects: studentProjects,
      evidence,
      aiMode: matchResult.aiMode,
    });

    const updatedProfile = await this.updateProfile(userId, {
      targetRoleId: effectiveRoleId,
      careerDnaSummary: dna,
    });

    if (options?.captureSnapshot) {
      const snap = computeReadinessSnapshot({
        userId,
        profile: updatedProfile,
        skills,
        attempts,
        studentProjects,
        evidence,
        roadmap: activeRoadmap,
        gapAnalysis,
        notes: options.snapshotNotes,
      });
      await this.saveReadinessSnapshot(userId, snap);
    }

    return this.getWorkspaceState(userId);
  },

  async getWorkspaceState(userId: string): Promise<StudentWorkspaceState> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new NotFoundError('Student profile not found.');

    const [
      education,
      skills,
      interests,
      matches,
      attempts,
      latestGapAnalysis,
      activeRoadmap,
      studentProjects,
      evidence,
      readinessSnapshots,
      weeklyReviews,
    ] = await Promise.all([
      this.getEducation(userId),
      this.getStudentSkills(userId),
      this.getInterests(userId),
      this.getCareerMatches(userId),
      this.getAssessmentAttempts(userId),
      this.getLatestSkillGapAnalysis(userId, profile.targetRoleId ?? undefined),
      this.getActiveRoadmap(userId),
      this.getStudentProjects(userId),
      this.getPortfolioEvidence(userId),
      this.getReadinessSnapshots(userId),
      this.getWeeklyReviews(userId),
    ]);

    const smartNextAction = computeSmartNextAction({
      profile,
      attempts,
      gapAnalysis: latestGapAnalysis,
      roadmap: activeRoadmap,
      studentProjects,
      evidence,
    });

    return {
      profile,
      education,
      skills,
      interests,
      matches,
      attempts,
      latestGapAnalysis,
      activeRoadmap,
      studentProjects,
      evidence,
      readinessSnapshots,
      weeklyReviews,
      smartNextAction,
    };
  },
};

export async function verifyGitHubRepositoryUrl(url: string): Promise<{
  verified: boolean;
  details: Record<string, unknown>;
}> {
  const match = /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git|\/)?$/i.exec(
    url.trim()
  );
  if (!match) {
    return {
      verified: false,
      details: { reason: 'Not a valid github.com/<owner>/<repo> URL format', checkedAt: new Date().toISOString() },
    };
  }
  const [, owner, repo] = match;
  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'CareerVector-AI' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return {
        verified: false,
        details: {
          owner,
          repo,
          httpStatus: res.status,
          reason: `GitHub API returned HTTP ${res.status} — saved as self-submitted (unverified).`,
          checkedAt: new Date().toISOString(),
        },
      };
    }
    const json = (await res.json()) as {
      full_name?: string;
      stargazers_count?: number;
      language?: string;
      private?: boolean;
      pushed_at?: string;
    };
    return {
      verified: true,
      details: {
        fullName: json.full_name,
        language: json.language,
        stars: json.stargazers_count ?? 0,
        pushedAt: json.pushed_at,
        checkedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return {
      verified: false,
      details: {
        owner,
        repo,
        reason: err instanceof Error ? `Network verification skipped (${err.message})` : 'Verification unreachable',
        checkedAt: new Date().toISOString(),
      },
    };
  }
}
