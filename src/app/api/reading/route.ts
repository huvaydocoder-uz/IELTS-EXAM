import { NextResponse } from "next/server";
import { handleError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { getPassage, passageList, publicPassage } from "@/lib/content/reading-bank";
import { hasGeminiKey } from "@/lib/gemini";

// GET /api/reading — matnlar ro'yxati; ?id=... — bitta matn (javoblarsiz)
export async function GET(req: Request) {
  try {
    await requireUser(req);
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ passages: passageList(), aiAvailable: hasGeminiKey() });
    const p = getPassage(id);
    if (!p) return jsonError("Matn topilmadi", 404, { code: "NOT_FOUND" });
    return NextResponse.json({ passage: publicPassage(p) });
  } catch (err) {
    return handleError(err);
  }
}
