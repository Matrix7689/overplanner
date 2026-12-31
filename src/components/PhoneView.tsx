import { useEffect, useState, type ComponentType } from "react";
import { api } from "../lib/api";
import { Unreachable } from "./Unreachable";

let loading: Promise<ComponentType> | null = null;

// The phone view is one download of its own, started before the first render on
// a phone (main.tsx) and never on a wide screen.
export function loadPhoneApp(): Promise<ComponentType> {
  loading ??= import("../phone/PhoneApp").then(
    (m) => m.PhoneApp,
    (err) => {
      loading = null;
      throw err;
    },
  );
  return loading;
}

export function PhoneView() {
  const [App, setApp] = useState<ComponentType | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadPhoneApp().then(
      (loaded) => setApp(() => loaded),
      () => setFailed(true),
    );
  }, []);

  // Either the PC is off, or it was updated and the old file is gone. Some
  // browsers remember a failed download, so only a reload helps, and only once
  // the PC answers: otherwise the browser would show its own error page.
  const retry = async () => {
    try {
      await api.backupStatus();
      window.location.reload();
    } catch {
      // Still out of reach; the same screen stays.
    }
  };

  if (App) return <App />;
  if (failed) return <div className="h-dvh overflow-y-auto"><Unreachable onRetry={() => void retry()} /></div>;
  return <p className="py-20 text-center text-sm text-caption">Loading…</p>;
}
