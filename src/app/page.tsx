import { ExamApp } from "@/components/ExamApp";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { protectPage } from "@/lib/auth/service";

export const dynamic = "force-dynamic";

// Bosh sahifa — faqat tizimga kirgan foydalanuvchilar uchun
export default async function Home() {
  const user = await protectPage([], "/");
  return (
    <ErrorBoundary>
      <ExamApp user={user} />
    </ErrorBoundary>
  );
}
