import { z } from 'zod';

export const ProficiencyLevelSchema = z.enum(['Beginner', 'Intermediate', 'Advanced']);
export type ProficiencyLevel = z.infer<typeof ProficiencyLevelSchema>;

export const EvidenceSourceSchema = z.enum([
  'Coursework',
  'Self-learning',
  'Practical project',
  'Internship',
  'Assessment',
]);
export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;

export const InterestDomainSchema = z.enum([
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
]);
export type InterestDomain = z.infer<typeof InterestDomainSchema>;

export const LearningPreferenceSchema = z.enum([
  'Video learning',
  'Documentation',
  'Practical labs',
  'Coding exercises',
  'Project-based learning',
]);
export type LearningPreference = z.infer<typeof LearningPreferenceSchema>;

export const QuestionTypeSchema = z.enum(['mcq', 'scenario', 'concept', 'practical', 'short_answer']);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const ReadinessWeightsSchema = z.object({
  skillCoverage: z.number().min(0).max(100),
  assessmentPerformance: z.number().min(0).max(100),
  projectCompletion: z.number().min(0).max(100),
  evidenceQuality: z.number().min(0).max(100),
  roadmapCompletion: z.number().min(0).max(100),
});
export type ReadinessWeights = z.infer<typeof ReadinessWeightsSchema>;

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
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
  isDemoAccount: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Education {
  id: string;
  userId: string;
  institution: string;
  educationLevel: string;
  degree: string;
  branch: string;
  currentYear: string;
  graduationYear: number;
  cgpa: number | null;
  achievements: string;
}

export interface Skill {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  prerequisiteSkillIds: string[];
  difficultyOrder: number;
}

export interface StudentSkill {
  id: string;
  userId: string;
  skillId: string;
  skillName?: string;
  skillSlug?: string;
  skillCategory?: string;
  selfProficiency: ProficiencyLevel;
  verifiedProficiency: ProficiencyLevel | null;
  evidenceSource: EvidenceSource;
  confidenceScore: number;
  lastVerifiedAt: string | null;
}

export interface CareerSkillRequirement {
  skillId: string;
  skillSlug: string;
  skillName: string;
  category: string;
  importance: 'required' | 'optional' | 'prerequisite';
  targetProficiency: ProficiencyLevel;
  weight: number;
  whyRequired: string;
}

export interface CareerRole {
  id: string;
  slug: string;
  title: string;
  domain: string;
  suggestedExperienceLevel: ProficiencyLevel;
  shortSummary: string;
  description: string;
  responsibilities: string[];
  assessmentTopics: string[];
  recommendedProjectsSummary: string[];
  interviewFocus: string[];
  demandOutlook: string;
  skills: CareerSkillRequirement[];
}

export interface CareerInterest {
  id: string;
  userId: string;
  domain: string;
  affinityScore: number;
}

export interface CareerMatchScoreBreakdown {
  interestAlignment: number;
  skillOverlap: number;
  proficiencyReadiness: number;
  projectRelevance: number;
  experienceFit: number;
}

export interface CareerMatch {
  id: string;
  userId: string;
  roleId: string;
  roleTitle: string;
  roleSlug: string;
  domain: string;
  matchScore: number;
  scoreBreakdown: CareerMatchScoreBreakdown;
  whyMatches: string;
  matchingStrengths: string[];
  missingSkills: string[];
  potentialChallenges: string[];
  suggestedFirstAction: string;
  aiMode: AiExecutionMode;
  computedAt: string;
}

export interface CareerDnaSummary {
  archetypeTitle: string;
  headline: string;
  academicAnchor: string;
  topCapabilityDomains: Array<{ domain: string; score: number }>;
  verifiedVsClaimedRatio: number;
  strongestProofAreas: string[];
  learningStyleProfile: string;
  nextStrategicPivot: string;
  generatedAt: string;
  aiMode: AiExecutionMode;
}

export interface Assessment {
  id: string;
  roleId: string;
  slug: string;
  title: string;
  description: string;
  difficulty: ProficiencyLevel;
  estimatedMinutes: number;
  topics: string[];
}

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  skillId: string;
  skillName?: string;
  questionType: QuestionType;
  difficulty: ProficiencyLevel;
  prompt: string;
  options: string[];
  correctAnswer: string;
  rubricKeywords: string[];
  explanation: string;
  orderIndex: number;
}

export interface AssessmentAttempt {
  id: string;
  userId: string;
  assessmentId: string;
  assessmentTitle?: string;
  roleId: string;
  roleTitle?: string;
  status: 'in_progress' | 'completed';
  scorePercent: number;
  skillBreakdown: Array<{
    skillId: string;
    skillName: string;
    correct: number;
    total: number;
    scorePercent: number;
    estimatedProficiency: ProficiencyLevel;
    confidenceLabel: 'Low' | 'Moderate' | 'High';
  }>;
  weaknesses: string[];
  confidenceLevel: 'Low' | 'Moderate' | 'High';
  estimationExplanation: string;
  aiMode: AiExecutionMode;
  startedAt: string;
  completedAt: string | null;
}

export interface AssessmentAnswerRecord {
  id: string;
  attemptId: string;
  userId: string;
  questionId: string;
  skillId: string;
  userAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  maxPoints: number;
  feedback: string;
  answeredAt: string;
}

export interface SkillGapItem {
  skillId: string;
  skillSlug: string;
  skillName: string;
  category: string;
  currentSelfProficiency: ProficiencyLevel | 'None';
  verifiedProficiency: ProficiencyLevel | 'Unverified';
  effectiveProficiency: ProficiencyLevel | 'None';
  targetProficiency: ProficiencyLevel;
  gapLevel: 'Met' | 'Minor Gap' | 'Moderate Gap' | 'Critical Gap';
  importance: 'required' | 'optional' | 'prerequisite';
  prerequisites: string[];
  recommendedAction: string;
  whyRequired: string;
  estimatedHours: number;
  priorityRank: number;
}

