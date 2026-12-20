// Oddiy xotiradagi (in-memory) rate limiter — har bir IP uchun daqiqalik oyna.
// Ishlab chiqarishda bir nechta server bo'lsa, Redis kabi umumiy omborga almashtiring.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

const LIMIT = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 30);
const WINDOW_MS = 60_000;

export function rateLimit(key: string, limit = LIMIT): { ok: boolean; retryAfter: number; remaining: number } {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, b);
  }
  b.count++;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  return {
    ok: b.count <= limit,
    retryAfter: Math.ceil((b.resetAt - now) / 1000),
    remaining: Math.max(0, limit - b.count),
  };
}

export function clientKey(req: Request, scope: string): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}
