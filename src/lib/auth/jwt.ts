import { jwtVerify, SignJWT } from "jose";
import { parseRights, type Role } from "./roles";

// JWT — foydalanuvchi kim ekanini isbotlaydigan imzolangan "chipta".
// Access token qisqa muddatli (15 daqiqa), refresh token uzoq (7 kun). Ikkalasi ham httpOnly cookie'da.

export const ACCESS_COOKIE = "accessToken";
export const REFRESH_COOKIE = "refreshToken";
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

const DEV_FALLBACK = "dev-only-insecure-secret-change-me-please-0123456789";

function secret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET sozlanmagan yoki 32 belgidan qisqa (.env ni tekshiring).");
    }
    return new TextEncoder().encode(DEV_FALLBACK);
  }
  return new TextEncoder().encode(value);
}

export interface AccessPayload {
  id: string;
  rights: Role[];
  type: "access";
}

export interface RefreshPayload {
  id: string;
  ver: number;
  type: "refresh";
}

export async function signAccessToken(id: string, rights: Role[]) {
  return new SignJWT({ rights, type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(secret());
}

export async function signRefreshToken(id: string, tokenVersion: number) {
  return new SignJWT({ ver: tokenVersion, type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_SECONDS}s`)
    .sign(secret());
}

export async function verifyAccessToken(token: string | undefined | null): Promise<AccessPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.type !== "access" || !payload.sub) return null;
    return { id: payload.sub, rights: parseRights((payload.rights as string[] | undefined)?.join(",")), type: "access" };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token: string | undefined | null): Promise<RefreshPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.type !== "refresh" || !payload.sub) return null;
    return { id: payload.sub, ver: Number(payload.ver ?? 0), type: "refresh" };
  } catch {
    return null;
  }
}

/** Cookie `secure` bayrog'i: HTTPS orqali kelgan so'rovlarda yoqiladi (COOKIE_SECURE bilan majburlash mumkin) */
export function isSecureRequest(req: Request): boolean {
  const forced = process.env.COOKIE_SECURE;
  if (forced === "true") return true;
  if (forced === "false") return false;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return (proto ?? new URL(req.url).protocol.replace(":", "")) === "https";
}