export interface SkillGapAnalysis {
  id: string;
  userId: string;
  roleId: string;
  roleTitle?: string;
  strongSkills: SkillGapItem[];
  criticalMissingSkills: SkillGapItem[];
  improvingSkills: SkillGapItem[];
  prerequisiteDependencies: Array<{
    skill: string;
    dependsOn: string[];
  }>;
  priorityOrder: string[];
  estimatedTotalHours: number;
  summary: string;
  aiMode: AiExecutionMode;
  createdAt: string;
}

export interface RoadmapTask {
  id: string;
  roadmapId: string;
  phaseId: string;
  userId: string;
  skillId: string | null;
  skillName?: string;
  weekNumber: number;
  dayLabel: string;
  taskType: 'learning' | 'practice' | 'revision' | 'milestone';
  title: string;
  description: string;
  practicalExercise: string;
  resourceTitle: string;
  resourceUrl: string;
  estimatedMinutes: number;
  dependsOnTaskId: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'postponed';
  postponeReason: string | null;
  completedAt: string | null;
  orderIndex: number;
}

export interface RoadmapPhase {
  id: string;
  roadmapId: string;
  userId: string;
  phaseNumber: number;
  title: string;
  weekStart: number;
  weekEnd: number;
  focusSkills: string[];
  objective: string;
  expectedOutcome: string;
  projectMilestone: string;
  estimatedHours: number;
  tasks: RoadmapTask[];
}

export interface RoadmapAdaptationEntry {
  timestamp: string;
  reason: string;
  changesSummary: string;
  aiMode: AiExecutionMode;
}

export interface Roadmap {
  id: string;
  userId: string;
  roleId: string;
  roleTitle?: string;
  title: string;
  totalWeeks: number;
  weeklyHours: number;
  status: 'active' | 'archived';
  generationMode: AiExecutionMode;
  adaptationLog: RoadmapAdaptationEntry[];
  phases: RoadmapPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningResource {
  id: string;
  skillId: string;
  skillName?: string;
  title: string;
  provider: string;
  resourceType: 'video' | 'documentation' | 'lab' | 'exercise' | 'project';
  url: string;
  difficulty: ProficiencyLevel;
  estimatedMinutes: number;
  isFree: boolean;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  description: string;
  orderIndex: number;
}

export interface ProjectCatalogItem {
  id: string;
  roleId: string;
  roleTitle?: string;
  slug: string;
  title: string;
  problemStatement: string;
  difficulty: ProficiencyLevel;
  requiredSkills: string[];
  expectedDurationHours: number;
  techStack: string[];
  expectedDeliverables: string[];
  portfolioValue: string;
  evaluationChecklist: string[];
  milestones: ProjectMilestone[];
}

export interface StudentProject {
  id: string;
  userId: string;
  projectId: string;
  project?: ProjectCatalogItem;
  status: 'saved' | 'in_progress' | 'completed';
  completedMilestoneIds: string[];
  githubUrl: string;
  liveUrl: string;
  notes: string;
  verificationStatus: 'unverified' | 'github_api_verified' | 'self_submitted';
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface PortfolioEvidence {
  id: string;
  userId: string;
  skillId: string;
  skillName?: string;
  projectId: string | null;
  projectTitle?: string | null;
  evidenceType: 'github_repo' | 'live_deployment' | 'certification' | 'assessment' | 'lab' | 'documentation';
  title: string;
  description: string;
  externalUrl: string;
  filePath: string;
  verificationStatus: 'self_submitted' | 'assessment_verified' | 'github_api_verified';
  verificationDetails: Record<string, unknown>;
  submittedAt: string;
}

export interface ReadinessSnapshot {
  id: string;
  userId: string;
  roleId: string | null;
  roleTitle?: string;
  overallScore: number;
  skillCoverageScore: number;
  assessmentScore: number;
  projectScore: number;
  evidenceScore: number;
  roadmapScore: number;
  weightsUsed: ReadinessWeights;
  remainingGaps: string[];
  notes: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  userId: string;
  roleId: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: {
    aiMode?: AiExecutionMode;
    model?: string;
    actionableSteps?: string[];
    referencedSkills?: string[];
  };
  createdAt: string;
}

export interface WeeklyReview {
  id: string;
  userId: string;
  roleId: string | null;
  roleTitle?: string;
  weekLabel: string;
  tasksCompletedCount: number;
  tasksPostponedCount: number;
  hoursLogged: number;
  skillsImproved: string[];
  projectsProgressed: string[];
  nextWeekPriorities: string[];
  summary: string;
  aiMode: AiExecutionMode;
  createdAt: string;
}

export type AiExecutionMode = 'gemini-live' | 'demo-deterministic';

export interface SmartNextAction {
  title: string;
  rationale: string;
  category: 'assessment' | 'task' | 'project' | 'evidence' | 'onboarding';
  href: string;
  estimatedMinutes: number;
  priorityLabel: 'Critical Focus' | 'High Impact' | 'Momentum Builder';
}

export interface StudentWorkspaceState {
  profile: Profile;
  education: Education | null;
  skills: StudentSkill[];
  interests: CareerInterest[];
  matches: CareerMatch[];
  attempts: AssessmentAttempt[];
  latestGapAnalysis: SkillGapAnalysis | null;
  activeRoadmap: Roadmap | null;
  studentProjects: StudentProject[];
  evidence: PortfolioEvidence[];
  readinessSnapshots: ReadinessSnapshot[];
  weeklyReviews: WeeklyReview[];
  smartNextAction: SmartNextAction;
}
