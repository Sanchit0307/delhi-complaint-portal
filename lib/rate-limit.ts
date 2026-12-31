import 'server-only';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { isIP } from 'node:net';

export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW = '60 s';
export const RATE_LIMIT_PREFIX = 'delhi-portal:generate-letter';

let cachedRatelimit: Ratelimit | null = null;

export function getRatelimit(): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    return null;
  }

  if (!cachedRatelimit) {
    const redis = new Redis({ url, token });
    cachedRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW),
      prefix: RATE_LIMIT_PREFIX,
      analytics: false,
    });
  }

  return cachedRatelimit;
}

/**
 * Safely extracts the client IP address using Vercel's edge-managed headers.
 * - Prefers `x-vercel-forwarded-for` (set/overwritten by Vercel edge).
 * - Falls back to `x-real-ip` (also managed by Vercel edge).
 * - Uses `x-forwarded-for` ONLY when running on Vercel (`VERCEL === '1'`).
 * - Ignores arbitrary client-supplied headers (`x-client-ip`, `cf-connecting-ip`, etc.).
 * - Validates format with `node:net`'s `isIP()` to reject malformed/injected key values.
 * - Falls back to a shared `'unknown'` bucket rather than bypassing rate limits.
 */
export function getClientIp(req: Request): string {
  const candidates = [
    req.headers.get('x-vercel-forwarded-for')?.split(',')[0],
    req.headers.get('x-real-ip'),
    process.env.VERCEL === '1'
      ? req.headers.get('x-forwarded-for')?.split(',')[0]
      : undefined,
  ];

  for (const raw of candidates) {
    const candidate = raw?.trim();
    if (candidate && isIP(candidate) !== 0) {
      return candidate;
    }
  }

  return 'unknown';
}

export function buildRateLimitHeaders(
  limit: number,
  remaining: number,
  reset: number,
  includeRetryAfter = false
): HeadersInit {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(Math.max(0, remaining)),
    'X-RateLimit-Reset': String(reset),
  };

  if (includeRetryAfter) {
    const retryAfterSeconds = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
    headers['Retry-After'] = String(retryAfterSeconds);
  }

  return headers;
}
