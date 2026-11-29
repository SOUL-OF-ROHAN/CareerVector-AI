import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  CheckCircle2,
  Compass,
  Dna,
  FolderGit2,
  Layers,
  Map,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const CORE_QUESTIONS = [
  { q: 'Where do I currently stand?', engine: 'Career DNA Engine', icon: Dna },
  { q: 'Which career paths match my interests and abilities?', engine: 'Career Match Engine', icon: Compass },
  { q: 'What skills am I missing?', engine: 'Skill Gap Intelligence', icon: Target },
  { q: 'What should I learn next?', engine: 'Adaptive Learning Roadmap', icon: Map },
  { q: 'Which projects should I build?', engine: 'Project Recommendation Engine', icon: Layers },
  { q: 'How close am I to becoming industry-ready?', engine: 'Proof-of-Skill & Readiness', icon: Award },
];

const FIVE_SYSTEMS = [
  {
    code: 'A',
    title: 'Career DNA Engine',
    desc: 'Synthesizes education, self-reported skills + provenance, interests, and verified evidence into a live student capability fingerprint.',
    accent: 'text-[#A5B4FC]',
  },
  {
    code: 'B',
    title: 'Career Match Engine',
    desc: 'Transparent weighted scoring across 15 curated technology roles—explaining matching strengths, missing skills, and first actions.',
    accent: 'text-[#22D3EE]',
  },
  {
    code: 'C',
    title: 'Skill Gap Intelligence',
    desc: 'Separates unverified claims from assessment-verified proficiency, mapping prerequisite dependencies before advanced study.',
    accent: 'text-[#7565F6]',
  },
  {
    code: 'D',
    title: 'Adaptive Learning Roadmap',
    desc: 'Generates weekly time-budgeted phases, daily tasks, revision checkpoints, and dynamic recalculation when schedules slip.',
    accent: 'text-emerald-400',
  },
  {
    code: 'E',
    title: 'Proof-of-Skill & Readiness',
    desc: 'Tracks assessments, GitHub repositories, labs, and deployments to calculate an explainable Readiness Score over time.',
    accent: 'text-amber-300',
  },
];

export default function LandingPage() {
  return (
    <div className="cv-mesh-bg min-h-screen bg-[#080D19] text-[#F8FAFC]">
      <header className="sticky top-0 z-30 border-b border-[#A5B4FC]/12 bg-[#080D19]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7565F6] to-[#22D3EE] text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight">CareerVector AI</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <Link href="/careers" className="hover:text-white">
              Career Explorer
            </Link>
            <a href="#systems" className="hover:text-white">
              Intelligence Engine
            </a>
            <a href="#workflow" className="hover:text-white">
              Live Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/auth">Sign In</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/auth?mode=register">
                Start Free
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="cyan" className="mb-4">
                <Sparkles className="h-3 w-3" />
                Career Intelligence Engine · Explainable AI Guidance
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
                Turn career confusion into an{' '}
                <span className="bg-gradient-to-r from-[#A5B4FC] via-[#22D3EE] to-[#7565F6] bg-clip-text text-transparent">
                  evidence-backed engineering roadmap.
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                CareerVector AI evaluates your education, self-reported vs verified skills, weekly
                schedule, and portfolio artifacts across five connected engines—so you always know
                where you stand and what to execute next.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button size="lg" asChild>
                  <Link href="/auth">
                    Launch Interactive Demo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="secondary" size="lg" asChild>
                  <Link href="/careers">Explore 15 Tech Careers</Link>
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap gap-6 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Never confuses self-claims with verified assessments
                </span>
                <span className="flex items-center gap-1.5">
                  <Bot className="h-4 w-4 text-[#22D3EE]" />
                  Grounded Gemini AI + honest deterministic fallback
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-[#7565F6]/30 p-1">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="default">Live Career Intelligence Preview</Badge>
                    <span className="text-xs text-slate-400">2nd Year CS · 10h/wk</span>
                  </div>
                  <CardTitle className="mt-2 text-lg">SOC Analyst L1 · Readiness Snapshot</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
                      <p className="text-xs text-slate-400">Top Role Alignment</p>
                      <p className="mt-1 text-2xl font-bold text-[#22D3EE]">84%</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">Transparent weighted score</p>
                    </div>
                    <div className="rounded-lg border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
                      <p className="text-xs text-slate-400">Priority Prerequisite</p>
                      <p className="mt-1 text-base font-semibold text-[#F8FAFC]">Networking & Linux</p>
                      <p className="mt-0.5 text-[11px] text-amber-300">Required before SIEM</p>
                    </div>
                  </div>
                  <div className="space-y-2 rounded-lg border border-[#A5B4FC]/12 bg-[#0A1121] p-3.5 text-xs">
                    <p className="font-semibold text-[#A5B4FC]">Smart Next Action</p>
                    <p className="text-slate-200">
                      Complete &ldquo;Linux Auth Log Brute-Force Detector&rdquo; Milestone 1 and run the
                      SOC Analyst L1 Diagnostic Check to convert self-reported Python into verified proof.
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <FolderGit2 className="h-3.5 w-3.5 text-[#7565F6]" />
                      Proof-of-Skill Timeline Synced
                    </span>
                    <Link href="/auth" className="font-medium text-[#22D3EE] hover:underline">
                      Try Demo Account →
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Six Questions */}
        <section id="workflow" className="border-y border-[#A5B4FC]/10 bg-[#0B1222]/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight">Six Questions Every Student Deserves Answered</h2>
              <p className="mt-2 text-sm text-slate-400">
                Built around measurable evidence and explainable formulas—not generic checklists.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_QUESTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.q} className="cv-glass-interactive">
                    <CardContent className="flex items-start gap-3.5 p-5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7565F6]/15 text-[#22D3EE]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#F8FAFC]">{item.q}</p>
                        <p className="mt-1 text-xs text-[#A5B4FC]">Powered by {item.engine}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Five Connected Systems */}
        <section id="systems" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Five Connected Intelligence Systems</h2>
              <p className="mt-1 text-sm text-slate-400">
                One shared student profile updates matches, skill gaps, roadmaps, and readiness in real time.
              </p>
            </div>
            <Button variant="cyan" asChild>
              <Link href="/auth">Open Full Platform</Link>
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {FIVE_SYSTEMS.map((sys) => (
              <Card key={sys.code} className="flex flex-col justify-between p-5">
                <div>
                  <span className={`text-xs font-bold uppercase tracking-wider ${sys.accent}`}>
                    System {sys.code}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-[#F8FAFC]">{sys.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{sys.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Synced via Unified Profile
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
