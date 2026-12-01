import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DatabaseSync as NodeDatabaseSync } from 'node:sqlite';
import { CURATED_SKILLS, SKILL_MAP } from '@/lib/catalog/skills';
import { CURATED_CAREERS } from '@/lib/catalog/careers';
import { CURATED_RESOURCES } from '@/lib/catalog/resources';
import { CURATED_PROJECTS } from '@/lib/catalog/projects';
import { CURATED_ASSESSMENTS, CURATED_QUESTIONS } from '@/lib/catalog/assessments';
import { DEMO_STUDENTS } from '@/lib/catalog/demo-profiles';
import { hashPassword } from './auth-session';
import { buildCareerDna } from '@/lib/engines/career-dna';
import { computeCareerMatches } from '@/lib/engines/career-match';
import { analyzeSkillGaps } from '@/lib/engines/skill-gap';
import { generateAdaptiveRoadmap } from '@/lib/engines/roadmap';
import { computeReadinessSnapshot, DEFAULT_READINESS_WEIGHTS } from '@/lib/engines/readiness';
import type { CareerInterest, Education, Profile, StudentSkill } from '@/types/domain';

let dbInstance: NodeDatabaseSync | null = null;

function getDbPath(): string {
  const custom = process.env.CAREERVECTOR_SQLITE_PATH?.trim();
  if (custom) return custom;
  if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return '/tmp/careervector.db';
  }
  return path.join(process.cwd(), '.data', 'careervector.db');
}

export function getSqliteDb(): NodeDatabaseSync {
  if (dbInstance) return dbInstance;

  const sqliteMod = process.getBuiltinModule('node:sqlite') as
    | { DatabaseSync: new (path: string) => NodeDatabaseSync }
    | undefined;
  if (!sqliteMod?.DatabaseSync) {
    throw new Error('Node.js built-in node:sqlite module is unavailable in this runtime.');
  }

  const dbPath = getDbPath();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new sqliteMod.DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  createSchema(db);
  seedCatalogAndDemoStudents(db);

  dbInstance = db;
  return db;
}

