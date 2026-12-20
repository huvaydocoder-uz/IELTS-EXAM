import { NextResponse } from "next/server";
import { handleError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { toPublicUser } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/service";
import { examsLeftToday } from "@/lib/auth/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/auth/me — joriy foydalanuvchi profili va bugungi imtihon limiti
export async function GET(req: Request) {
  try {
    const auth = await requireUser(req);
    const row = await getDb()!.user.findUniqueOrThrow({ where: { id: auth.id } });
    return NextResponse.json({ user: toPublicUser(row), quota: await examsLeftToday(auth) });
  } catch (err) {
    return handleError(err);
  }
}
