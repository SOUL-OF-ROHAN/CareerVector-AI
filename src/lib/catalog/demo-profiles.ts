import type { EvidenceSource, LearningPreference, ProficiencyLevel } from '@/types/domain';
import { ROLE_IDS } from './careers';
import { SKILL_IDS } from './skills';

export interface DemoStudentSeed {
  id: string;
  email: string;
  password: string;
  fullName: string;
  targetRoleId: string;
  experienceLevel: ProficiencyLevel;
  preferredIndustries: string[];
  weeklyHours: number;
  targetTimelineWeeks: number;
  learningPreferences: LearningPreference[];
  education: {
    institution: string;
    educationLevel: string;
    degree: string;
    branch: string;
    currentYear: string;
    graduationYear: number;
    cgpa: number;
    achievements: string;
  };
  skills: Array<{
    skillId: string;
    selfProficiency: ProficiencyLevel;
    verifiedProficiency: ProficiencyLevel | null;
    evidenceSource: EvidenceSource;
    confidenceScore: number;
  }>;
  interests: Array<{ domain: string; affinityScore: number }>;
}

export const DEMO_STUDENT_PASSWORD = 'DemoStudent2026!';

export const DEMO_STUDENTS: DemoStudentSeed[] = [
  {
    id: '90000000-0000-4000-8000-000000000001',
    email: 'demo-soc@careervector.local',
    password: DEMO_STUDENT_PASSWORD,
    fullName: 'Aarav Sharma (Demo · SOC Track)',
    targetRoleId: ROLE_IDS.SOC_ANALYST_L1,
    experienceLevel: 'Beginner',
    preferredIndustries: ['Cybersecurity Operations', 'FinTech Security', 'Cloud Infrastructure'],
    weeklyHours: 10,
    targetTimelineWeeks: 12,
    learningPreferences: ['Practical labs', 'Project-based learning', 'Documentation'],
    education: {
      institution: 'National Institute of Engineering (Synthetic Demo)',
      educationLevel: 'Undergraduate',
      degree: 'B.Tech',
      branch: 'Computer Science',
      currentYear: 'Second Year',
      graduationYear: 2028,
      cgpa: 8.4,
      achievements: 'Completed university C & Python fundamentals; built introductory socket port scanner lab.',
    },
    skills: [
      {
        skillId: SKILL_IDS.PYTHON,
        selfProficiency: 'Intermediate',
        verifiedProficiency: 'Beginner',
        evidenceSource: 'Practical project',
        confidenceScore: 68,
      },
      {
        skillId: SKILL_IDS.C_LANG,
        selfProficiency: 'Intermediate',
        verifiedProficiency: null,
        evidenceSource: 'Coursework',
        confidenceScore: 48,
      },
      {
        skillId: SKILL_IDS.JAVA,
        selfProficiency: 'Beginner',
        verifiedProficiency: null,
        evidenceSource: 'Coursework',
        confidenceScore: 40,
      },
    ],
    interests: [
      { domain: 'Cybersecurity', affinityScore: 95 },
      { domain: 'Artificial Intelligence', affinityScore: 80 },
      { domain: 'Networking', affinityScore: 78 },
    ],
  },
  {
    id: '90000000-0000-4000-8000-000000000002',
    email: 'demo-aiml@careervector.local',
    password: DEMO_STUDENT_PASSWORD,
    fullName: 'Priya Nair (Demo · AI/ML Track)',
    targetRoleId: ROLE_IDS.ML_ENGINEER,
    experienceLevel: 'Beginner',
    preferredIndustries: ['Applied AI', 'HealthTech', 'Developer Tools'],
    weeklyHours: 10,
    targetTimelineWeeks: 12,
    learningPreferences: ['Coding exercises', 'Project-based learning', 'Video learning'],
    education: {
      institution: 'Institute of Technology & Analytics (Synthetic Demo)',
      educationLevel: 'Undergraduate',
      degree: 'B.Tech',
      branch: 'Computer Science',
      currentYear: 'Second Year',
      graduationYear: 2028,
      cgpa: 8.7,
      achievements: 'Completed Calculus & Linear Algebra coursework; explores Kaggle tabular datasets in Python.',
    },
    skills: [
      {
        skillId: SKILL_IDS.PYTHON,
        selfProficiency: 'Intermediate',
        verifiedProficiency: 'Intermediate',
        evidenceSource: 'Practical project',
        confidenceScore: 76,
      },
      {
        skillId: SKILL_IDS.BASIC_MATH,
        selfProficiency: 'Intermediate',
        verifiedProficiency: null,
        evidenceSource: 'Coursework',
        confidenceScore: 55,
      },
      {
        skillId: SKILL_IDS.SQL,
        selfProficiency: 'Beginner',
        verifiedProficiency: null,
        evidenceSource: 'Self-learning',
        confidenceScore: 40,
      },
    ],
    interests: [
      { domain: 'Artificial Intelligence', affinityScore: 95 },
      { domain: 'Machine Learning', affinityScore: 92 },
      { domain: 'Data Science', affinityScore: 84 },
    ],
  },
];
