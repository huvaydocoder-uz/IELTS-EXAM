// Build paytida migratsiyalarni qo'llash (Vercel'da ham ishlaydi).
// DATABASE_URL PostgreSQL bo'lsa — `prisma migrate deploy`; aks holda (SQLite yoki bo'sh) o'tkazib yuboriladi.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const url = process.env.DATABASE_URL ?? "";
if (!/^postgres(ql)?:\/\//.test(url)) {
  console.log("[migrate] DATABASE_URL PostgreSQL emas — migratsiya o'tkazib yuborildi.");
  process.exit(0);
}
if (!process.env.DATABASE_URL_UNPOOLED) {
  // Pooled ulanish migratsiya uchun ham yaroqli bo'lishi mumkin (masalan, o'z serveringiz)
  process.env.DATABASE_URL_UNPOOLED = url;
}
const prismaCli = createRequire(import.meta.url).resolve("prisma/build/index.js");
execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], { stdio: "inherit", env: process.env });
