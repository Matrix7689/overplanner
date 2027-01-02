import { lazy, Suspense, useState, type ComponentType } from "react";
import { useStore } from "../store/useStore";
import { api } from "../lib/api";
import { loadBurst } from "../lib/celebrate";
import { Button } from "../ui/Button";
import { Loading } from "../ui/Loading";
import { loadGauge } from "./WeeklyGoal";

// Pages that are downloads of their own, because most visits don't open them.
const load = {
  results: () => import("../pages/ResultsPage").then((m) => m.ResultsPage),
  settings: () => import("../pages/SettingsPage").then((m) => m.SettingsPage),
  triage: () => import("./cards/Triage").then((m) => m.Triage),
  review: () => import("./cards/Review").then((m) => m.Review),
};

const page = (get: () => Promise<ComponentType>) =>
  lazy<ComponentType>(() => get().then((Page) => ({ default: Page }), () => ({ default: Failed })));
const Results = page(load.results);
const Settings = page(load.settings);
const Triage = page(load.triage);
const Review = page(load.review);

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

// The Inbox and old tasks, one card at a time.
export const TriageView = () => (
  <Suspense fallback={<Loading />}>
    <Triage />
  </Suspense>
);

export const ReviewView = () => (
  <Suspense fallback={<Loading />}>
    <Review />
  </Suspense>
);

// Called a little after the app has opened, so that visiting one doesn't wait,
// and a window left open during an update already has the files. Phones have
// their own Settings.
export function preloadPages(phone: boolean): void {
  for (const get of [load.results, load.triage, load.review, loadBurst]) get().catch(() => {});
  if (useStore.getState().settings.ui.weeklyGoal !== null) loadGauge().catch(() => {});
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
