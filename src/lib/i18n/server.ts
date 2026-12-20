import { cookies, headers } from "next/headers";
import { DEFAULT_LANG, isLang, LANG_COOKIE, type Lang } from "./config";
import { createT } from "./translate";

/** Server komponentlari uchun joriy til (cookie → brauzer tili → o'zbekcha) */
export async function getLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  if (isLang(value)) return value;
  const accept = (await headers()).get("accept-language")?.slice(0, 2);
  return isLang(accept) ? accept : DEFAULT_LANG;
}

export async function getT() {
  return createT(await getLang());
}
