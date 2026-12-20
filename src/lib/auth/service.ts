import { hash, verify } from "argon2";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  ACCESS_COOKIE,
  ACCESS_TTL_SECONDS,
  isSecureRequest,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "./jwt";
import { hasAnyRole, parseRights, serializeRights, toPublicUser, type AuthUser, type PublicUser, type Role } from "./roles";

// Server tomonidagi autentifikatsiya: ro'yxatdan o'tish, kirish, tokenlarni yangilash,
// API marshrutlari va sahifalarni rollar bo'yicha himoyalash.

export class AuthError extends Error {
  constructor(
    message: string,
    public status = 401,
    public code = "UNAUTHENTICATED",
  ) {
    super(message);
  }
}

function db() {
  const client = getDb();
  if (!client) throw new AuthError("Ma'lumotlar bazasi ulanmagan (DATABASE_URL).", 503, "NO_DATABASE");
  return client;
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * ADMIN_EMAILS ro'yxatidagi foydalanuvchiga ADMIN rolini kafolatlaydi.
 * Har kirishda tekshiriladi — akkaunt oldin ochilgan bo'lsa ham admin bo'lib qoladi.
 */
async function ensureEnvAdmin<T extends { id: string; email: string; rights: string }>(user: T): Promise<T> {
  if (!adminEmails().includes(user.email.toLowerCase())) return user;
  const rights = parseRights(user.rights);
  if (rights.includes("ADMIN")) return user;
  return (await db().user.update({
    where: { id: user.id },
    data: { rights: serializeRights([...rights, "ADMIN"]) },
  })) as unknown as T;
}

// ── Ro'yxatdan o'tish / kirish ──

export async function registerUser(input: { email: string; password: string; name?: string | null }) {
  const email = input.email.trim().toLowerCase();
  const client = db();
  const exists = await client.user.findUnique({ where: { email } });
  if (exists) throw new AuthError("Bu email bilan foydalanuvchi allaqachon mavjud", 409, "EMAIL_TAKEN");

  // Birinchi ro'yxatdan o'tgan foydalanuvchi va ADMIN_EMAILS dagilar avtomatik administrator bo'ladi
  const isFirst = (await client.user.count()) === 0;
  const rights: Role[] = isFirst || adminEmails().includes(email) ? ["USER", "ADMIN"] : ["USER"];

  return client.user.create({
    data: {
      email,
      name: input.name?.trim() || null,
      password: await hash(input.password),
      rights: serializeRights(rights),
    },
  });
}

export async function loginUser(input: { email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const user = await db().user.findUnique({ where: { email } });
  // Bir xil xabar — qaysi email ro'yxatda borligini oshkor qilmaslik uchun
  const invalid = new AuthError("Email yoki parol noto'g'ri", 401, "INVALID_CREDENTIALS");
  if (!user) {
    await hash(input.password); // vaqt bo'yicha farqni yashirish
    throw invalid;
  }
  if (!(await verify(user.password, input.password))) throw invalid;
  return ensureEnvAdmin(user);
}

// ── Tokenlar va cookie'lar ──

type DbUser = { id: string; email: string; name: string | null; rights: string; tokenVersion: number; createdAt: Date };

export async function issueSession(res: NextResponse, req: Request, user: DbUser) {
  const rights = parseRights(user.rights);
  const [access, refresh] = await Promise.all([
    signAccessToken(user.id, rights),
    signRefreshToken(user.id, user.tokenVersion),
  ]);
  const secure = isSecureRequest(req);
  const base = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };
  res.cookies.set(ACCESS_COOKIE, access, { ...base, maxAge: ACCESS_TTL_SECONDS });
  res.cookies.set(REFRESH_COOKIE, refresh, { ...base, maxAge: REFRESH_TTL_SECONDS });
  return { accessToken: access, user: toPublicUser(user) };
}

export function clearSession(res: NextResponse, req: Request) {
  const base = { httpOnly: true, sameSite: "lax" as const, secure: isSecureRequest(req), path: "/", maxAge: 0 };
  res.cookies.set(ACCESS_COOKIE, "", base);
  res.cookies.set(REFRESH_COOKIE, "", base);
}

/** Refresh token orqali foydalanuvchini tekshiradi (bazadagi tokenVersion bilan) */
export async function userFromRefreshToken(token: string | undefined): Promise<DbUser> {
  const payload = await verifyRefreshToken(token);
  if (!payload) throw new AuthError("Sessiya muddati tugagan. Qaytadan kiring.", 401, "REFRESH_INVALID");
  const user = await db().user.findUnique({ where: { id: payload.id } });
  if (!user || user.tokenVersion !== payload.ver) {
    throw new AuthError("Sessiya bekor qilingan. Qaytadan kiring.", 401, "REFRESH_INVALID");
  }
  return ensureEnvAdmin(user);
}

/** Barcha qurilmalardagi sessiyalarni bekor qilish (chiqish, rol o'zgarishi, o'chirish) */
export async function revokeSessions(userId: string) {
  await db().user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } }).catch(() => undefined);
}

