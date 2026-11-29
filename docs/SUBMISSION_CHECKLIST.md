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
- [ ] Start local app (`npm run build && npm run start`) or open live Vercel URL
- [ ] Record a 3–5 minute 1080p screen recording walking through `docs/DEMO_AND_VIDEO_CHECKLIST.md`
- [ ] Upload MP4/WebM video to Google Drive
- [ ] Set Google Drive sharing access to **"Anyone with the link → Viewer"**
- [ ] Copy the Google Drive link

## 3. Update README Links & Push to Public GitHub Repo
- [ ] Paste the Google Drive video link into `README.md` under Section 10
- [ ] (Optional) Deploy to Vercel and paste the Live Demo URL into `README.md`
- [x] Create a **Public** GitHub repository (`https://github.com/rohanyadav0309-ctrl/CareerVector-AI`)
- [x] Push initial project and docs to `origin main`
- [ ] Commit your `README.md` Google Drive video link (and optional Vercel URL) edit and push to `origin main`
- [ ] Verify in an incognito browser that the GitHub repo is public and README screenshots + video link render cleanly

## 4. Submit on Unstop
- [ ] Paste the **Public GitHub Repository URL** on the Unstop competition portal
- [ ] Verify the repo contains source code, `README.md`, setup instructions, tech stack, AI tools disclosure, and Google Drive video link
