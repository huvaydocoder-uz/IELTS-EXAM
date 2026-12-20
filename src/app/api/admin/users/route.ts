import { NextResponse } from "next/server";
import { checkRate, handleError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { toPublicUser } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/users?q= — foydalanuvchilar ro'yxati (faqat ADMIN)
export async function GET(req: Request) {
  try {
    const admin = await requireUser(req, ["ADMIN"]);
    const limited = checkRate(req, "admin", 120, admin.id);
    if (limited) return limited;
    const q = new URL(req.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
    const users = await getDb()!.user.findMany({
      where: q ? { OR: [{ email: { contains: q } }, { name: { contains: q } }] } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { _count: { select: { sessions: true } } },
    });
    return NextResponse.json({
      users: users.map((u) => ({ ...toPublicUser(u), exams: u._count.sessions })),
    });
  } catch (err) {
    return handleError(err);
  }
}
