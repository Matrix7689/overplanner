import { useEffect } from "react";
import { Outlet } from "react-router";
import { useThemeSync } from "../lib/theme";
import { usePhone } from "../lib/usePhone";
import { useStore } from "../store/useStore";
import { Backdrop } from "../ui/Backdrop";
import { Button } from "../ui/Button";
import { ConfirmHost } from "../ui/Confirm";
import { useMediaQuery } from "../ui/reactbits/environment";
import { TooltipProvider } from "../ui/Tooltip";
import { BackupStatus } from "./BackupStatus";
import { ItemEditor } from "./ItemEditor";
import { LayoutPicker } from "./LayoutPicker";
import { Notice } from "./Notice";
import { PhoneView } from "./PhoneView";
import { Sidebar } from "./Sidebar";
import { TopSearch } from "./TopSearch";

const ITEM_REFRESH_MS = 60_000;

// Phones get their own frame and screens (src/phone/). What both share is here,
// so an open editor survives the switch when a phone is turned.
export function Layout() {
  const phone = usePhone();
  useThemeSync();

  // Pick up items captured on the phone: when the window comes back into view,
  // and once a minute while it's open.
  const refreshItems = useStore((s) => s.refreshItems);
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refreshItems();
    };
    document.addEventListener("visibilitychange", refreshIfVisible);
    const timer = setInterval(refreshIfVisible, ITEM_REFRESH_MS);
    return () => {
      document.removeEventListener("visibilitychange", refreshIfVisible);
      clearInterval(timer);
    };
  }, [refreshItems]);

  return (
    <TooltipProvider delayDuration={200}>
      {phone ? <PhoneView /> : <WideFrame />}
      <ConfirmHost />
      <ItemEditor />
    </TooltipProvider>
  );
}

function WideFrame() {
  const theme = useStore((s) => s.settings.ui.theme);
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const dark = theme === "system" ? systemDark : theme === "dark";

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />

      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        <Backdrop dark={dark} />
        {/* Top navigation bar on every page: search everything, the layout picker (Dashboard only), and backup status. */}
        <header className="relative z-20 flex items-center gap-3 border-b border-line/70 bg-(--glass-bg) px-4 py-2.5 backdrop-blur-xl md:px-8">
          <TopSearch />
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <LayoutPicker />
            <BackupStatus />
          </div>
        </header>

        {/* relative: keeps absolutely positioned content, such as sr-only text, from stretching the page behind it. */}
        <main className="relative flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-9">
            <Notice className="mb-6" />
            <Content />
          </div>
        </main>
      </div>
    </div>
  );
}

function Content() {
  const status = useStore((s) => s.status);
  const loadError = useStore((s) => s.loadError);
  const load = useStore((s) => s.load);

  if (status === "loading") return <p className="py-20 text-center text-sm text-faint">Loading…</p>;

  if (status === "error") {
    return (
      <div className="py-20 text-center">
        <p className="text-sm text-body">Couldn't reach the Overplanner server.</p>
        <p className="mt-1 text-xs text-faint">{loadError}</p>
        <Button onClick={() => void load()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return <Outlet />;
}
