"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LoginSchema, RegisterSchema } from "@/lib/auth/schemas";

// Kirish va ro'yxatdan o'tish formasi (custom-auth namunasidagi AuthForm kabi, bitta komponent)
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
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
      setError(parsed.error.issues[0]?.message ?? "Ma'lumotlar noto'g'ri");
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
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Xato (${res.status})`);
      window.location.href = next; // to'liq yuklash — server sahifasi yangi cookie bilan chiziladi
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="fade-up w-full max-w-sm">
      <div className="mb-6 text-center">
        <span className="text-3xl text-accent">✺</span>
        <h1 className="mt-2 font-serif text-3xl">{isLogin ? "Xush kelibsiz" : "Akkaunt yaratish"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isLogin ? "IELTS Speaking imtihoniga kirish" : "Darajangizni tekshirish uchun ro'yxatdan o'ting"}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-5 shadow-sm" noValidate>
        {!isLogin && (
          <Field label="Ism (ixtiyoriy)">
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={inputCls} />
          </Field>
        )}
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            className={inputCls}
          />
        </Field>
        <Field label="Parol">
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
              aria-label={show ? "Parolni yashirish" : "Parolni ko'rsatish"}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {!isLogin && <p className="mt-1 text-xs text-muted">Kamida 8 belgi, harf va raqam bo&apos;lsin.</p>}
        </Field>

        {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {loading && <LoaderCircle size={16} className="animate-spin" />}
          {isLogin ? "Kirish" : "Ro'yxatdan o'tish"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {isLogin ? "Akkauntingiz yo'qmi? " : "Akkauntingiz bormi? "}
        <Link
          href={`${isLogin ? "/register" : "/login"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-medium text-accent hover:underline"
        >
          {isLogin ? "Ro'yxatdan o'ting" : "Kirish"}
        </Link>
      </p>
    </div>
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
