import React from 'react';
import { Sparkles, Cpu, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Badge } from './badge';
import type { AiExecutionMode } from '@/types/domain';

export function AiModeBadge({ mode }: { mode?: AiExecutionMode | string | null }) {
  const isLive = mode === 'gemini-live';
  return (
    <Badge
      variant={isLive ? 'cyan' : 'default'}
      title={
        isLive
          ? 'Generated live via server-side Google Gemini API with Zod schema validation.'
          : 'Demo Mode: Deterministic Career Intelligence Engine (add GEMINI_API_KEY in .env.local for live Gemini).'
      }
    >
      {isLive ? <Sparkles className="h-3 w-3" /> : <Cpu className="h-3 w-3" />}
      {isLive ? 'Gemini Live AI' : 'Demo Mode · Deterministic AI'}
    </Badge>
  );
}

export function VerificationBadge({
  status,
}: {
  status: 'self_submitted' | 'assessment_verified' | 'github_api_verified' | 'unverified';
}) {
  if (status === 'assessment_verified') {
    return (
      <Badge variant="emerald">
        <ShieldCheck className="h-3 w-3" />
        Assessment Verified
      </Badge>
    );
  }
  if (status === 'github_api_verified') {
    return (
      <Badge variant="cyan">
        <ShieldCheck className="h-3 w-3" />
        GitHub API Verified
      </Badge>
    );
  }
  return (
    <Badge variant="amber">
      <AlertTriangle className="h-3 w-3" />
      Self-Submitted (Unverified)
    </Badge>
  );
}

export function InfoTooltip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center">
      <span
        tabIndex={0}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-slate-600 text-[10px] font-semibold text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#22D3EE]"
        aria-label={text}
      >
        ?
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 hidden w-64 -translate-x-1/2 rounded-lg border border-[#A5B4FC]/25 bg-[#080D19] p-2.5 text-xs font-normal text-slate-200 shadow-xl group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}
