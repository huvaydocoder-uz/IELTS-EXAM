import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ReadingApp } from "@/components/reading/ReadingApp";
import { SectionHeader } from "@/components/SectionNav";
import { protectPage } from "@/lib/auth/service";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: `${(await getT())("rd.title")} — IELTS` };
}

// Reading bo'limi — faqat tizimga kirgan foydalanuvchilar uchun
export default async function ReadingPage() {
  const user = await protectPage([], "/reading");
  return (
    <div className="min-h-dvh">
      <SectionHeader />
      <ErrorBoundary>
        <ReadingApp canUseAi={user.isPremium || user.isManager} />
      </ErrorBoundary>
    </div>
  );
}
