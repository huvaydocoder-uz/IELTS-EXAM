import { NextResponse } from "next/server";
import { REFRESH_COOKIE, verifyRefreshToken } from "@/lib/auth/jwt";
import { clearSession, revokeSessions } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/auth/logout — cookie'larni o'chiradi va refresh tokenlarni bekor qiladi
export async function POST(req: Request) {
  const token = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${REFRESH_COOKIE}=([^;]+)`))?.[1];
  const payload = await verifyRefreshToken(token);
  if (payload) await revokeSessions(payload.id);
  const res = NextResponse.json({ ok: true });
  clearSession(res, req);
  return res;
}
