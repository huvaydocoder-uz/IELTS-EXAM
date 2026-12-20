import { NextResponse } from "next/server";
import { checkRate, handleError } from "@/lib/api";
import { RegisterSchema } from "@/lib/auth/schemas";
import { issueSession, registerUser } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/auth/register — { email, password, name? } → { user, accessToken } + httpOnly cookie'lar
export async function POST(req: Request) {
  const limited = checkRate(req, "auth-register", 5);
  if (limited) return limited;
  try {
    const body = RegisterSchema.parse(await req.json());
    const user = await registerUser(body);
    const res = NextResponse.json({});
    const session = await issueSession(res, req, user);
    return NextResponse.json(session, { status: 201, headers: res.headers });
  } catch (err) {
    return handleError(err);
  }
}
