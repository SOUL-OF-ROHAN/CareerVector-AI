import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJsonBody, requireApiUser } from '@/lib/api/http';
import { repository } from '@/lib/db/repository';
import { runCareerMentorService } from '@/lib/ai/services';

const MentorQuestionSchema = z.object({
  conversationId: z.string().nullable().optional(),
  question: z.string().min(2, 'Enter a question for your mentor.').max(1200),
});

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');

    const conversations = await repository.listAiConversations(user.id);
    const activeConvId = conversationId || conversations[0]?.id || null;
    const messages = activeConvId
      ? await repository.getAiMessages(user.id, activeConvId)
      : [];

    return NextResponse.json({
      conversations,
      activeConversationId: activeConvId,
      messages,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await parseJsonBody(request, MentorQuestionSchema);

    const workspace = await repository.getWorkspaceState(user.id);
    const history = body.conversationId
      ? await repository.getAiMessages(user.id, body.conversationId)
      : [];

    const latestReadiness =
      workspace.readinessSnapshots[workspace.readinessSnapshots.length - 1] ?? null;

    const mentorResult = await runCareerMentorService({
      userId: user.id,
      question: body.question.trim(),
      profile: workspace.profile,
      education: workspace.education,
      skills: workspace.skills,
      matches: workspace.matches,
      gapAnalysis: workspace.latestGapAnalysis,
      roadmap: workspace.activeRoadmap,
      studentProjects: workspace.studentProjects,
      evidence: workspace.evidence,
      latestReadiness,
      history: history.map((m) => ({ role: m.role, content: m.content })),
    });

    const saved = await repository.appendMentorMessages({
      userId: user.id,
      conversationId: body.conversationId ?? null,
      roleId: workspace.profile.targetRoleId,
      userContent: body.question.trim(),
      assistantContent: mentorResult.reply,
      assistantMetadata: {
        aiMode: mentorResult.aiMode,
        model: mentorResult.model,
        actionableSteps: mentorResult.actionableSteps,
        referencedSkills: mentorResult.referencedSkills,
      },
    });

    return NextResponse.json({
      conversation: saved.conversation,
      userMessage: saved.userMessage,
      assistantMessage: saved.assistantMessage,
      note: mentorResult.note,
    }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
