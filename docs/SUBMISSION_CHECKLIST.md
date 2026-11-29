# UnsaidTalks Hackathon — Final Submission Checklist

Follow these exact manual steps before submitting on Unstop:

## 1. Pre-Push Code & Secrets Verification
- [x] `npm run typecheck` passes (`exit 0`)
- [x] `npm run lint` passes (`exit 0`)
- [x] `npm test` passes (Vitest unit + multi-tenant isolation tests)
- [x] `npm run build` succeeds cleanly
- [x] `npm run test:e2e` passes all 17 scenarios in Chrome
- [x] `.env.example` uses placeholders only; `.env*` and `.data/` are excluded by `.gitignore`
- [x] No API keys, passwords, or private tokens exist in tracked files
- [x] `docs/screenshots/` contains verified screenshots of Landing, Auth, Dashboard, Career DNA, Career Explorer, Assessment, Skill Gaps, Roadmap, Projects, Portfolio, AI Mentor, Weekly Review, and Career Readiness

## 2. Record & Upload Mandatory Demo Video
- [x] Start local app (`npm run build && npm run start`) or open live Vercel URL
- [x] Record a complete working walkthrough video of the platform
- [x] Upload video to Google Drive (`https://drive.google.com/file/d/1-8QBmBMiLyd0oh3ytI5kuUMjkcI-Hn79/view?usp=drive_link`) and YouTube (`https://youtu.be/KXq4HXZNHRY`)
- [x] Set Google Drive sharing access to **"Anyone with the link → Viewer"**
- [x] Copy and link video URLs

## 3. Update README Links & Push to Public GitHub Repo
- [x] Paste the Google Drive and YouTube demo video links into `README.md` under Section 10
- [ ] (Optional) Deploy to Vercel and paste the Live Demo URL into `README.md`
- [x] Create a **Public** GitHub repository (`https://github.com/rohanyadav0309-ctrl/CareerVector-AI`)
- [x] Push initial project and docs to `origin main`
- [x] Commit `README.md` Google Drive & YouTube video links and push to `origin main`
- [ ] Verify in an incognito browser that the GitHub repo is public and README screenshots + video link render cleanly

## 4. Submit on Unstop
- [ ] Paste the **Public GitHub Repository URL** on the Unstop competition portal
- [ ] Verify the repo contains source code, `README.md`, setup instructions, tech stack, AI tools disclosure, and Google Drive video link
