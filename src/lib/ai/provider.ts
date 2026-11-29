import { z } from 'zod';
import type { AiExecutionMode } from '@/types/domain';

export interface AiRunResult<T> {
  data: T;
  aiMode: AiExecutionMode;
  model: string;
  latencyMs: number;
  note?: string;
}

const userCallWindow = new Map<string, number[]>();

function checkRateLimit(rateKey: string, limitPerMinute = 30): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const timestamps = (userCallWindow.get(rateKey) ?? []).filter((t) => t > windowStart);
  if (timestamps.length >= limitPerMinute) {
    userCallWindow.set(rateKey, timestamps);
    return false;
  }
  timestamps.push(now);
  userCallWindow.set(rateKey, timestamps);
  return true;
}

export function isGeminiConfigured(): boolean {
  const providerPref = (process.env.AI_PROVIDER ?? 'gemini').toLowerCase();
  if (providerPref === 'demo') return false;
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return false;
  if (key.includes('your-google-gemini-api-key') || key === 'demo' || key.length < 15) {
    return false;
  }
  return true;
}

export function getAiStatusSummary(): {
  configured: boolean;
  activeMode: AiExecutionMode;
  model: string;
} {
  const configured = isGeminiConfigured();
  return {
    configured,
    activeMode: configured ? 'gemini-live' : 'demo-deterministic',
    model: configured ? process.env.GEMINI_MODEL || 'gemini-2.5-flash' : 'deterministic-career-engine-v1',
  };
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

export async function executeStructuredAiTask<TSchema extends z.ZodTypeAny>(params: {
  serviceName: string;
  rateLimitKey: string;
  systemInstruction: string;
  userPrompt: string;
  schema: TSchema;
  deterministicFallback: () => z.infer<TSchema>;
  temperature?: number;
}): Promise<AiRunResult<z.infer<TSchema>>> {
  const {
    serviceName,
    rateLimitKey,
    systemInstruction,
    userPrompt,
    schema,
    deterministicFallback,
    temperature = 0.25,
  } = params;

  const startedAt = Date.now();

  if (!isGeminiConfigured()) {
    const fallbackData = deterministicFallback();
    return {
      data: fallbackData,
      aiMode: 'demo-deterministic',
      model: 'deterministic-career-engine-v1',
      latencyMs: Date.now() - startedAt,
      note: 'Demo Mode: GEMINI_API_KEY is not configured; using profile-grounded deterministic intelligence.',
    };
  }

  if (!checkRateLimit(rateLimitKey)) {
    const fallbackData = deterministicFallback();
    return {
      data: fallbackData,
      aiMode: 'demo-deterministic',
      model: 'deterministic-career-engine-v1',
      latencyMs: Date.now() - startedAt,
      note: 'Rate-limit protection triggered; served deterministic fallback without dropping workflow.',
    };
  }

  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  let lastErrorMessage = 'Unknown Gemini API error';
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: AbortSignal.timeout(18_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        lastErrorMessage = `HTTP ${response.status}`;
        if ((response.status === 429 || response.status >= 500) && attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
          continue;
        }
        break;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };

      const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        lastErrorMessage = 'Empty Gemini candidate text';
        break;
      }

      const parsedJson: unknown = JSON.parse(extractJsonText(text));
      const validated = schema.safeParse(parsedJson);
      if (!validated.success) {
        lastErrorMessage = `Zod validation failed (${validated.error.issues[0]?.message ?? 'schema mismatch'})`;
        if (attempt < maxAttempts) continue;
        break;
      }

      const latencyMs = Date.now() - startedAt;
      console.info(
        `[AI:${serviceName}] mode=gemini-live model=${model} latencyMs=${latencyMs} tokensIn=${payload.usageMetadata?.promptTokenCount ?? 0} tokensOut=${payload.usageMetadata?.candidatesTokenCount ?? 0}`
      );

      return {
        data: validated.data,
        aiMode: 'gemini-live',
        model,
        latencyMs,
      };
    } catch (error) {
      lastErrorMessage = error instanceof Error ? error.message : 'Request failed';
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  console.warn(
    `[AI:${serviceName}] falling back to demo-deterministic (${lastErrorMessage})`
  );
  const fallbackData = deterministicFallback();
  return {
    data: fallbackData,
    aiMode: 'demo-deterministic',
    model: 'deterministic-career-engine-v1',
    latencyMs: Date.now() - startedAt,
    note: `Fallback to deterministic engine after Gemini error (${lastErrorMessage}).`,
  };
}
