import { NextResponse } from "next/server";
import { checkRate, handleError } from "@/lib/api";
import { REFRESH_COOKIE } from "@/lib/auth/jwt";
import { clearSession, issueSession, userFromRefreshToken } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function refreshCookie(req: Request) {
  const raw = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${REFRESH_COOKIE}=([^;]+)`))?.[1];
  return raw ? decodeURIComponent(raw) : undefined;
}

/** Faqat sayt ichidagi nisbiy yo'lga qaytarish (open redirect'dan himoya) */
function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

// POST /api/auth/refresh — brauzer kodi uchun: yangi access + refresh token
export async function POST(req: Request) {
  const limited = checkRate(req, "auth-refresh", 30);
  if (limited) return limited;
  try {
    const user = await userFromRefreshToken(refreshCookie(req));
    const res = NextResponse.json({});
    const session = await issueSession(res, req, user);
    return NextResponse.json(session, { headers: res.headers });
  } catch (err) {
    const res = handleError(err);
    clearSession(res, req);
    return res;
  }
}

// GET /api/auth/refresh?next=/path — proxy shu yerga yo'naltiradi, tokenni yangilab, sahifaga qaytaradi
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  try {
    const user = await userFromRefreshToken(refreshCookie(req));
    const res = NextResponse.redirect(new URL(next, url));
    await issueSession(res, req, user);
    return res;
  } catch {
    const res = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, url));
    clearSession(res, req);
    return res;
  }
}
