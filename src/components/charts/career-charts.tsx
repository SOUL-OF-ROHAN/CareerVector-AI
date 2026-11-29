'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, CheckCircle2, CircleDot, AlertCircle } from 'lucide-react';
import type { ReadinessSnapshot, SkillGapAnalysis } from '@/types/domain';
import { formatDateShort } from '@/lib/utils';

export function CareerDnaRadarChart({
  data,
}: {
  data: Array<{ domain: string; score: number }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Add skills and interests to generate your Capability Radar.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart
          cx="50%"
          cy="50%"
          outerRadius="58%"
          margin={{ top: 16, right: 44, bottom: 16, left: 44 }}
          data={data}
        >
          <PolarGrid stroke="rgba(165, 180, 252, 0.2)" />
          <PolarAngleAxis
            dataKey="domain"
            tick={{ fill: '#CBD5E1', fontSize: 10.5 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: '#64748B', fontSize: 10 }}
          />
          <Radar
            name="Capability Signal"
            dataKey="score"
            stroke="#22D3EE"
            fill="#7565F6"
            fillOpacity={0.45}
            isAnimationActive={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0A1121',
              borderColor: 'rgba(165, 180, 252, 0.25)',
              borderRadius: '0.75rem',
              color: '#F8FAFC',
              fontSize: '12px',
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReadinessHistoryChart({ snapshots }: { snapshots: ReadinessSnapshot[] }) {
  const chartData = snapshots.map((s, idx) => ({
    label: snapshots.length <= 1 ? 'Baseline' : `S${idx + 1} · ${formatDateShort(s.createdAt).slice(0, 6)}`,
    overall: s.overallScore,
    skills: s.skillCoverageScore,
    assessments: s.assessmentScore,
  }));

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No readiness snapshots recorded yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="readinessFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7565F6" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 180, 252, 0.1)" />
          <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0A1121',
              borderColor: 'rgba(165, 180, 252, 0.25)',
              borderRadius: '0.75rem',
              color: '#F8FAFC',
              fontSize: '12px',
            }}
          />
          <Area
            type="monotone"
            dataKey="overall"
            name="Overall Readiness"
            stroke="#22D3EE"
            strokeWidth={2.5}
            fill="url(#readinessFill)"
            dot={{ r: 4, fill: '#22D3EE', stroke: '#080D19', strokeWidth: 2 }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReadinessBreakdownChart({ snapshot }: { snapshot: ReadinessSnapshot }) {
  const rows = [
    { metric: 'Skills', score: snapshot.skillCoverageScore, color: '#7565F6' },
    { metric: 'Assessments', score: snapshot.assessmentScore, color: '#22D3EE' },
    { metric: 'Projects', score: snapshot.projectScore, color: '#A5B4FC' },
    { metric: 'Evidence', score: snapshot.evidenceScore, color: '#34D399' },
    { metric: 'Roadmap', score: snapshot.roadmapScore, color: '#FBBF24' },
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(165, 180, 252, 0.1)" />
          <XAxis dataKey="metric" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0A1121',
              borderColor: 'rgba(165, 180, 252, 0.25)',
              borderRadius: '0.75rem',
              color: '#F8FAFC',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="score" name="Component Score" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {rows.map((entry) => (
              <Cell key={entry.metric} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillDependencyGraph({ analysis }: { analysis: SkillGapAnalysis | null }) {
  if (!analysis) {
    return (
      <p className="text-sm text-slate-400">
        Select a target career role to visualize prerequisite skill dependencies.
      </p>
    );
  }

  const allItems = [
    ...analysis.strongSkills,
    ...analysis.improvingSkills,
    ...analysis.criticalMissingSkills,
  ];
  const gapByName = new Map(allItems.map((i) => [i.skillName, i]));

  const nodesWithDeps = analysis.prerequisiteDependencies;
  if (nodesWithDeps.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        All skills for {analysis.roleTitle} can be learned directly in parallel without strict prerequisite chains.
      </p>
    );
  }

  const statusBadge = (name: string) => {
    const item = gapByName.get(name);
    if (!item) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300">
          <CircleDot className="h-3 w-3 text-slate-400" />
          {name}
        </span>
      );
    }
    if (item.gapLevel === 'Met') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-200">
          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
          {name} ({item.effectiveProficiency})
        </span>
      );
    }
    if (item.gapLevel === 'Critical Gap') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs text-rose-200">
          <AlertCircle className="h-3 w-3 text-rose-400" />
          {name} (Critical)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 text-xs text-amber-200">
        <CircleDot className="h-3 w-3 text-amber-400" />
        {name} ({item.gapLevel})
      </span>
    );
  };

  return (
    <div className="space-y-3">
      {nodesWithDeps.map((dep) => (
        <div
          key={dep.skill}
          className="flex flex-col gap-2 rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121]/80 p-3.5 sm:flex-row sm:items-center"
        >
          <div className="flex flex-wrap items-center gap-2">
            {dep.dependsOn.map((parent) => (
              <React.Fragment key={parent}>{statusBadge(parent)}</React.Fragment>
            ))}
          </div>
          <ArrowRight className="hidden h-4 w-4 shrink-0 text-[#22D3EE] sm:block" />
          <div className="flex items-center gap-2">{statusBadge(dep.skill)}</div>
        </div>
      ))}
    </div>
  );
}
