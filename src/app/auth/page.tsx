'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BarChart3, Cpu, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast-provider';

const AuthFormSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  fullName: z.string().optional(),
});

type AuthFormValues = z.infer<typeof AuthFormSchema>;

function AuthFormInner() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(AuthFormSchema),
    defaultValues: { email: '', password: '', fullName: '' },
  });

  async function onSubmit(values: AuthFormValues) {
    setServerError(null);
    if (mode === 'register' && (!values.fullName || values.fullName.trim().length < 2)) {
      setServerError('Please enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || 'Authentication failed.');
        return;
      }
      toast({
        title: mode === 'register' ? 'Account created!' : 'Welcome back!',
        description:
          mode === 'register'
            ? 'Complete your 7-step Career DNA onboarding next.'
            : 'Loading your Career Intelligence workspace.',
        variant: 'success',
      });
      if (mode === 'register' || !data.onboardingCompleted) {
        router.push('/onboarding');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch {
      setServerError('Network error while contacting authentication server.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(demoEmail: string) {
    setDemoLoading(demoEmail);
    setServerError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || 'Demo login failed.');
        return;
      }
      toast({
        title: 'Synthetic Demo Session Active',
        description: 'Explore pre-seeded onboarding, roadmap, gaps, and mentor.',
        variant: 'info',
      });
      router.push('/dashboard');
      router.refresh();
    } finally {
      setDemoLoading(null);
    }
  }

  return (
    <div className="cv-mesh-bg flex min-h-screen flex-col justify-center bg-[#080D19] px-4 py-10 text-[#F8FAFC]">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7565F6] to-[#22D3EE] text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">CareerVector AI</span>
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/careers">Browse Careers</Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          <Card className="md:col-span-7">
            <CardHeader>
              <div className="mb-3 flex gap-2 rounded-lg bg-[#0A1121] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setServerError(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                    mode === 'login'
                      ? 'bg-[#7565F6] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setServerError(null);
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                    mode === 'register'
                      ? 'bg-[#7565F6] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
              <CardTitle className="text-xl">
                {mode === 'register' ? 'Create Your Student Profile' : 'Sign In to Your Workspace'}
              </CardTitle>
              <CardDescription>
                {mode === 'register'
                  ? 'Start fresh with the 7-step Career DNA onboarding wizard.'
                  : 'Resume your saved roadmap, assessments, portfolio, and mentor history.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label htmlFor="fullName" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <Input
                      id="fullName"
                      placeholder="e.g., Rohan Yadav"
                      {...register('fullName')}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="student@university.edu"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Minimum 6 characters"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                  )}
                </div>

                {serverError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
                  >
                    {serverError}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting
                    ? 'Processing...'
                    : mode === 'register'
                      ? 'Register & Start Onboarding'
                      : 'Sign In'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-4 md:col-span-5">
            <Card className="border-[#22D3EE]/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="cyan">
                    <Sparkles className="h-3 w-3" />
                    Hackathon Live Evaluation
                  </Badge>
                </div>
                <CardTitle className="mt-2 text-base">Instant Synthetic Demo Accounts</CardTitle>
                <CardDescription>
                  Clearly labeled synthetic students demonstrating two completely different career tracks.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    Aarav Sharma · SOC Analyst L1
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    B.Tech CS (2nd Year) · Python, C, Java · Cybersecurity & AI · 10 hrs/wk · 12 weeks
                  </p>
                  <Button
                    variant="cyan"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemoLogin('demo-soc@careervector.local')}
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    {demoLoading === 'demo-soc@careervector.local'
                      ? 'Signing into Demo...'
                      : 'Launch SOC Analyst L1 Demo'}
                  </Button>
                </div>

                <div className="rounded-xl border border-[#A5B4FC]/15 bg-[#0A1121] p-3.5">
                  <p className="text-sm font-semibold text-[#F8FAFC]">
                    Priya Nair · AI / ML Engineer
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    B.Tech CS (2nd Year) · Python, Basic Math, SQL · AI & ML · 10 hrs/wk · 12 weeks
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3 w-full"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemoLogin('demo-aiml@careervector.local')}
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    {demoLoading === 'demo-aiml@careervector.local'
                      ? 'Signing into Demo...'
                      : 'Launch AI / ML Engineer Demo'}
                  </Button>
                </div>

                <p className="flex items-start gap-2 text-[11px] text-slate-400">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  Isolated multi-tenant storage: every account strictly accesses only its own records.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#080D19]" />}>
      <AuthFormInner />
    </Suspense>
  );
}
