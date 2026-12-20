"use client";

import { LoaderCircle, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/lib/auth/client";
import type { PublicUser, Role } from "@/lib/auth/roles";
import { apiErrorMessage } from "@/lib/i18n/api-error";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "../ui";

type Row = PublicUser & { exams: number };
const EDITABLE: Role[] = ["PREMIUM", "MANAGER", "ADMIN"];

export function AdminUsers({ meId }: { meId: string }) {
  const { t, locale } = useI18n();
  const [users, setUsers] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    const res = await authFetch(`/api/admin/users?q=${encodeURIComponent(query)}`);
    const data = (await res.json().catch(() => ({}))) as { users?: Row[]; error?: string };
    if (res.ok && data.users) setUsers(data.users);
    else setError(data.error ? apiErrorMessage(data, t) : t("admin.loadFailed"));
    setLoading(false);
  }, [t]);

  useEffect(() => {
    const t = setTimeout(() => void load(q), 250);
    return () => clearTimeout(t);
  }, [q, load]);

  const toggleRole = async (u: Row, role: Role) => {
    const rights = u.rights.includes(role) ? u.rights.filter((r) => r !== role) : [...u.rights, role];
    setBusyId(u.id);
    setError(null);
    const res = await authFetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rights }),
    });
    const data = (await res.json().catch(() => ({}))) as { user?: PublicUser; error?: string };
    if (res.ok && data.user) setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...data.user! } : x)));
    else setError(data.error ? apiErrorMessage(data, t) : t("admin.roleFailed"));
    setBusyId(null);
  };

  const remove = async (u: Row) => {
    if (!confirm(t("admin.confirmDelete", { email: u.email }))) return;
    setBusyId(u.id);
    const res = await authFetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) setUsers((prev) => prev.filter((x) => x.id !== u.id));
    else setError(data.error ? apiErrorMessage(data, t) : t("admin.deleteFailed"));
    setBusyId(null);
  };

  return (
    <div>
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-line bg-surface px-3">
        <Search size={16} className="text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("admin.search")}
          className="w-full bg-transparent py-2.5 text-sm outline-none"
        />
        {loading && <LoaderCircle size={16} className="animate-spin text-muted" />}
      </div>
      {error && <p className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">{t("admin.user")}</th>
              <th className="px-4 py-2.5 font-medium">{t("admin.roles")}</th>
              <th className="px-4 py-2.5 text-right font-medium">{t("admin.exams")}</th>
              <th className="px-4 py-2.5 font-medium">{t("admin.joined")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <div className="font-medium">
                    {u.name || "—"} {u.id === meId && <span className="text-xs text-muted">({t("common.you")})</span>}
                  </div>
                  <div className="text-xs text-muted">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {EDITABLE.map((r) => {
                      const on = u.rights.includes(r);
                      const locked = u.id === meId && r === "ADMIN";
                      return (
                        <button
                          key={r}
                          disabled={busyId === u.id || locked}
                          onClick={() => void toggleRole(u, r)}
                          title={locked ? t("admin.selfAdmin") : on ? t("admin.revoke") : t("admin.grant")}
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-xs transition disabled:opacity-50",
                            on ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-muted",
                          )}
                        >
                          {t(`role.${r}`)}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{u.exams}</td>
                <td className="px-4 py-3 text-xs text-muted">{new Date(u.createdAt).toLocaleDateString(locale)}</td>
                <td className="px-4 py-3 text-right">
                  {u.id !== meId && (
                    <button
                      onClick={() => void remove(u)}
                      disabled={busyId === u.id}
                      aria-label={t("common.delete")}
                      className="rounded-md p-1.5 text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted">
                  {t("admin.notFound")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted">
        {t("admin.note")}
      </p>
    </div>
  );
}
