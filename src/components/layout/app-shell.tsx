'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  CalendarCheck,
  CheckSquare,
  Compass,
  Dna,
  FolderGit2,
  GitCompare,
  Layers,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Settings,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AiExecutionMode, StudentWorkspaceState } from '@/types/domain';
import { CAREER_MAP } from '@/lib/catalog/careers';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast-provider';

const NAV_GROUPS = [
  {
    label: 'Intelligence Hub',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/career-dna', label: 'Career DNA', icon: Dna },
      { href: '/onboarding', label: 'Onboarding Wizard', icon: Sparkles },
    ],
  },
  {
    label: 'Discovery & Diagnostics',
    items: [
      { href: '/careers', label: 'Career Explorer', icon: Compass },
      { href: '/careers/compare', label: 'Career What-If', icon: GitCompare },
      { href: '/assessments', label: 'Skill Assessment', icon: Activity },
      { href: '/skill-gaps', label: 'Skill Gap Analysis', icon: Target },
    ],
  },
  {
    label: 'Roadmap & Execution',
    items: [
      { href: '/roadmap', label: 'Learning Roadmap', icon: Map },
      { href: '/tasks', label: 'Daily Tasks', icon: CheckSquare },
      { href: '/projects', label: 'Project Explorer', icon: Layers },
      { href: '/portfolio', label: 'My Portfolio', icon: FolderGit2 },
    ],
  },
  {
    label: 'Readiness & Coaching',
    items: [
      { href: '/readiness', label: 'Career Readiness', icon: Award },
      { href: '/mentor', label: 'AI Career Mentor', icon: Bot },
      { href: '/weekly-review', label: 'Weekly Review', icon: CalendarCheck },
      { href: '/settings', label: 'Profile & Settings', icon: Settings },
    ],
  },
];

export function AppShell({
  workspace,
  aiMode,
  children,
}: {
  workspace: StudentWorkspaceState | null;
  aiMode?: AiExecutionMode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const targetRole = workspace?.profile.targetRoleId
    ? CAREER_MAP.get(workspace.profile.targetRoleId)
    : null;
  const latestReadiness =
    workspace?.readinessSnapshots[workspace.readinessSnapshots.length - 1]?.overallScore ?? null;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      toast({ title: 'Signed out cleanly', variant: 'info' });
      router.push('/auth');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#A5B4FC]/12 px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7565F6] to-[#22D3EE] text-white shadow-md shadow-[#7565F6]/25">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-[#F8FAFC]">
              CareerVector AI
            </span>
            <span className="block text-[11px] text-[#A5B4FC]">Career Intelligence</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#182644] hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Workspace Navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/careers' && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[#7565F6]/20 text-[#F8FAFC] border border-[#7565F6]/40'
                        : 'text-slate-300 hover:bg-[#111C32] hover:text-white border border-transparent'
                    )}
                  >
                    <Icon
                      className={cn('h-4 w-4 shrink-0', active ? 'text-[#22D3EE]' : 'text-slate-400')}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {workspace && (
        <div className="border-t border-[#A5B4FC]/12 p-4">
          <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3">
            <p className="truncate text-sm font-semibold text-[#F8FAFC]">
              {workspace.profile.fullName}
            </p>
            <p className="truncate text-xs text-slate-400">{workspace.profile.email}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {targetRole && <Badge variant="cyan">{targetRole.title}</Badge>}
              {workspace.profile.isDemoAccount && <Badge variant="amber">Synthetic Demo</Badge>}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 w-full justify-start text-slate-300 hover:text-rose-300"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="cv-mesh-bg min-h-screen bg-[#080D19] text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#A5B4FC]/12 bg-[#0A1121]/95 backdrop-blur-md lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[#A5B4FC]/15 bg-[#0A1121]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#A5B4FC]/12 bg-[#080D19]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#A5B4FC]/20 bg-[#111C32] p-2 text-slate-200 hover:bg-[#182644] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:flex sm:items-center sm:gap-2">
              <span className="text-xs font-medium text-slate-400">Target Track:</span>
              <span className="text-sm font-semibold text-[#F8FAFC]">
                {targetRole?.title ?? 'Exploring Options'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {latestReadiness !== null && (
              <Link href="/readiness">
                <Badge variant="emerald" className="cursor-pointer hover:opacity-90">
                  Readiness {latestReadiness}/100
                </Badge>
              </Link>
            )}
            <AiModeBadge mode={aiMode} />
          </div>
        </header>

        {workspace?.profile.isDemoAccount && (
          <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200 sm:px-6">
            <strong>Synthetic Demo Account Active:</strong> Exploring pre-seeded student journey (
            {workspace.profile.fullName}). All actions persist locally or you can register your own account.
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
