import { AdminUsers } from "@/components/admin/AdminUsers";
import { PageShell } from "@/components/PageShell";
import { protectPage } from "@/lib/auth/service";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: `${(await getT())("admin.title")} — IELTS` };
}

// Faqat ADMIN: foydalanuvchilar va ularning rollarini boshqarish
export default async function AdminPage() {
  const me = await protectPage(["ADMIN"], "/admin");
  const t = await getT();
  return (
    <PageShell title={t("admin.title")} subtitle={t("admin.subtitle")}>
      <AdminUsers meId={me.id} />
    </PageShell>
  );
}
