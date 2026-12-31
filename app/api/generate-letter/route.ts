import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { generateFallbackLetter } from '@/lib/ai/fallback-letter';
import {
  buildComplaintPrompt,
  generateLetterWithGemini,
  logGeminiEvent,
  SAFE_FALLBACK_MESSAGES,
  type FallbackReason,
} from '@/lib/ai/gemini';
import {
  buildRateLimitHeaders,
  getClientIp,
  getRatelimit,
} from '@/lib/rate-limit';
import { generateLetterSchema } from '@/lib/validation/complaint-schema';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 32 * 1024; // 32 KB (comfortably holds 3000 Hindi UTF-8 chars + JSON framing)

async function readJsonBodyWithLimit(
  req: Request,
  maxBytes: number
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string }
> {
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: 'Request body is too large.',
      };
    }
  }

  if (!req.body) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON body.',
    };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return {
          ok: false,
          status: 413,
          error: 'Request body is too large.',
        };
      }
      chunks.push(value);
    }
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Failed to read request body.',
    };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8').decode(merged);
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON body.',
    };
  }
}

export async function POST(req: Request) {
  const requestId = randomUUID();
  const withRequestId = (headers: HeadersInit = {}): HeadersInit => ({
    ...headers,
    'X-Request-Id': requestId,
  });

  const ratelimit = getRatelimit();
  if (!ratelimit) {
    logGeminiEvent('error', {
      event: 'ratelimit_not_configured',
      requestId,
    });
    return NextResponse.json(
      { error: 'Service temporarily unavailable. Please try again later.' },
      { status: 503, headers: withRequestId() }
    );
  }

  const clientIp = getClientIp(req);
  let rateLimitHeaders: HeadersInit;

  try {
    const rateLimitResult = await ratelimit.limit(clientIp);
    const { success, limit, remaining, reset, pending } = rateLimitResult;

    // Best-effort flush for any background Upstash promises
    if (pending) {
      pending.catch(() => undefined);
    }

    if (!success) {
      rateLimitHeaders = withRequestId(
        buildRateLimitHeaders(limit, remaining, reset, true)
      );
      return NextResponse.json(
        { error: 'Too many requests. Please wait before trying again.' },
        { status: 429, headers: rateLimitHeaders }
      );
    }

    rateLimitHeaders = withRequestId(
      buildRateLimitHeaders(limit, remaining, reset)
    );
  } catch {
    logGeminiEvent('error', {
      event: 'ratelimit_check_failed',
      requestId,
    });
    return NextResponse.json(
      { error: 'Service temporarily unavailable. Please try again later.' },
      { status: 503, headers: withRequestId() }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(req, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status, headers: rateLimitHeaders }
    );
  }

  const body = bodyResult.data;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Request body must be a JSON object.' },
      { status: 400, headers: rateLimitHeaders }
    );
  }

  const parsed = generateLetterSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));

    return NextResponse.json(
      {
        error: details[0]?.message || 'Invalid request payload.',
        details,
      },
      { status: 400, headers: rateLimitHeaders }
    );
  }

  const { department, name, phone, address, problem, urgency, lang } = parsed.data;

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    let fallbackReason: FallbackReason = 'not_configured';

    if (apiKey) {
      const prompt = buildComplaintPrompt(parsed.data);

      const result = await generateLetterWithGemini({
        apiKey,
        prompt,
        requestId,
      });

      if (result.ok) {
        return NextResponse.json(
          { letter: result.letter, modelUsed: result.modelUsed },
          { headers: rateLimitHeaders }
        );
      }

      fallbackReason = result.reason;
    } else {
      logGeminiEvent('warn', {
        event: 'gemini_not_configured',
        requestId,
        category: 'not_configured',
      });
    }

    // Single fallback execution when Gemini is unconfigured, fails, or returns an unusable response
    const fallbackLetter = generateFallbackLetter({
      department,
      name,
      phone,
      address,
      problem,
      urgency,
      lang,
    });

    return NextResponse.json(
      {
        letter: fallbackLetter,
        isFallback: true,
        fallbackReason,
        message: SAFE_FALLBACK_MESSAGES[fallbackReason],
      },
      { headers: rateLimitHeaders }
    );
  } catch {
    logGeminiEvent('error', {
      event: 'unexpected_handler_error',
      requestId,
      category: 'unexpected_error',
    });
    return NextResponse.json(
      { error: 'An unexpected server error occurred.' },
      { status: 500, headers: rateLimitHeaders }
    );
  }
}
