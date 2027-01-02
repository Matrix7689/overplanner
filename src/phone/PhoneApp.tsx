import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import type { CategoryDef } from "../../shared/types";
import { ReviewView, TriageView } from "../components/LazyPages";
import { RowContext } from "../components/ItemRow";
import { Unreachable } from "../components/Unreachable";
import { useStore } from "../store/useStore";
import { useReducedMotion } from "../ui/reactbits/environment";
import { AddSheet } from "./AddSheet";
import { Agenda } from "./Agenda";
import { BottomBar } from "./BottomBar";
import { Browse } from "./Browse";
import { EditScreen, reopenEditor } from "./EditScreen";
import { Home } from "./Home";
import { Inbox } from "./Inbox";
import { PhoneItemRow } from "./PhoneItemRow";
import { Settings } from "./Settings";
import { useKeyboard } from "./useKeyboard";
import { useScrollMemory } from "./useScrollMemory";
import { Loading } from "../ui/Loading";

const TABS = ["/", "/calendar", "/inbox", "/search"];

// The phone's frame: one scrolling page, the bottom bar, the Add sheet and the
// editor. The four tabs and Settings are the phone's own; the other pages are
// shared with wide screens.
export function PhoneApp() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const status = useStore((s) => s.status);
  const categories = useStore((s) => s.categories);
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const keyboard = useKeyboard();
  const still = useReducedMotion();
  useScrollMemory(scroller, content);
  useServiceWorkers(status === "ready");
  useReconnect();
  useEffect(reopenEditor, []);

  const [adding, setAdding] = useState<{ category?: CategoryDef } | null>(null);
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
          <RowContext value={PhoneItemRow}>
            <Ready><Page path={pathname} view={new URLSearchParams(search).get("view")} onAdd={(category) => setAdding({ category })} /></Ready>
          </RowContext>
        </div>
      </main>

      {ready && !keyboard && pathname !== "/settings" && (
        <BottomBar
          onAdd={() => setAdding({ category: pageCategory })}
          onCurrent={() => scroller.current?.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" })}
        />
      )}

      {adding && <AddSheet category={adding.category} onClose={() => setAdding(null)} />}
      <EditScreen keyboard={keyboard} />
    </div>
  );
}

function Page({ path, view, onAdd }: { path: string; view: string | null; onAdd: (category?: CategoryDef) => void }) {
  if (path === "/" && view === "review") return <ReviewView />;
  if (path === "/inbox" && view === "triage") return <TriageView />;
  if (path === "/") return <Home onAdd={onAdd} />;
  if (path === "/calendar") return <Agenda onAdd={() => onAdd()} />;
  if (path === "/inbox") return <Inbox />;
  if (path === "/search") return <Browse />;
  if (path === "/settings") return <Settings />;
  return <Outlet />;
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
  return <Loading />;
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

// The app's own shows "Can't reach your PC" when the PC is off (public/sw.js).
// Capture's keeps it opening then, but only after a first visit: this stands in
// for that visit, so the links here always work.
function useServiceWorkers(ready: boolean) {
  useEffect(() => {
    if (!ready || !("serviceWorker" in navigator)) return;
    const timer = setTimeout(() => {
      navigator.serviceWorker.register("/capture/sw.js", { scope: "/capture/" }).catch(() => {});
      if (import.meta.env.PROD) navigator.serviceWorker.register("/sw.js").catch(() => {});
    }, 3000);
    return () => clearTimeout(timer);
  }, [ready]);
}