// ── API marshrutlarini himoyalash ──

function readToken(req: Request): string | undefined {
  const header = req.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) return header.slice(7).trim();
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${ACCESS_COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]!) : undefined;
}

/**
 * Foydalanuvchini aniqlaydi va (berilgan bo'lsa) rollarni tekshiradi.
 * Rollar har safar bazadan o'qiladi — admin o'zgartirgan rol darhol kuchga kiradi.
 */
export async function requireUser(req: Request, roles: Role[] = []): Promise<AuthUser> {
  const token = readToken(req);
  if (!token) throw new AuthError("Avval tizimga kiring", 401, "UNAUTHENTICATED");
  const payload = await verifyAccessToken(token);
  if (!payload) throw new AuthError("Token muddati tugagan", 401, "TOKEN_EXPIRED");
  const user = await db().user.findUnique({ where: { id: payload.id } });
  if (!user) throw new AuthError("Foydalanuvchi topilmadi", 401, "UNAUTHENTICATED");
  const rights = parseRights(user.rights);
  if (!hasAnyRole(rights, roles)) throw new AuthError("Bu amal uchun ruxsatingiz yo'q", 403, "FORBIDDEN");
  return { id: user.id, email: user.email, name: user.name, rights };
}

export function authErrorResponse(err: unknown): NextResponse | null {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  return null;
}

// ── Server komponentlari (sahifalar) ──

/** Sahifa uchun joriy foydalanuvchi (access token cookie'dan). Topilmasa null. */
export async function getServerAuth(): Promise<PublicUser | null> {
  const store = await cookies();
  const payload = await verifyAccessToken(store.get(ACCESS_COOKIE)?.value);
  if (!payload) return null;
  const client = getDb();
  if (!client) return null;
  const user = await client.user.findUnique({ where: { id: payload.id } }).catch(() => null);
  return user ? toPublicUser(user) : null;
}

/**
 * Sahifani himoyalash (custom-auth namunasidagi protectPage):
 * kirmagan → /login, ADMIN/MANAGER yetishmasa → 404, PREMIUM yetishmasa → /plans.
 */
export async function protectPage(roles: Role[] = [], currentPath = "/"): Promise<PublicUser> {
  const user = await getServerAuth();
  if (!user) {
    if (roles.includes("ADMIN")) notFound();
    redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  }
  if (!hasAnyRole(user.rights, roles)) {
    if (roles.includes("PREMIUM")) redirect("/plans");
    notFound();
  }
  return user;
}

/**
 * Imtihon sessiyasi shu foydalanuvchiga tegishlimi.
 * readOnly=true bo'lsa MANAGER/ADMIN boshqalarning sessiyasini ham ko'ra oladi.
 */
export async function assertSessionAccess(sessionId: string, user: AuthUser, readOnly = false) {
  const session = await db().examSession.findUnique({ where: { id: sessionId }, select: { userId: true } });
  if (!session) throw new AuthError("Sessiya topilmadi", 404, "NOT_FOUND");
  if (session.userId === user.id) return;
  if (readOnly && hasAnyRole(user.rights, ["MANAGER"])) return;
  throw new AuthError("Bu sessiya sizga tegishli emas", 403, "FORBIDDEN");
}
