"use client";

import { Component, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

function Fallback({ message, onReset }: { message: string; onReset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-line bg-surface p-6 text-center">
        <h2 className="font-serif text-xl">{t("error.ui")}</h2>
        <p className="mt-2 text-sm text-muted">{message}</p>
        <button className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm text-white" onClick={onReset}>
          {t("error.reload")}
        </button>
      </div>
    </div>
  );
}

// Komponent darajasidagi xato chegarasi: UI qulab tushmasligi uchun
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[ui]", error);
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? <Fallback message={this.state.error.message} onReset={() => this.setState({ error: null })} />
      );
    }
    return this.props.children;
  }
}
