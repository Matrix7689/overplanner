import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import type { CategoryDef } from "../../shared/types";
import { Notice } from "../components/Notice";
import { Unreachable } from "../components/Unreachable";
import { useStore } from "../store/useStore";
import { useReducedMotion } from "../ui/reactbits/environment";
import { AddSheet } from "./AddSheet";
import { BottomBar } from "./BottomBar";
import { Browse } from "./Browse";
import { Home } from "./Home";
import { useKeyboard } from "./useKeyboard";
import { useScrollMemory } from "./useScrollMemory";

const TABS = ["/", "/calendar", "/inbox", "/search"];

// The phone's frame: one scrolling page, the bottom bar and the Add sheet. Home
// and Browse are the phone's own; the other pages are shared with wide screens.
export function PhoneApp() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const status = useStore((s) => s.status);
  const categories = useStore((s) => s.categories);
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const keyboard = useKeyboard();
  const still = useReducedMotion();
  useScrollMemory(scroller, content);
  useCaptureOffline(status === "ready");
  useReconnect();

  const [adding, setAdding] = useState<{ category?: CategoryDef } | null>(null);
  const draft = useRef("");
  useEffect(() => setAdding(null), [pathname]);

  const ready = status === "ready";
  const pageCategory = categories.find((c) => pathname === `/category/${c.slug}`);

  // Ctrl+K, for a narrow window on a computer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      if (pathname === "/search") scroller.current?.querySelector<HTMLInputElement>("[role=search] input")?.focus();
      else void navigate("/search", { state: { focus: true } });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, navigate]);

  // The router numbers its entries: 0 is where the app was opened.
  const goBack = () => {
    const first = !((window.history.state as { idx?: number } | null)?.idx ?? 0);
    if (first) void navigate("/", { replace: true });
    else void navigate(-1);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden pt-[env(safe-area-inset-top)]">
      <Strip />
      {!TABS.includes(pathname) && (
        <header className="border-b border-line bg-surface px-1">
          <button
            type="button"
            onClick={goBack}
            className="flex min-h-12 items-center gap-2 rounded-xl px-3 text-base text-body active:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <ArrowLeft className="size-5" aria-hidden />
            Back
          </button>
        </header>
      )}

      <main ref={scroller} className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain">
        <div ref={content} className={ready ? "px-4 pt-4 pb-6" : "h-full"}>
          <Ready>{pathname === "/" ? <Home onAdd={(category) => setAdding({ category })} /> : pathname === "/search" ? <Browse /> : <Outlet />}</Ready>
        </div>
      </main>

      <div className="relative">
        {!adding && <Notice phone className="absolute inset-x-3 bottom-full z-20 mb-3 pop-shadow" />}
        {ready && !keyboard && pathname !== "/settings" && (
          <BottomBar
            onAdd={() => setAdding({ category: pageCategory })}
            onCurrent={() => scroller.current?.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" })}
          />
        )}
      </div>

      {adding && (
        <AddSheet category={adding.category} text={draft.current} onText={(text) => (draft.current = text)} onClose={() => setAdding(null)} />
      )}
    </div>
  );
}

function Ready({ children }: { children: ReactNode }) {
  const status = useStore((s) => s.status);
  const loadError = useStore((s) => s.loadError);
  const unreachable = useStore((s) => s.unreachable);
  const load = useStore((s) => s.load);
  if (status === "ready") return children;
  // From the first failure, while it keeps trying.
  if (loadError) {
    return unreachable ? (
      <Unreachable onRetry={() => void load()} />
    ) : (
      <Unreachable title="Couldn't load your tasks" detail={loadError} onRetry={() => void load()} />
    );
  }
  return <p className="py-20 text-center text-sm text-caption">Loading…</p>;
}

// The lists are still there, but may be old.
function Strip() {
  const show = useStore((s) => s.unreachable && s.status === "ready");
  const itemsAt = useStore((s) => s.itemsAt);
  const refreshItems = useStore((s) => s.refreshItems);
  const [trying, setTrying] = useState(false);
  if (!show) return null;

  const retry = async () => {
    setTrying(true);
    await refreshItems();
    setTrying(false);
  };
  const time = itemsAt && new Date(itemsAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const action = "inline-flex min-h-11 items-center rounded-lg px-2.5 font-semibold underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-warn";
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-1 bg-warn-soft py-0.5 pr-1.5 pl-4 text-sm text-warn">
      <p className="min-w-44 flex-1 py-1.5">
        Can't reach your PC.{time && ` Showing tasks from ${time}.`}
      </p>
      <button type="button" onClick={() => void retry()} disabled={trying} className={action}>
        {trying ? "Trying…" : "Retry"}
      </button>
      <a href="/capture/" className={action}>
        Capture
      </a>
    </div>
  );
}

// Coming back to the app, or back online: a start that failed is tried again.
// (Layout already refreshes the lists when they were loaded.)
function useReconnect() {
  useEffect(() => {
    const retry = () => {
      if (document.visibilityState !== "visible") return;
      const { status, load, unreachable, refreshItems } = useStore.getState();
      if (status === "error") void load();
      else if (status === "ready" && unreachable) void refreshItems();
    };
    document.addEventListener("visibilitychange", retry);
    window.addEventListener("online", retry);
    return () => {
      document.removeEventListener("visibilitychange", retry);
      window.removeEventListener("online", retry);
    };
  }, []);
}

// Capture's own service worker keeps it opening with the PC off, but only after
// a first visit. This stands in for that visit, so the links here always work.
function useCaptureOffline(ready: boolean) {
  useEffect(() => {
    if (!ready || !("serviceWorker" in navigator)) return;
    const timer = setTimeout(() => {
      navigator.serviceWorker.register("/capture/sw.js", { scope: "/capture/" }).catch(() => {});
    }, 3000);
    return () => clearTimeout(timer);
  }, [ready]);
}
