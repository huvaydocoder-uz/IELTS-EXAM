import { NextResponse } from "next/server";
import { checkRate, handleError } from "@/lib/api";
import { LoginSchema } from "@/lib/auth/schemas";
import { issueSession, loginUser } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/auth/login — { email, password } → { user, accessToken } + httpOnly cookie'lar
export async function POST(req: Request) {
  const limited = checkRate(req, "auth-login", 10);
  if (limited) return limited;
  try {
    const body = LoginSchema.parse(await req.json());
    const user = await loginUser(body);
    const res = NextResponse.json({});
    const session = await issueSession(res, req, user);
    return NextResponse.json(session, { headers: res.headers });
  } catch (err) {
    return handleError(err);
  }
}
