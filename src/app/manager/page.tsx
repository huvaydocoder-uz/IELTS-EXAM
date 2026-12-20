import { ManagerStats } from "@/components/admin/ManagerStats";
import { PageShell } from "@/components/PageShell";
import { protectPage } from "@/lib/auth/service";

export const dynamic = "force-dynamic";
export const metadata = { title: "Natijalar statistikasi — IELTS Speaking Examiner" };

// MANAGER yoki ADMIN: barcha foydalanuvchilarning imtihon natijalari
export default async function ManagerPage() {
  await protectPage(["MANAGER"], "/manager");
  return (
    <PageShell title="Natijalar statistikasi" subtitle="Barcha foydalanuvchilarning yakunlangan imtihonlari">
      <ManagerStats />
    </PageShell>
  );
}
