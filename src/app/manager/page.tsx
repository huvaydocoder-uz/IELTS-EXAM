import { ManagerStats } from "@/components/admin/ManagerStats";
import { PageShell } from "@/components/PageShell";
import { protectPage } from "@/lib/auth/service";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: `${(await getT())("mgr.title")} — IELTS` };
}

// MANAGER yoki ADMIN: barcha foydalanuvchilarning imtihon natijalari
export default async function ManagerPage() {
  await protectPage(["MANAGER"], "/manager");
  const t = await getT();
  return (
    <PageShell title={t("mgr.title")} subtitle={t("mgr.subtitle")}>
      <ManagerStats />
    </PageShell>
  );
}
