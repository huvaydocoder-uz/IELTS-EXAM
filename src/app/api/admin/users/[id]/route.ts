import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { ROLES, serializeRights, toPublicUser } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PatchSchema = z.object({ rights: z.array(z.enum(ROLES)).max(4) });

// PATCH /api/admin/users/:id — { rights: ["USER","PREMIUM",...] } rollarni o'zgartirish (faqat ADMIN)
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireUser(req, ["ADMIN"]);
    const limited = checkRate(req, "admin", 120, admin.id);
    if (limited) return limited;
    const { id } = await ctx.params;
    const { rights } = PatchSchema.parse(await req.json());
    if (id === admin.id && !rights.includes("ADMIN")) {
      return jsonError("O'zingizdan administrator huquqini olib tashlay olmaysiz", 400);
    }
    const db = getDb()!;
    const user = await db.user.update({ where: { id }, data: { rights: serializeRights(rights) } }).catch(() => null);
    if (!user) return jsonError("Foydalanuvchi topilmadi", 404);
    // Qayta kirish shart emas: rollar har bir so'rovda va token yangilanishida bazadan o'qiladi
    return NextResponse.json({ user: toPublicUser(user) });
  } catch (err) {
    return handleError(err);
  }
}

// DELETE /api/admin/users/:id — foydalanuvchini va uning imtihonlarini o'chirish (faqat ADMIN)
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireUser(req, ["ADMIN"]);
    const { id } = await ctx.params;
    if (id === admin.id) return jsonError("O'z akkauntingizni o'chira olmaysiz", 400);
    const deleted = await getDb()!.user.delete({ where: { id } }).catch(() => null);
    if (!deleted) return jsonError("Foydalanuvchi topilmadi", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
