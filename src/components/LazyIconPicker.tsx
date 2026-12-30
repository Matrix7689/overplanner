import { lazy, Suspense, type ComponentProps } from "react";

// The icon picker is loaded when it's first opened. A page left open during an
// update can't load its old files any more, so that says what to do.
const load = () => import("./IconPicker");
const Failed = () => (
  <p role="alert" className="text-sm text-danger">
    Couldn't load the icons. Reload the page and try again.
  </p>
);
const Picker = lazy(() => load().then((m) => ({ default: m.IconPicker }), () => ({ default: Failed })));
const PickerDialog = lazy(() => load().then((m) => ({ default: m.IconPickerDialog }), () => ({ default: Failed })));

export const IconPicker = (props: ComponentProps<typeof Picker>) => (
  <Suspense fallback={null}>
    <Picker {...props} />
  </Suspense>
);

export const IconPickerDialog = (props: ComponentProps<typeof PickerDialog>) => (
  <Suspense fallback={null}>
    <PickerDialog {...props} />
  </Suspense>
);
