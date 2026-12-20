import { AdminUsers } from "@/components/admin/AdminUsers";
import { PageShell } from "@/components/PageShell";
import { protectPage } from "@/lib/auth/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin panel — IELTS Speaking Examiner" };

// Faqat ADMIN: foydalanuvchilar va ularning rollarini boshqarish
export default async function AdminPage() {
  const me = await protectPage(["ADMIN"], "/admin");
  return (
    <PageShell title="Admin panel" subtitle="Foydalanuvchilar, rollar va akkauntlarni boshqarish">
      <AdminUsers meId={me.id} />
    </PageShell>
  );
}
