import { Check } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { dailyLimit } from "@/lib/auth/quota";
import { getServerAuth } from "@/lib/auth/service";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: `${(await getT())("plans.title")} — IELTS` };
}

// Ochiq sahifa: bepul va Premium rejalar farqi
export default async function PlansPage() {
  const [user, t] = await Promise.all([getServerAuth(), getT()]);
  const limit = dailyLimit();
  const plans = [
    {
      name: t("plans.free"),
      active: user && !user.isPremium,
      items: [limit ? t("plans.perDay", { n: limit }) : t("plans.unlimited"), t("plans.bandScore"), t("plans.models"), t("plans.reading")],
    },
    {
      name: "Premium",
      active: user?.isPremium,
      items: [t("plans.unlimited"), t("plans.aiReading"), t("plans.allFree")],
    },
  ];
  return (
    <PageShell title={t("plans.title")} subtitle={t("plans.subtitle")}>
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <div key={p.name} className={`rounded-2xl border bg-surface p-5 ${p.active ? "border-accent" : "border-line"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">{p.name}</h2>
              {p.active && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent">{t("plans.current")}</span>}
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {p.items.map((i) => (
                <li key={i} className="flex items-center gap-2">
                  <Check size={16} className="text-ok" /> {i}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
