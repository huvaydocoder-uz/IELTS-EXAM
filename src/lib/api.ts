import { NextResponse } from "next/server";
import { z } from "zod";
import { ConfigError, UpstreamError } from "./gemini";
import { clientKey, rateLimit } from "./rate-limit";

// API marshrutlari uchun umumiy yordamchilar: xatolarni bir xil formatda qaytarish.

export function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function handleError(err: unknown) {
  if (err instanceof z.ZodError) {
    return jsonError("So'rov ma'lumotlari noto'g'ri", 400, { issues: err.issues.slice(0, 5) });
  }
  if (err instanceof ConfigError) return jsonError(err.message, 503, { code: "NOT_CONFIGURED" });
  if (err instanceof UpstreamError) return jsonError(err.message, err.status);
  console.error("[api]", err);
  return jsonError("Kutilmagan server xatosi", 500);
}

export function checkRate(req: Request, scope: string, limit?: number) {
  const r = rateLimit(clientKey(req, scope), limit);
  if (!r.ok) {
    return jsonError(`Juda ko'p so'rov. ${r.retryAfter} soniyadan keyin urinib ko'ring.`, 429, {
      retryAfter: r.retryAfter,
    });
  }
  return null;
}
