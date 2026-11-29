-- ============================================================================
-- CareerVector AI — Initial PostgreSQL Schema & Row-Level Security Policies
-- 25 Normalized Tables + Indexes + Triggers + Supabase Storage RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Student',
  avatar_url TEXT,
  target_role_id UUID,
  experience_level TEXT NOT NULL DEFAULT 'Beginner' CHECK (experience_level IN ('Beginner', 'Intermediate', 'Advanced')),
  preferred_industries JSONB NOT NULL DEFAULT '[]'::jsonb,
  weekly_hours INTEGER NOT NULL DEFAULT 10 CHECK (weekly_hours BETWEEN 1 AND 80),
  target_timeline_weeks INTEGER NOT NULL DEFAULT 12 CHECK (target_timeline_weeks BETWEEN 2 AND 104),
  learning_preferences JSONB NOT NULL DEFAULT '["Practical labs", "Project-based learning"]'::jsonb,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_step INTEGER NOT NULL DEFAULT 1,
  career_dna_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  readiness_weights JSONB NOT NULL DEFAULT '{"skillCoverage": 30, "assessmentPerformance": 25, "projectCompletion": 20, "evidenceQuality": 15, "roadmapCompletion": 10}'::jsonb,
  is_demo_account BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. education
CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution TEXT NOT NULL DEFAULT '',
  education_level TEXT NOT NULL DEFAULT 'Undergraduate',
  degree TEXT NOT NULL DEFAULT 'B.Tech',
  branch TEXT NOT NULL DEFAULT 'Computer Science',
  current_year TEXT NOT NULL DEFAULT 'Second Year',
  graduation_year INTEGER DEFAULT 2028,
  cgpa NUMERIC(4,2),
  achievements TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 3. skills (shared taxonomy)
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  prerequisite_skill_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. student_skills
CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  self_proficiency TEXT NOT NULL DEFAULT 'Beginner' CHECK (self_proficiency IN ('Beginner', 'Intermediate', 'Advanced')),
  verified_proficiency TEXT CHECK (verified_proficiency IN ('Beginner', 'Intermediate', 'Advanced')),
  evidence_source TEXT NOT NULL DEFAULT 'Self-learning' CHECK (evidence_source IN ('Coursework', 'Self-learning', 'Practical project', 'Internship', 'Assessment')),
  confidence_score INTEGER NOT NULL DEFAULT 35 CHECK (confidence_score BETWEEN 0 AND 100),
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, skill_id)
);

-- 5. career_roles (curated catalogue)
CREATE TABLE IF NOT EXISTS public.career_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  suggested_experience_level TEXT NOT NULL DEFAULT 'Beginner' CHECK (suggested_experience_level IN ('Beginner', 'Intermediate', 'Advanced')),
  short_summary TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  assessment_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_projects_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
  interview_focus JSONB NOT NULL DEFAULT '[]'::jsonb,
  demand_outlook TEXT NOT NULL DEFAULT 'High Demand',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add FK on profiles.target_role_id after career_roles exists
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_target_role_fk;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_target_role_fk FOREIGN KEY (target_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL;

-- 6. career_skills (role-to-skill matrix)
CREATE TABLE IF NOT EXISTS public.career_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  importance TEXT NOT NULL DEFAULT 'required' CHECK (importance IN ('required', 'optional', 'prerequisite')),
  target_proficiency TEXT NOT NULL DEFAULT 'Intermediate' CHECK (target_proficiency IN ('Beginner', 'Intermediate', 'Advanced')),
  weight INTEGER NOT NULL DEFAULT 10 CHECK (weight BETWEEN 1 AND 100),
  why_required TEXT NOT NULL DEFAULT '',
  UNIQUE(role_id, skill_id)
);

-- 7. career_interests
CREATE TABLE IF NOT EXISTS public.career_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  affinity_score INTEGER NOT NULL DEFAULT 80 CHECK (affinity_score BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, domain)
);

-- 8. career_matches
CREATE TABLE IF NOT EXISTS public.career_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  match_score INTEGER NOT NULL CHECK (match_score BETWEEN 0 AND 100),
  score_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  why_matches TEXT NOT NULL DEFAULT '',
  matching_strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  potential_challenges JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_first_action TEXT NOT NULL DEFAULT '',
  ai_mode TEXT NOT NULL DEFAULT 'deterministic',
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role_id)
);

-- 9. assessments
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'Beginner' CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. assessment_questions
CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'scenario', 'concept', 'practical', 'short_answer')),
  difficulty TEXT NOT NULL DEFAULT 'Beginner' CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  prompt TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL,
  rubric_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. assessment_attempts
CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  score_percent INTEGER NOT NULL DEFAULT 0 CHECK (score_percent BETWEEN 0 AND 100),
  skill_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence_level TEXT NOT NULL DEFAULT 'Low',
  estimation_explanation TEXT NOT NULL DEFAULT '',
  ai_mode TEXT NOT NULL DEFAULT 'deterministic',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 12. assessment_answers
CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  user_answer TEXT NOT NULL DEFAULT '',
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  points_earned NUMERIC(5,2) NOT NULL DEFAULT 0,
  max_points NUMERIC(5,2) NOT NULL DEFAULT 1,
  feedback TEXT NOT NULL DEFAULT '',
  answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(attempt_id, question_id)
);

-- 13. skill_gap_analyses
CREATE TABLE IF NOT EXISTS public.skill_gap_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  strong_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  critical_missing_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  improving_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisite_dependencies JSONB NOT NULL DEFAULT '[]'::jsonb,
  priority_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  estimated_total_hours INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  ai_mode TEXT NOT NULL DEFAULT 'deterministic',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. roadmaps
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  total_weeks INTEGER NOT NULL DEFAULT 12,
  weekly_hours INTEGER NOT NULL DEFAULT 10,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  generation_mode TEXT NOT NULL DEFAULT 'demo-deterministic',
  adaptation_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. roadmap_phases
CREATE TABLE IF NOT EXISTS public.roadmap_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  phase_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  week_start INTEGER NOT NULL,
  week_end INTEGER NOT NULL,
  focus_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  objective TEXT NOT NULL DEFAULT '',
  expected_outcome TEXT NOT NULL DEFAULT '',
  project_milestone TEXT NOT NULL DEFAULT '',
  estimated_hours INTEGER NOT NULL DEFAULT 10
);

-- 16. roadmap_tasks
CREATE TABLE IF NOT EXISTS public.roadmap_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  phase_id UUID NOT NULL REFERENCES public.roadmap_phases(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES public.skills(id) ON DELETE SET NULL,
  week_number INTEGER NOT NULL,
  day_label TEXT NOT NULL DEFAULT 'Day 1',
  task_type TEXT NOT NULL DEFAULT 'learning' CHECK (task_type IN ('learning', 'practice', 'revision', 'milestone')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  practical_exercise TEXT NOT NULL DEFAULT '',
  resource_title TEXT NOT NULL DEFAULT '',
  resource_url TEXT NOT NULL DEFAULT '',
  estimated_minutes INTEGER NOT NULL DEFAULT 60,
  depends_on_task_id UUID REFERENCES public.roadmap_tasks(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'postponed')),
  postpone_reason TEXT,
  completed_at TIMESTAMPTZ,
  order_index INTEGER NOT NULL DEFAULT 1
);

-- 17. learning_resources
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  provider TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('video', 'documentation', 'lab', 'exercise', 'project')),
  url TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Beginner' CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  estimated_minutes INTEGER NOT NULL DEFAULT 45,
  is_free BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. projects
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_duration_hours INTEGER NOT NULL DEFAULT 12,
  tech_stack JSONB NOT NULL DEFAULT '[]'::jsonb,
  expected_deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  portfolio_value TEXT NOT NULL DEFAULT '',
  evaluation_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. project_milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 1
);

-- 20. student_projects
CREATE TABLE IF NOT EXISTS public.student_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'in_progress', 'completed')),
  completed_milestone_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  github_url TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'github_api_verified', 'self_submitted')),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, project_id)
);

-- 21. portfolio_evidence
CREATE TABLE IF NOT EXISTS public.portfolio_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('github_repo', 'live_deployment', 'certification', 'assessment', 'lab', 'documentation')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  external_url TEXT NOT NULL DEFAULT '',
  file_path TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'self_submitted' CHECK (verification_status IN ('self_submitted', 'assessment_verified', 'github_api_verified')),
  verification_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. readiness_snapshots
