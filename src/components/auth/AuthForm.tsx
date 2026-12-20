"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LoginSchema, RegisterSchema } from "@/lib/auth/schemas";
import { apiErrorMessage } from "@/lib/i18n/api-error";
import { useI18n } from "@/lib/i18n/client";
import type { MessageKey } from "@/lib/i18n/messages";
import { LanguageSwitcher } from "../LanguageSwitcher";
import { ThemeToggle } from "../ui";

// Kirish va ro'yxatdan o'tish formasi (custom-auth namunasidagi AuthForm kabi, bitta komponent)
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useI18n();
  const isLogin = mode === "login";
  const tr = (msg: string) => (msg.startsWith("auth.err.") ? t(msg as MessageKey) : msg);
  const params = useSearchParams();
  const nextRaw = params.get("next");
  const next = nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = isLogin
      ? LoginSchema.safeParse({ email, password })
      : RegisterSchema.safeParse({ email, password, name: name || null });
    if (!parsed.success) {
      setError(tr(parsed.error.issues[0]?.message ?? "auth.err.email"));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(isLogin ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (!res.ok) throw new Error(tr(apiErrorMessage(data, t, res.status)));
      window.location.href = next; // to'liq yuklash — server sahifasi yangi cookie bilan chiziladi
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <>
    <div className="fixed right-3 top-3 z-10 flex items-center gap-1">
      <LanguageSwitcher />
      <ThemeToggle />
    </div>
    <div className="fade-up w-full max-w-sm">
      <div className="mb-6 text-center">
        <span className="text-3xl text-accent">✺</span>
        <h1 className="mt-2 font-serif text-3xl">{isLogin ? t("auth.welcome") : t("auth.createAccount")}</h1>
        <p className="mt-1 text-sm text-muted">
          {isLogin ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-5 shadow-sm" noValidate>
        {!isLogin && (
          <Field label={t("auth.name")}>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={inputCls} />
          </Field>
        )}
        <Field label={t("auth.email")}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            className={inputCls}
          />
        </Field>
        <Field label={t("auth.password")}>
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
              required
              className={`${inputCls} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
              aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {!isLogin && <p className="mt-1 text-xs text-muted">{t("auth.passwordHint")}</p>}
        </Field>

        {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {loading && <LoaderCircle size={16} className="animate-spin" />}
          {isLogin ? t("auth.login") : t("auth.register")}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {isLogin ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
        <Link
          href={`${isLogin ? "/register" : "/login"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-accent hover:underline"
        >
          {isLogin ? t("auth.goRegister") : t("auth.goLogin")}
        </Link>
      </p>
    </div>
    </>
  );
}

const inputCls =
  "w-full rounded-lg border border-line bg-bg px-3 py-2 text-[15px] outline-none transition focus:border-accent";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
