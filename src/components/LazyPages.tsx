import { lazy, Suspense, useState, type ComponentType } from "react";
import { api } from "../lib/api";
import { Button } from "../ui/Button";
import { Loading } from "../ui/Loading";

// Pages that are downloads of their own, because most visits don't open them.
const load = {
  results: () => import("../pages/ResultsPage").then((m) => m.ResultsPage),
  settings: () => import("../pages/SettingsPage").then((m) => m.SettingsPage),
};

const page = (get: () => Promise<ComponentType>) =>
  lazy<ComponentType>(() => get().then((Page) => ({ default: Page }), () => ({ default: Failed })));
const Results = page(load.results);
const Settings = page(load.settings);

export const ResultsPage = () => (
  <Suspense fallback={<Loading />}>
    <Results />
  </Suspense>
);

export const SettingsPage = () => (
  <Suspense fallback={<Loading />}>
    <Settings />
  </Suspense>
);

// Called a little after the app has opened, so that visiting one doesn't wait,
// and a window left open during an update already has the files. Phones have
// their own Settings.
export function preloadPages(phone: boolean): void {
  load.results().catch(() => {});
  if (!phone) load.settings().catch(() => {});
}

// The PC is off, or it was updated and the old file is gone. Browsers can
// remember a failed download, so only a reload helps, once the PC answers.
function Failed() {
  const [unreachable, setUnreachable] = useState(false);
  const reload = () => void api.backupStatus().then(() => window.location.reload(), () => setUnreachable(true));
  return (
    <div role="alert" className="py-20 text-center">
      <p className="text-sm text-body">Couldn't load this page.</p>
      <p className="mt-1 text-xs text-caption max-md:text-sm">{unreachable ? "Still can't reach your PC. Is it on?" : "Overplanner may have been updated, or your PC can't be reached."}</p>
      <Button onClick={reload} className="mt-4">
        Reload
      </Button>
    </div>
  );
}
