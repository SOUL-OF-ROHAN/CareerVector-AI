import { test, expect } from '@playwright/test';

test.describe('CareerVector AI — Complete 17-Scenario Student Journey & Isolation', () => {
  test('executes full student onboarding, career discovery, assessment, gaps, roadmap, projects, portfolio, readiness, mentor, review, auth persistence, and multi-user isolation', async ({
    page,
    browser,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const uniqueId = Date.now();
    const emailA = `student.a.${uniqueId}@test.edu`;
    const emailB = `student.b.${uniqueId}@test.edu`;
    const password = 'Password123!';

    // 1. Landing page & invalid login check
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Turn career confusion/i })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/01-landing.png', fullPage: false });

    await page.goto('/auth');
    await page.fill('#email', 'nonexistent@test.edu');
    await page.fill('#password', 'wrongpass');
    await page.locator('form').getByRole('button', { name: /^Sign In$/i }).click();
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();

    // 2. Register Student A
    await page.getByRole('button', { name: /Create Account/i }).click();
    await page.fill('#fullName', 'Aarav Test');
    await page.fill('#email', emailA);
    await page.fill('#password', password);
    await page.getByRole('button', { name: /Register & Start Onboarding/i }).click();
    await page.waitForURL('**/onboarding');

    // 3. Complete 7-Step Onboarding (Skills: Python, C Programming, Java; Interests: Cybersecurity, AI; Target: SOC Analyst L1)
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 1 -> 2
    await page.getByRole('button', { name: /\+ Python/i }).click();
    await page.getByRole('button', { name: /\+ C Programming/i }).click();
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 2 -> 3
    await expect(page.getByText('Python')).toBeVisible();
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 3 -> 4
    await page.getByRole('button', { name: /^Cybersecurity$/i }).click();
    await page.getByRole('button', { name: /^Artificial Intelligence$/i }).click();
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 4 -> 5
    await page.locator('select').first().selectOption('20000000-0000-4000-8000-000000000010'); // SOC Analyst L1
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 5 -> 6
    await page.getByRole('button', { name: /Save & Continue/i }).click(); // Step 6 -> 7
    await page.getByRole('button', { name: /Generate Career DNA Report/i }).click();
    await page.waitForURL('**/career-dna');

    await expect(page.getByText(/Self-Reported vs Objectively Assessed Skills/i)).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/02-career-dna.png', fullPage: false });

    // 4. Discover Career Matches (/careers)
    await page.goto('/careers');
    await expect(page.getByText(/Your Top 3 Career Matches/i)).toBeVisible();
    await expect(page.getByText('SOC Analyst L1').first()).toBeVisible();

    // 5. Compare Career Roles (/careers/compare)
    await page.goto('/careers/compare');
    await expect(page.getByText(/What-If Simulation Summary/i)).toBeVisible();

    // 6 & 7. Start & Submit Assessment (/assessments)
    await page.goto('/assessments');
    await page.getByRole('button', { name: /Launch Adaptive Assessment/i }).click();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();

    // Answer all questions sequentially
    for (let step = 0; step < 8; step++) {
      const optionBtns = page.locator('main button.text-left');
      const count = await optionBtns.count();
      if (count > 0) {
        await optionBtns.first().click();
      } else {
        const textarea = page.locator('main textarea');
        if ((await textarea.count()) > 0) {
          await textarea.fill(
            'A false positive triggers from flawed rule logic, whereas a benign true positive is authorized activity; verify context and document evidence in the ticket.'
          );
        }
      }
      const submitBtn = page.getByRole('button', { name: /Submit Assessment/i });
      if ((await submitBtn.count()) > 0) {
        await submitBtn.click();
        break;
      }
      await page.getByRole('button', { name: /Next Question/i }).click();
    }
    await expect(page.getByText(/Assessment Complete/i)).toBeVisible();
    await expect(page.getByText(/Question-by-Question Explanations/i)).toBeVisible();

    // 8. Check Skill Gap Analysis (/skill-gaps)
    await page.goto('/skill-gaps');
    await expect(page.getByText(/Priority Learning Order/i)).toBeVisible();
    await expect(page.getByText(/Skill Prerequisite Dependency Graph/i)).toBeVisible();

    // 9 & 10. Generate/Inspect Roadmap, complete task, postpone task, recalculate (/roadmap & /tasks)
    await page.goto('/roadmap');
    await expect(page.getByText(/SOC Analyst L1/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Mark Complete/i }).first().click();
    await expect(page.getByRole('button', { name: /Completed ✓/i }).first()).toBeVisible();
    await page.getByRole('button', { name: /Postpone/i }).first().click();
    await page.getByRole('button', { name: /Recalculate Roadmap/i }).click();
    await expect(page.getByText(/Recalculated plan/i)).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: 'docs/screenshots/03-roadmap.png', fullPage: false });

    await page.goto('/tasks');
    await expect(page.getByRole('heading', { name: /Daily Learning Tasks/i })).toBeVisible();

    // 11. Recommend & Start Project (/projects)
    await page.goto('/projects');
    await page.getByRole('button', { name: /Start Project/i }).first().click();
    await expect(page.getByRole('button', { name: /Mark Completed/i }).first()).toBeVisible();

    // 12. Submit Portfolio Evidence (/portfolio)
    await page.goto('/portfolio');
    await page.fill('input[placeholder*="Python SSH"]', 'Auth Log Analyzer Lab');
    await page.fill('input[placeholder*="github.com"]', 'https://github.com/octocat/Hello-World');
    await page.getByRole('button', { name: /Record Evidence/i }).click();
    await expect(page.getByText('Auth Log Analyzer Lab').first()).toBeVisible({ timeout: 15000 });

    // 13. Recalculate & Verify Readiness (/readiness)
    await page.goto('/readiness');
    await page.getByRole('button', { name: /Save Weights & Snapshot/i }).click();
    await expect(page.getByText(/Transparency Notice/i)).toBeVisible();

    // 14. Ask Contextual AI Mentor (/mentor)
    await page.goto('/mentor');
    await page.getByRole('button', { name: /What should I learn today\?/i }).click();
    await expect(page.getByText(/Actionable Next Steps/i).first()).toBeVisible();

    // 15. Generate Weekly Review (/weekly-review)
    await page.goto('/weekly-review');
    await page.getByRole('button', { name: /Generate Weekly Review/i }).first().click();
    await expect(page.getByText(/Weekly Progress Synthesis/i).first()).toBeVisible();

    // Check Dashboard & Mobile Responsiveness
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/dashboard');
    await expect(page.getByText(/Welcome back, Aarav Test/i)).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/04-dashboard.png', fullPage: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(/Welcome back, Aarav Test/i)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });

    // Capture one Student A task ID via API before logout to test Student B isolation
    const meA = await page.evaluate(async () => {
      const r = await fetch('/api/auth/me');
      return r.json();
    });
    const studentATaskId: string = meA.workspace.activeRoadmap.phases[0].tasks[0].id;
    const studentAEvidenceId: string = meA.workspace.evidence[0].id;

    // 16. Log out and log back in, verifying persistence
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await page.waitForURL('**/auth');
    await page.fill('#email', emailA);
    await page.fill('#password', password);
    await page.locator('form').getByRole('button', { name: /^Sign In$/i }).click();
    await page.waitForURL('**/dashboard');
    await expect(page.getByText(/Welcome back, Aarav Test/i)).toBeVisible();

    // 17. Verify Student B cannot access or mutate Student A's records
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto('/auth?mode=register');
    await pageB.fill('#fullName', 'Student B');
    await pageB.fill('#email', emailB);
    await pageB.fill('#password', password);
    await pageB.getByRole('button', { name: /Register & Start Onboarding/i }).click();
    await pageB.waitForURL('**/onboarding');

    const isolationChecks = await pageB.evaluate(
      async ({ taskId, evidenceId }) => {
        const taskPatch = await fetch(`/api/roadmap/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'completed' }),
        });
        const evDel = await fetch(`/api/portfolio/${evidenceId}`, {
          method: 'DELETE',
        });
        const meB = await fetch('/api/auth/me').then((r) => r.json());
        return {
          taskStatus: taskPatch.status,
          evDeleteStatus: evDel.status,
          bEvidenceCount: meB.workspace.evidence.length,
        };
      },
      { taskId: studentATaskId, evidenceId: studentAEvidenceId }
    );

    expect(isolationChecks.taskStatus).toBe(403);
    expect(isolationChecks.evDeleteStatus).toBe(403);
    expect(isolationChecks.bEvidenceCount).toBe(0);

    await contextB.close();
    expect(pageErrors).toEqual([]);
  });
});