export function resetSqliteForTests(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function createSchema(db: NodeDatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS local_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL DEFAULT 'Student',
      avatar_url TEXT,
      target_role_id TEXT,
      experience_level TEXT NOT NULL DEFAULT 'Beginner',
      preferred_industries TEXT NOT NULL DEFAULT '[]',
      weekly_hours INTEGER NOT NULL DEFAULT 10,
      target_timeline_weeks INTEGER NOT NULL DEFAULT 12,
      learning_preferences TEXT NOT NULL DEFAULT '["Practical labs","Project-based learning"]',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      onboarding_step INTEGER NOT NULL DEFAULT 1,
      career_dna_summary TEXT NOT NULL DEFAULT '{}',
      readiness_weights TEXT NOT NULL DEFAULT '{}',
      is_demo_account INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS education (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
      institution TEXT NOT NULL DEFAULT '',
      education_level TEXT NOT NULL DEFAULT 'Undergraduate',
      degree TEXT NOT NULL DEFAULT 'B.Tech',
      branch TEXT NOT NULL DEFAULT 'Computer Science',
      current_year TEXT NOT NULL DEFAULT 'Second Year',
      graduation_year INTEGER DEFAULT 2028,
      cgpa REAL,
      achievements TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS skills (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      prerequisite_skill_ids TEXT NOT NULL DEFAULT '[]',
      difficulty_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      self_proficiency TEXT NOT NULL DEFAULT 'Beginner',
      verified_proficiency TEXT,
      evidence_source TEXT NOT NULL DEFAULT 'Self-learning',
      confidence_score INTEGER NOT NULL DEFAULT 35,
      last_verified_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS career_roles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      domain TEXT NOT NULL,
      suggested_experience_level TEXT NOT NULL,
      short_summary TEXT NOT NULL,
      description TEXT NOT NULL,
      responsibilities TEXT NOT NULL,
      assessment_topics TEXT NOT NULL,
      recommended_projects_summary TEXT NOT NULL,
      interview_focus TEXT NOT NULL,
      demand_outlook TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS career_skills (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      importance TEXT NOT NULL,
      target_proficiency TEXT NOT NULL,
      weight INTEGER NOT NULL,
      why_required TEXT NOT NULL,
      UNIQUE(role_id, skill_id)
    );

    CREATE TABLE IF NOT EXISTS career_interests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      domain TEXT NOT NULL,
      affinity_score INTEGER NOT NULL DEFAULT 80,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, domain)
    );

    CREATE TABLE IF NOT EXISTS career_matches (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      match_score INTEGER NOT NULL,
      score_breakdown TEXT NOT NULL,
      why_matches TEXT NOT NULL,
      matching_strengths TEXT NOT NULL,
      missing_skills TEXT NOT NULL,
      potential_challenges TEXT NOT NULL,
      suggested_first_action TEXT NOT NULL,
      ai_mode TEXT NOT NULL,
      computed_at TEXT NOT NULL,
      UNIQUE(user_id, role_id)
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      topics TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_questions (
      id TEXT PRIMARY KEY,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      question_type TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_answer TEXT NOT NULL,
      rubric_keywords TEXT NOT NULL,
      explanation TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      score_percent INTEGER NOT NULL DEFAULT 0,
      skill_breakdown TEXT NOT NULL DEFAULT '[]',
      weaknesses TEXT NOT NULL DEFAULT '[]',
      confidence_level TEXT NOT NULL DEFAULT 'Low',
      estimation_explanation TEXT NOT NULL DEFAULT '',
      ai_mode TEXT NOT NULL DEFAULT 'demo-deterministic',
      started_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS assessment_answers (
      id TEXT PRIMARY KEY,
      attempt_id TEXT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      question_id TEXT NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      user_answer TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      points_earned REAL NOT NULL DEFAULT 0,
      max_points REAL NOT NULL DEFAULT 1,
      feedback TEXT NOT NULL DEFAULT '',
      answered_at TEXT NOT NULL,
      UNIQUE(attempt_id, question_id)
    );

    CREATE TABLE IF NOT EXISTS skill_gap_analyses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      strong_skills TEXT NOT NULL,
      critical_missing_skills TEXT NOT NULL,
      improving_skills TEXT NOT NULL,
      prerequisite_dependencies TEXT NOT NULL,
      priority_order TEXT NOT NULL,
      estimated_total_hours INTEGER NOT NULL,
      summary TEXT NOT NULL,
      ai_mode TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      total_weeks INTEGER NOT NULL,
      weekly_hours INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      generation_mode TEXT NOT NULL,
      adaptation_log TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_phases (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      phase_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      week_start INTEGER NOT NULL,
      week_end INTEGER NOT NULL,
      focus_skills TEXT NOT NULL,
      objective TEXT NOT NULL,
      expected_outcome TEXT NOT NULL,
      project_milestone TEXT NOT NULL,
      estimated_hours INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
      phase_id TEXT NOT NULL REFERENCES roadmap_phases(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      skill_id TEXT REFERENCES skills(id) ON DELETE SET NULL,
      week_number INTEGER NOT NULL,
      day_label TEXT NOT NULL,
      task_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      practical_exercise TEXT NOT NULL,
      resource_title TEXT NOT NULL,
      resource_url TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      depends_on_task_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      postpone_reason TEXT,
      completed_at TEXT,
      order_index INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS learning_resources (
      id TEXT PRIMARY KEY,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      url TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      is_free INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      problem_statement TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      required_skills TEXT NOT NULL,
      expected_duration_hours INTEGER NOT NULL,
      tech_stack TEXT NOT NULL,
      expected_deliverables TEXT NOT NULL,
      portfolio_value TEXT NOT NULL,
      evaluation_checklist TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      order_index INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'saved',
      completed_milestone_ids TEXT NOT NULL DEFAULT '[]',
      github_url TEXT NOT NULL DEFAULT '',
      live_url TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'unverified',
      started_at TEXT,
      completed_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS portfolio_evidence (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      evidence_type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      external_url TEXT NOT NULL DEFAULT '',
      file_path TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'self_submitted',
      verification_details TEXT NOT NULL DEFAULT '{}',
      submitted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readiness_snapshots (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT REFERENCES career_roles(id) ON DELETE SET NULL,
      overall_score INTEGER NOT NULL,
      skill_coverage_score INTEGER NOT NULL,
      assessment_score INTEGER NOT NULL,
      project_score INTEGER NOT NULL,
      evidence_score INTEGER NOT NULL,
      roadmap_score INTEGER NOT NULL,
      weights_used TEXT NOT NULL,
      remaining_gaps TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT REFERENCES career_roles(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weekly_reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      role_id TEXT REFERENCES career_roles(id) ON DELETE SET NULL,
      week_label TEXT NOT NULL,
      tasks_completed_count INTEGER NOT NULL,
      tasks_postponed_count INTEGER NOT NULL,
      hours_logged REAL NOT NULL,
      skills_improved TEXT NOT NULL,
      projects_progressed TEXT NOT NULL,
      next_week_priorities TEXT NOT NULL,
      summary TEXT NOT NULL,
      ai_mode TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

function seedCatalogAndDemoStudents(db: NodeDatabaseSync): void {
  const now = new Date().toISOString();

  // Seed skills
  const insertSkill = db.prepare(`
    INSERT OR IGNORE INTO skills (id, slug, name, category, description, prerequisite_skill_ids, difficulty_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const s of CURATED_SKILLS) {
    insertSkill.run(
      s.id,
      s.slug,
      s.name,
      s.category,
      s.description,
      JSON.stringify(s.prerequisiteSkillIds),
      s.difficultyOrder,
      now
    );
  }

  // Seed career_roles & career_skills
  const insertRole = db.prepare(`
    INSERT OR IGNORE INTO career_roles (
      id, slug, title, domain, suggested_experience_level, short_summary, description,
      responsibilities, assessment_topics, recommended_projects_summary, interview_focus, demand_outlook, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCareerSkill = db.prepare(`
    INSERT OR IGNORE INTO career_skills (id, role_id, skill_id, importance, target_proficiency, weight, why_required)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of CURATED_CAREERS) {
    insertRole.run(
      r.id,
      r.slug,
      r.title,
      r.domain,
      r.suggestedExperienceLevel,
      r.shortSummary,
      r.description,
      JSON.stringify(r.responsibilities),
      JSON.stringify(r.assessmentTopics),
      JSON.stringify(r.recommendedProjectsSummary),
      JSON.stringify(r.interviewFocus),
      r.demandOutlook,
      now
    );
    r.skills.forEach((cs, idx) => {
      insertCareerSkill.run(
        `cs-${r.slug}-${idx}`,
        r.id,
        cs.skillId,
        cs.importance,
        cs.targetProficiency,
        cs.weight,
        cs.whyRequired
      );
    });
  }

  // Seed learning_resources
  const insertResource = db.prepare(`
    INSERT OR IGNORE INTO learning_resources (id, skill_id, title, provider, resource_type, url, difficulty, estimated_minutes, is_free, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const res of CURATED_RESOURCES) {
    insertResource.run(
      res.id,
      res.skillId,
      res.title,
      res.provider,
      res.resourceType,
      res.url,
      res.difficulty,
      res.estimatedMinutes,
      res.isFree ? 1 : 0,
      now
    );
  }

  // Seed projects & project_milestones
  const insertProj = db.prepare(`
    INSERT OR IGNORE INTO projects (
      id, role_id, slug, title, problem_statement, difficulty, required_skills,
      expected_duration_hours, tech_stack, expected_deliverables, portfolio_value, evaluation_checklist, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMilestone = db.prepare(`
    INSERT OR IGNORE INTO project_milestones (id, project_id, title, description, order_index)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const p of CURATED_PROJECTS) {
    insertProj.run(
      p.id,
      p.roleId,
      p.slug,
      p.title,
      p.problemStatement,
      p.difficulty,
      JSON.stringify(p.requiredSkills),
      p.expectedDurationHours,
      JSON.stringify(p.techStack),
      JSON.stringify(p.expectedDeliverables),
      p.portfolioValue,
      JSON.stringify(p.evaluationChecklist),
      now
    );
    for (const m of p.milestones) {
      insertMilestone.run(m.id, p.id, m.title, m.description, m.orderIndex);
    }
  }

  // Seed assessments & questions
  const insertAssess = db.prepare(`
    INSERT OR IGNORE INTO assessments (id, role_id, slug, title, description, difficulty, estimated_minutes, topics, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertQuestion = db.prepare(`
    INSERT OR IGNORE INTO assessment_questions (
      id, assessment_id, skill_id, question_type, difficulty, prompt, options,
      correct_answer, rubric_keywords, explanation, order_index, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const a of CURATED_ASSESSMENTS) {
    insertAssess.run(
      a.id,
      a.roleId,
      a.slug,
      a.title,
      a.description,
      a.difficulty,
      a.estimatedMinutes,
      JSON.stringify(a.topics),
      now
    );
  }
  for (const qu of CURATED_QUESTIONS) {
    insertQuestion.run(
      qu.id,
      qu.assessmentId,
      qu.skillId,
      qu.questionType,
      qu.difficulty,
      qu.prompt,
      JSON.stringify(qu.options),
      qu.correctAnswer,
      JSON.stringify(qu.rubricKeywords),
      qu.explanation,
      qu.orderIndex,
      now
    );
  }

  // Seed 2 synthetic demo accounts cleanly if they don't exist yet
  for (const demo of DEMO_STUDENTS) {
    const existing = db.prepare('SELECT id FROM profiles WHERE id = ?').get(demo.id) as { id?: string } | undefined;
    if (existing?.id) continue;

    db.prepare(`
      INSERT INTO local_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)
    `).run(demo.id, demo.email, hashPassword(demo.password), now);

    const profileObj: Profile = {
      id: demo.id,
      email: demo.email,
      fullName: demo.fullName,
      avatarUrl: null,
      targetRoleId: demo.targetRoleId,
      experienceLevel: demo.experienceLevel,
      preferredIndustries: demo.preferredIndustries,
      weeklyHours: demo.weeklyHours,
      targetTimelineWeeks: demo.targetTimelineWeeks,
      learningPreferences: demo.learningPreferences,
      onboardingCompleted: true,
      onboardingStep: 7,
      careerDnaSummary: null,
      readinessWeights: DEFAULT_READINESS_WEIGHTS,
      isDemoAccount: true,
      createdAt: now,
      updatedAt: now,
    };

    const eduObj: Education = {
      id: crypto.randomUUID(),
      userId: demo.id,
      ...demo.education,
    };

    const studentSkills: StudentSkill[] = demo.skills.map((s) => {
      const meta = SKILL_MAP.get(s.skillId);
      return {
        id: crypto.randomUUID(),
        userId: demo.id,
        skillId: s.skillId,
        skillName: meta?.name,
        skillSlug: meta?.slug,
        skillCategory: meta?.category,
        selfProficiency: s.selfProficiency,
        verifiedProficiency: s.verifiedProficiency,
        evidenceSource: s.evidenceSource,
        confidenceScore: s.confidenceScore,
        lastVerifiedAt: s.verifiedProficiency ? now : null,
      };
    });

    const interests: CareerInterest[] = demo.interests.map((i) => ({
      id: crypto.randomUUID(),
      userId: demo.id,
      domain: i.domain,
      affinityScore: i.affinityScore,
    }));

    const dna = buildCareerDna({
      profile: profileObj,
      education: eduObj,
      skills: studentSkills,
      interests,
      attempts: [],
      projects: [],
      evidence: [],
      aiMode: 'demo-deterministic',
    });
    profileObj.careerDnaSummary = dna;

    db.prepare(`
      INSERT INTO profiles (
        id, email, full_name, avatar_url, target_role_id, experience_level,
        preferred_industries, weekly_hours, target_timeline_weeks, learning_preferences,
        onboarding_completed, onboarding_step, career_dna_summary, readiness_weights,
        is_demo_account, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      profileObj.id,
      profileObj.email,
      profileObj.fullName,
      null,
      profileObj.targetRoleId,
      profileObj.experienceLevel,
      JSON.stringify(profileObj.preferredIndustries),
      profileObj.weeklyHours,
      profileObj.targetTimelineWeeks,
      JSON.stringify(profileObj.learningPreferences),
      1,
      7,
      JSON.stringify(dna),
      JSON.stringify(DEFAULT_READINESS_WEIGHTS),
      1,
      now,
      now
    );

    db.prepare(`
      INSERT INTO education (id, user_id, institution, education_level, degree, branch, current_year, graduation_year, cgpa, achievements, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      eduObj.id,
      eduObj.userId,
      eduObj.institution,
      eduObj.educationLevel,
      eduObj.degree,
      eduObj.branch,
      eduObj.currentYear,
      eduObj.graduationYear,
      eduObj.cgpa,
      eduObj.achievements,
      now,
      now
    );

    for (const sk of studentSkills) {
      db.prepare(`
        INSERT INTO student_skills (id, user_id, skill_id, self_proficiency, verified_proficiency, evidence_source, confidence_score, last_verified_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sk.id,
        sk.userId,
        sk.skillId,
        sk.selfProficiency,
        sk.verifiedProficiency,
        sk.evidenceSource,
        sk.confidenceScore,
        sk.lastVerifiedAt,
        now,
        now
      );
    }

    for (const intr of interests) {
      db.prepare(`
        INSERT INTO career_interests (id, user_id, domain, affinity_score, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(intr.id, intr.userId, intr.domain, intr.affinityScore, now);
    }

    const matches = computeCareerMatches({
      userId: demo.id,
      profile: profileObj,
      education: eduObj,
      skills: studentSkills,
      interests,
      projects: [],
    });
    for (const m of matches.slice(0, 6)) {
      db.prepare(`
        INSERT INTO career_matches (
          id, user_id, role_id, match_score, score_breakdown, why_matches,
          matching_strengths, missing_skills, potential_challenges, suggested_first_action, ai_mode, computed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        m.id,
        m.userId,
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

    const gap = analyzeSkillGaps({
      userId: demo.id,
      roleId: demo.targetRoleId,
      skills: studentSkills,
      evidence: [],
    });
    db.prepare(`
      INSERT INTO skill_gap_analyses (
        id, user_id, role_id, strong_skills, critical_missing_skills, improving_skills,
        prerequisite_dependencies, priority_order, estimated_total_hours, summary, ai_mode, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      gap.id,
      gap.userId,
      gap.roleId,
      JSON.stringify(gap.strongSkills),
      JSON.stringify(gap.criticalMissingSkills),
      JSON.stringify(gap.improvingSkills),
      JSON.stringify(gap.prerequisiteDependencies),
      JSON.stringify(gap.priorityOrder),
      gap.estimatedTotalHours,
      gap.summary,
      gap.aiMode,
      now
    );

    const roadmap = generateAdaptiveRoadmap({
      userId: demo.id,
      roleId: demo.targetRoleId,
      totalWeeks: demo.targetTimelineWeeks,
      weeklyHours: demo.weeklyHours,
      learningPreferences: demo.learningPreferences,
      gapAnalysis: gap,
    });
    // Mark first two Week-1 tasks completed on demo account so progress visualizations immediately show real momentum!
    const week1Tasks = roadmap.phases[0]?.tasks ?? [];
    if (week1Tasks[0]) {
      week1Tasks[0].status = 'completed';
      week1Tasks[0].completedAt = now;
    }

    db.prepare(`
      INSERT INTO roadmaps (id, user_id, role_id, title, total_weeks, weekly_hours, status, generation_mode, adaptation_log, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      roadmap.id,
      roadmap.userId,
      roadmap.roleId,
      roadmap.title,
      roadmap.totalWeeks,
      roadmap.weeklyHours,
      roadmap.status,
      roadmap.generationMode,
      JSON.stringify(roadmap.adaptationLog),
      now,
      now
    );

    for (const ph of roadmap.phases) {
      db.prepare(`
        INSERT INTO roadmap_phases (id, roadmap_id, user_id, phase_number, title, week_start, week_end, focus_skills, objective, expected_outcome, project_milestone, estimated_hours)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        ph.id,
        roadmap.id,
        demo.id,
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
        db.prepare(`
          INSERT INTO roadmap_tasks (
            id, roadmap_id, phase_id, user_id, skill_id, week_number, day_label, task_type,
            title, description, practical_exercise, resource_title, resource_url,
            estimated_minutes, depends_on_task_id, status, postpone_reason, completed_at, order_index
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          tk.id,
          roadmap.id,
          ph.id,
          demo.id,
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

    const snap = computeReadinessSnapshot({
      userId: demo.id,
      profile: profileObj,
      skills: studentSkills,
      attempts: [],
      studentProjects: [],
      evidence: [],
      roadmap,
      gapAnalysis: gap,
      notes: 'Synthetic demo initial baseline snapshot after onboarding.',
    });
    db.prepare(`
      INSERT INTO readiness_snapshots (
        id, user_id, role_id, overall_score, skill_coverage_score, assessment_score,
        project_score, evidence_score, roadmap_score, weights_used, remaining_gaps, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      demo.id,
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
  }
}
