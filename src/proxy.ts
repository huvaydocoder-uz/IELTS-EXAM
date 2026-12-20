import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyAccessToken } from "@/lib/auth/jwt";

// Sahifalarni himoyalash (Next.js 16 "proxy", avvalgi middleware).
// Bu yerda faqat tezkor (optimistik) tekshiruv: access token imzosi va muddati.
// Rollar sahifaning o'zida (protectPage) va har bir API marshrutida (requireUser) bazadan tekshiriladi.

const AUTH_PAGES = ["/login", "/register"];
const PUBLIC_PAGES = ["/plans"];

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const access = await verifyAccessToken(req.cookies.get(ACCESS_COOKIE)?.value);
  const hasRefresh = Boolean(req.cookies.get(REFRESH_COOKIE)?.value);

  // Kirgan foydalanuvchi login/register sahifasiga kirsa — bosh sahifaga
  if (AUTH_PAGES.includes(pathname)) {
    return access ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }
  if (PUBLIC_PAGES.includes(pathname)) return NextResponse.next();

  if (access) return NextResponse.next();

  const next = encodeURIComponent(pathname + search);
  // Access token tugagan, lekin refresh token bor — jim yangilab, shu sahifaga qaytaramiz
  if (hasRefresh) return NextResponse.redirect(new URL(`/api/auth/refresh?next=${next}`, req.url));
  return NextResponse.redirect(new URL(`/login?next=${next}`, req.url));
}

export const config = {
  // API, Next.js ichki fayllari va statik fayllardan tashqari hamma sahifalar
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|xml)$).*)"],
};
