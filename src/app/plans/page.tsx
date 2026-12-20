import { Check } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { dailyLimit } from "@/lib/auth/quota";
import { getServerAuth } from "@/lib/auth/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rejalar — IELTS Speaking Examiner" };

// Ochiq sahifa: bepul va Premium rejalar farqi
export default async function PlansPage() {
  const user = await getServerAuth();
  const limit = dailyLimit();
  const plans = [
    {
      name: "Bepul",
      active: user && !user.isPremium,
      items: [limit ? `Kuniga ${limit} ta to'liq imtihon` : "Cheksiz imtihon", "4 mezon bo'yicha Band bahosi", "Band 8+ namunaviy javoblar", "Sessiyalar tarixi"],
    },
    {
      name: "Premium",
      active: user?.isPremium,
      items: ["Cheksiz imtihon", "Barcha bepul imkoniyatlar", "Barcha imtihon oluvchilar", "Ustuvor yordam"],
    },
  ];
  return (
    <PageShell title="Rejalar" subtitle="Premium rejimni administrator beradi — u bilan bog'laning.">
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => (
          <div key={p.name} className={`rounded-2xl border bg-surface p-5 ${p.active ? "border-accent" : "border-line"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">{p.name}</h2>
              {p.active && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent">Joriy reja</span>}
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
