'use client';

import React, { useEffect, useState } from 'react';
import { Bot, MessageSquarePlus, Send, Sparkles, User } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ErrorState, PageSkeleton } from '@/components/ui/state-blocks';
import { AiModeBadge } from '@/components/ui/ai-mode-badge';
import { useWorkspace } from '@/hooks/use-workspace';
import { useToast } from '@/components/ui/toast-provider';
import { formatDateShort } from '@/lib/utils';
import type { AiConversation, AiMessage } from '@/types/domain';

const QUICK_PROMPTS = [
  'What should I learn today?',
  'Why is my #1 priority gap important?',
  'Which project should I build next?',
  'How can I improve my assessment score?',
  'Am I falling behind my roadmap?',
  'What should I do this week?',
];

export default function MentorPage() {
  const { workspace, aiStatus, loading: wsLoading } = useWorkspace();
  const { toast } = useToast();

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMentor(convId?: string | null) {
    setLoading(true);
    setError(null);
    try {
      const qs = convId ? `?conversationId=${encodeURIComponent(convId)}` : '';
      const res = await fetch(`/api/mentor${qs}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load AI Career Mentor');
      setConversations(json.conversations ?? []);
      setActiveConvId(json.activeConversationId ?? null);
      setMessages(json.messages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load mentor');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (wsLoading || !workspace) return;
    let active = true;
    fetch('/api/mentor', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load AI Career Mentor');
        return json;
      })
      .then((json) => {
        if (!active) return;
        setConversations(json.conversations ?? []);
        setActiveConvId(json.activeConversationId ?? null);
        setMessages(json.messages ?? []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load mentor');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wsLoading, workspace]);

  async function sendQuestion(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setSending(true);
    try {
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConvId,
          question: clean,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: 'Mentor request failed', description: json.error, variant: 'error' });
        return;
      }
      setQuestion('');
      setActiveConvId(json.conversation.id);
      setMessages((prev) => [...prev, json.userMessage, json.assistantMessage]);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === json.conversation.id);
        return exists
          ? prev.map((c) => (c.id === json.conversation.id ? json.conversation : c))
          : [json.conversation, ...prev];
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell workspace={workspace} aiMode={aiStatus?.activeMode}>
      {wsLoading || loading ? (
        <PageSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadMentor(activeConvId)} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="cyan">
                  <Bot className="h-3 w-3" />
                  Contextual Career Mentor
                </Badge>
                <AiModeBadge mode={aiStatus?.activeMode} />
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">AI Career Mentor</h1>
              <p className="mt-1 text-sm text-slate-400">
                Grounded in your live skills, gaps, active roadmap tasks, projects, and readiness metrics.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setActiveConvId(null);
                setMessages([]);
              }}
            >
              <MessageSquarePlus className="h-4 w-4" />
              New Session
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Sidebar History + Quick Prompts */}
            <div className="space-y-4 lg:col-span-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Quick Context Prompts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {QUICK_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={sending}
                      onClick={() => sendQuestion(p)}
                      className="w-full rounded-lg border border-[#A5B4FC]/18 bg-[#0A1121] px-3 py-2 text-left text-xs text-slate-200 transition hover:border-[#22D3EE] hover:text-white"
                    >
                      {p}
                    </button>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Conversation History</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {conversations.length === 0 ? (
                    <p className="text-xs text-slate-400">No saved conversations yet.</p>
                  ) : (
                    conversations.map((conv) => (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => void loadMentor(conv.id)}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                          activeConvId === conv.id
                            ? 'border-[#7565F6] bg-[#7565F6]/20 text-white'
                            : 'border-[#A5B4FC]/12 bg-[#0A1121] text-slate-300 hover:border-[#A5B4FC]/30'
                        }`}
                      >
                        <p className="truncate font-medium">{conv.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateShort(conv.updatedAt)}
                        </p>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Active Conversation */}
            <Card className="flex flex-col lg:col-span-8">
              <CardHeader className="border-b border-[#A5B4FC]/12">
                <CardTitle className="text-base">Profile-Grounded Guidance</CardTitle>
                <CardDescription>
                  Never fabricates job openings, salaries, or external resource URLs.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="max-h-[480px] space-y-4 overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#A5B4FC]/20 p-6 text-center text-sm text-slate-400">
                      <Sparkles className="mx-auto mb-2 h-6 w-6 text-[#22D3EE]" />
                      Ask a question or click any Quick Prompt on the left to get profile-specific guidance.
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex gap-3 ${
                          msg.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl border p-4 text-sm ${
                            msg.role === 'user'
                              ? 'border-[#7565F6]/45 bg-[#7565F6]/20 text-white'
                              : 'border-[#A5B4FC]/15 bg-[#0A1121] text-slate-200'
                          }`}
                        >
                          <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-400">
                            {msg.role === 'user' ? (
                              <>
                                <User className="h-3.5 w-3.5 text-[#A5B4FC]" />
                                <span>You</span>
                              </>
                            ) : (
                              <>
                                <Bot className="h-3.5 w-3.5 text-[#22D3EE]" />
                                <span>CareerVector Mentor</span>
                                {msg.metadata.aiMode && <AiModeBadge mode={msg.metadata.aiMode} />}
                              </>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                          {msg.metadata.actionableSteps && msg.metadata.actionableSteps.length > 0 && (
                            <div className="mt-3 rounded-xl border border-[#22D3EE]/20 bg-[#080D19] p-3 text-xs">
                              <p className="font-semibold text-[#22D3EE]">Actionable Next Steps</p>
                              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-300">
                                {msg.metadata.actionableSteps.map((step) => (
                                  <li key={step}>{step}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {msg.metadata.referencedSkills && msg.metadata.referencedSkills.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {msg.metadata.referencedSkills.map((sk) => (
                                <Badge key={sk} variant="slate">
                                  {sk}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendQuestion(question);
                  }}
                  className="flex gap-2 border-t border-[#A5B4FC]/12 pt-4"
                >
                  <Input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask: What should I learn today? Am I behind my roadmap?"
                    disabled={sending}
                  />
                  <Button type="submit" disabled={sending || !question.trim()}>
                    <Send className="h-4 w-4" />
                    {sending ? 'Thinking...' : 'Ask'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
