import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { loadPhoneApp } from "./components/PhoneView";
import { dropStaleBackLayers } from "./lib/useBackLayer";
import { isPhone } from "./lib/usePhone";
import { router } from "./router";
import { useStore } from "./store/useStore";
// Only @font-face rules: the browser downloads just the font in use.
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/lora";
import "@fontsource-variable/nunito";
import "@fontsource-variable/plus-jakarta-sans";
import "./index.css";
import { preloadPages } from "./components/LazyPages";

void useStore.getState().load();
dropStaleBackLayers();
if (isPhone()) loadPhoneApp().catch(() => {}); // PhoneView shows the failure

setTimeout(() => preloadPages(isPhone()), 3000);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
