import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SectionHeader } from "@/components/SectionNav";
import { WritingApp } from "@/components/writing/WritingApp";
import { protectPage } from "@/lib/auth/service";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: `${(await getT())("wr.title")} — IELTS` };
}

// Writing bo'limi — faqat tizimga kirgan foydalanuvchilar uchun
export default async function WritingPage() {
  await protectPage([], "/writing");
  return (
    <div className="min-h-dvh">
      <SectionHeader />
      <ErrorBoundary>
        <WritingApp />
      </ErrorBoundary>
    </div>
  );
}
