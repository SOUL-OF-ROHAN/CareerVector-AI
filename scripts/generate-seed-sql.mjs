import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), 'src'),
    },
  },
});

try {
  const { CURATED_SKILLS } = await server.ssrLoadModule('/src/lib/catalog/skills.ts');
  const { CURATED_CAREERS } = await server.ssrLoadModule('/src/lib/catalog/careers.ts');
  const { CURATED_RESOURCES } = await server.ssrLoadModule('/src/lib/catalog/resources.ts');
  const { CURATED_PROJECTS } = await server.ssrLoadModule('/src/lib/catalog/projects.ts');
  const { CURATED_ASSESSMENTS, CURATED_QUESTIONS } = await server.ssrLoadModule(
    '/src/lib/catalog/assessments.ts'
  );

  const sqlStr = (val) => `'${String(val).replace(/'/g, "''")}'`;
  const sqlJson = (val) => `${sqlStr(JSON.stringify(val))}::jsonb`;

  const lines = [
    '-- ============================================================================',
    '-- CareerVector AI — Curated Public Catalog Seed Data for Supabase PostgreSQL',
    '-- Generated from TypeScript catalog source of truth.',
    '-- ============================================================================',
    '',
  ];

  for (const s of CURATED_SKILLS) {
    lines.push(
      `INSERT INTO public.skills (id, slug, name, category, description, prerequisite_skill_ids, difficulty_order) VALUES (${sqlStr(s.id)}, ${sqlStr(s.slug)}, ${sqlStr(s.name)}, ${sqlStr(s.category)}, ${sqlStr(s.description)}, ${sqlJson(s.prerequisiteSkillIds)}, ${s.difficultyOrder}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  for (const r of CURATED_CAREERS) {
    lines.push(
      `INSERT INTO public.career_roles (id, slug, title, domain, suggested_experience_level, short_summary, description, responsibilities, assessment_topics, recommended_projects_summary, interview_focus, demand_outlook) VALUES (${sqlStr(r.id)}, ${sqlStr(r.slug)}, ${sqlStr(r.title)}, ${sqlStr(r.domain)}, ${sqlStr(r.suggestedExperienceLevel)}, ${sqlStr(r.shortSummary)}, ${sqlStr(r.description)}, ${sqlJson(r.responsibilities)}, ${sqlJson(r.assessmentTopics)}, ${sqlJson(r.recommendedProjectsSummary)}, ${sqlJson(r.interviewFocus)}, ${sqlStr(r.demandOutlook)}) ON CONFLICT (id) DO NOTHING;`
    );
    for (const cs of r.skills) {
      lines.push(
        `INSERT INTO public.career_skills (role_id, skill_id, importance, target_proficiency, weight, why_required) VALUES (${sqlStr(r.id)}, ${sqlStr(cs.skillId)}, ${sqlStr(cs.importance)}, ${sqlStr(cs.targetProficiency)}, ${cs.weight}, ${sqlStr(cs.whyRequired)}) ON CONFLICT (role_id, skill_id) DO NOTHING;`
      );
    }
  }
  lines.push('');

  for (const res of CURATED_RESOURCES) {
    lines.push(
      `INSERT INTO public.learning_resources (id, skill_id, title, provider, resource_type, url, difficulty, estimated_minutes, is_free) VALUES (${sqlStr(res.id)}, ${sqlStr(res.skillId)}, ${sqlStr(res.title)}, ${sqlStr(res.provider)}, ${sqlStr(res.resourceType)}, ${sqlStr(res.url)}, ${sqlStr(res.difficulty)}, ${res.estimatedMinutes}, ${res.isFree ? 'TRUE' : 'FALSE'}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  lines.push('');

  for (const p of CURATED_PROJECTS) {
    lines.push(
      `INSERT INTO public.projects (id, role_id, slug, title, problem_statement, difficulty, required_skills, expected_duration_hours, tech_stack, expected_deliverables, portfolio_value, evaluation_checklist) VALUES (${sqlStr(p.id)}, ${sqlStr(p.roleId)}, ${sqlStr(p.slug)}, ${sqlStr(p.title)}, ${sqlStr(p.problemStatement)}, ${sqlStr(p.difficulty)}, ${sqlJson(p.requiredSkills)}, ${p.expectedDurationHours}, ${sqlJson(p.techStack)}, ${sqlJson(p.expectedDeliverables)}, ${sqlStr(p.portfolioValue)}, ${sqlJson(p.evaluationChecklist)}) ON CONFLICT (id) DO NOTHING;`
    );
    for (const m of p.milestones) {
      lines.push(
        `INSERT INTO public.project_milestones (id, project_id, title, description, order_index) VALUES (${sqlStr(m.id)}, ${sqlStr(p.id)}, ${sqlStr(m.title)}, ${sqlStr(m.description)}, ${m.orderIndex}) ON CONFLICT (id) DO NOTHING;`
      );
    }
  }
  lines.push('');

  for (const a of CURATED_ASSESSMENTS) {
    lines.push(
      `INSERT INTO public.assessments (id, role_id, slug, title, description, difficulty, estimated_minutes, topics) VALUES (${sqlStr(a.id)}, ${sqlStr(a.roleId)}, ${sqlStr(a.slug)}, ${sqlStr(a.title)}, ${sqlStr(a.description)}, ${sqlStr(a.difficulty)}, ${a.estimatedMinutes}, ${sqlJson(a.topics)}) ON CONFLICT (id) DO NOTHING;`
    );
  }
  for (const qu of CURATED_QUESTIONS) {
    lines.push(
      `INSERT INTO public.assessment_questions (id, assessment_id, skill_id, question_type, difficulty, prompt, options, correct_answer, rubric_keywords, explanation, order_index) VALUES (${sqlStr(qu.id)}, ${sqlStr(qu.assessmentId)}, ${sqlStr(qu.skillId)}, ${sqlStr(qu.questionType)}, ${sqlStr(qu.difficulty)}, ${sqlStr(qu.prompt)}, ${sqlJson(qu.options)}, ${sqlStr(qu.correctAnswer)}, ${sqlJson(qu.rubricKeywords)}, ${sqlStr(qu.explanation)}, ${qu.orderIndex}) ON CONFLICT (id) DO NOTHING;`
    );
  }

  const outPath = path.resolve(process.cwd(), 'supabase/seed.sql');
  fs.writeFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
  console.log(`Generated ${outPath} (${lines.length} lines).`);
} finally {
  await server.close();
}
