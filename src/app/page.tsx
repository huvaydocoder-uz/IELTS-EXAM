import { ExamApp } from "@/components/ExamApp";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function Home() {
  return (
    <ErrorBoundary>
      <ExamApp />
    </ErrorBoundary>
  );
}
