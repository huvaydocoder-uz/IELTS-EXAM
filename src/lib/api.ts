import { NextResponse } from "next/server";
import { z } from "zod";
import { ConfigError, UpstreamError } from "./gemini";
import { AuthError } from "./auth/service";
import { clientKey, rateLimit } from "./rate-limit";

// API marshrutlari uchun umumiy yordamchilar: xatolarni bir xil formatda qaytarish.

export function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function handleError(err: unknown) {
  if (err instanceof z.ZodError) {
    return jsonError(err.issues[0]?.message ?? "So'rov ma'lumotlari noto'g'ri", 400, { issues: err.issues.slice(0, 5) });
  }
  if (err instanceof AuthError) return jsonError(err.message, err.status, { code: err.code });
  if (err instanceof ConfigError) return jsonError(err.message, 503, { code: "NOT_CONFIGURED" });
  if (err instanceof UpstreamError) return jsonError(err.message, err.status);
  console.error("[api]", err);
  return jsonError("Kutilmagan server xatosi", 500);
}

/** userId berilsa limit foydalanuvchi bo'yicha, aks holda IP bo'yicha hisoblanadi */
export function checkRate(req: Request, scope: string, limit?: number, userId?: string) {
  const r = rateLimit(userId ? `${scope}:u:${userId}` : clientKey(req, scope), limit);
  if (!r.ok) {
    return jsonError(`Juda ko'p so'rov. ${r.retryAfter} soniyadan keyin urinib ko'ring.`, 429, {
      retryAfter: r.retryAfter,
    });
  }
  return null;
}
