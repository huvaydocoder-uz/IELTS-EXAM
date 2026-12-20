"use client";

// Brauzer uchun fetch o'rami: access token tugasa (401) bir marta jim yangilaydi va so'rovni qaytaradi.
// Refresh ham muvaffaqiyatsiz bo'lsa — login sahifasiga yo'naltiradi.

let refreshing: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

export function goToLogin() {
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.href = `/login?next=${next}`;
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const opts: RequestInit = { credentials: "same-origin", ...init };
  let res = await fetch(input, opts);
  if (res.status !== 401) return res;
  if (await refreshSession()) {
    res = await fetch(input, opts);
    if (res.status !== 401) return res;
  }
  goToLogin();
  return res;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
  window.location.href = "/login";
}