CREATE TABLE IF NOT EXISTS public.readiness_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  overall_score INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  skill_coverage_score INTEGER NOT NULL CHECK (skill_coverage_score BETWEEN 0 AND 100),
  assessment_score INTEGER NOT NULL CHECK (assessment_score BETWEEN 0 AND 100),
  project_score INTEGER NOT NULL CHECK (project_score BETWEEN 0 AND 100),
  evidence_score INTEGER NOT NULL CHECK (evidence_score BETWEEN 0 AND 100),
  roadmap_score INTEGER NOT NULL CHECK (roadmap_score BETWEEN 0 AND 100),
  weights_used JSONB NOT NULL DEFAULT '{}'::jsonb,
  remaining_gaps JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. ai_conversations
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT 'Career Mentor Session',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. ai_messages
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. weekly_reviews
CREATE TABLE IF NOT EXISTS public.weekly_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  week_label TEXT NOT NULL,
  tasks_completed_count INTEGER NOT NULL DEFAULT 0,
  tasks_postponed_count INTEGER NOT NULL DEFAULT 0,
  hours_logged NUMERIC(5,1) NOT NULL DEFAULT 0,
  skills_improved JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects_progressed JSONB NOT NULL DEFAULT '[]'::jsonb,
  next_week_priorities JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT NOT NULL,
  ai_mode TEXT NOT NULL DEFAULT 'demo-deterministic',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_student_skills_user ON public.student_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_career_skills_role ON public.career_skills(role_id);
CREATE INDEX IF NOT EXISTS idx_career_matches_user ON public.career_matches(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment ON public.assessment_questions(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_roadmap ON public.roadmap_tasks(roadmap_id, week_number);
CREATE INDEX IF NOT EXISTS idx_roadmap_tasks_user_status ON public.roadmap_tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_student_projects_user ON public.student_projects(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_evidence_user_skill ON public.portfolio_evidence(user_id, skill_id);
CREATE INDEX IF NOT EXISTS idx_readiness_snapshots_user ON public.readiness_snapshots(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON public.ai_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_weekly_reviews_user ON public.weekly_reviews(user_id, created_at DESC);

-- Triggers
DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS education_set_updated_at ON public.education;
CREATE TRIGGER education_set_updated_at BEFORE UPDATE ON public.education FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS student_skills_set_updated_at ON public.student_skills;
CREATE TRIGGER student_skills_set_updated_at BEFORE UPDATE ON public.student_skills FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS roadmaps_set_updated_at ON public.roadmaps;
CREATE TRIGGER roadmaps_set_updated_at BEFORE UPDATE ON public.roadmaps FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS student_projects_set_updated_at ON public.student_projects;
CREATE TRIGGER student_projects_set_updated_at BEFORE UPDATE ON public.student_projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS ai_conversations_set_updated_at ON public.ai_conversations;
CREATE TRIGGER ai_conversations_set_updated_at BEFORE UPDATE ON public.ai_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Enable RLS on all 25 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gap_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.readiness_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;

-- Public Read-Only Policies for Curated Catalogue Tables
CREATE POLICY "Public read skills" ON public.skills FOR SELECT USING (TRUE);
CREATE POLICY "Public read career_roles" ON public.career_roles FOR SELECT USING (TRUE);
CREATE POLICY "Public read career_skills" ON public.career_skills FOR SELECT USING (TRUE);
CREATE POLICY "Public read assessments" ON public.assessments FOR SELECT USING (TRUE);
CREATE POLICY "Public read assessment_questions" ON public.assessment_questions FOR SELECT USING (TRUE);
CREATE POLICY "Public read learning_resources" ON public.learning_resources FOR SELECT USING (TRUE);
CREATE POLICY "Public read projects" ON public.projects FOR SELECT USING (TRUE);
CREATE POLICY "Public read project_milestones" ON public.project_milestones FOR SELECT USING (TRUE);

-- Strict Ownership Policies for Student Private Data
CREATE POLICY "Users manage own profile" ON public.profiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users manage own education" ON public.education FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own skills" ON public.student_skills FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own interests" ON public.career_interests FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own matches" ON public.career_matches FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own attempts" ON public.assessment_attempts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own answers" ON public.assessment_answers FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own skill gaps" ON public.skill_gap_analyses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own roadmaps" ON public.roadmaps FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own roadmap phases" ON public.roadmap_phases FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own roadmap tasks" ON public.roadmap_tasks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own student projects" ON public.student_projects FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own portfolio evidence" ON public.portfolio_evidence FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own readiness snapshots" ON public.readiness_snapshots FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own conversations" ON public.ai_conversations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own messages" ON public.ai_messages FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own weekly reviews" ON public.weekly_reviews FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Auto-create profile row on Supabase auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'Student'), '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Supabase Storage Bucket for Portfolio Evidence Files
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-evidence', 'portfolio-evidence', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own evidence files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'portfolio-evidence' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users view own evidence files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-evidence' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete own evidence files"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'portfolio-evidence' AND (storage.foldername(name))[1] = auth.uid()::text);
