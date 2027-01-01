// Service worker for the full app. It does one thing: when a page can't be
// loaded from the PC, it shows "Can't reach your PC" instead of the browser's
// own error. It stores nothing: no tasks, no copy of the app, no cache.
// Capture has its own (capture/sw.js) and is left alone here.
//
// To remove it in a later version, replace this file with one that calls
// self.registration.unregister(). Phones keep using this one otherwise.
"use strict";

const WAIT_MS = 6000;
// What Tailscale answers when the PC is on but Overplanner isn't running.
const NOT_RUNNING = [502, 503, 504];

self.addEventListener("install", () => void self.skipWaiting());

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin || /^\/(capture|api)(\/|$)/.test(url.pathname)) return;
  event.respondWith(openPage(request));
});

async function openPage(request) {
  let timer;
  const tooLong = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("No answer")), WAIT_MS);
  });
  try {
    const response = await Promise.race([fetch(request), tooLong]);
    if (!NOT_RUNNING.includes(response.status)) return response;
  } catch {
    // Off, asleep or out of reach.
  } finally {
    clearTimeout(timer);
  }
  return new Response(PAGE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// The same words as src/components/Unreachable.tsx. The theme and colours are
// the ones the app keeps in the browser for its first paint (index.html).
const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#3a2418">
<title>Overplanner</title>
<style>
:root {
  color-scheme: light;
  --bg: var(--color-brand-200, #e8decf);
  --title: var(--color-brand-950, #1a120e);
  --text: var(--color-brand-900, #3a2418);
  --muted: var(--color-brand-neutral, #4a4a46);
  --button: var(--color-brand-700, #6b4a2e);
  --on-button: var(--color-brand-50, #faf5ee);
}
:root.dark {
  color-scheme: dark;
  --bg: var(--color-brand-950, #1a120e);
  --title: var(--color-brand-100, #f0e7da);
  --text: var(--color-brand-300, #d5c4ae);
  --muted: var(--brand-caption-dark, #c6b49d);
  --button: var(--color-brand-500, #a88462);
  --on-button: var(--color-brand-950, #1a120e);
}
* { box-sizing: border-box; }
body {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 100vh; min-height: 100dvh; margin: 0; padding: 4rem 1.5rem;
  background: var(--bg); color: var(--text); text-align: center;
  font: 1rem/1.5 system-ui, sans-serif; overflow-wrap: anywhere;
}
main { width: 100%; max-width: 20rem; }
svg { width: 2rem; height: 2rem; color: var(--muted); }
h1 { margin: 1rem 0 0; color: var(--title); font-size: 1.25rem; line-height: 1.3; }
p { margin: .5rem 0 0; }
button {
  width: 100%; min-height: 3rem; margin-top: 1.5rem; padding: .5rem 1rem; border: 0; border-radius: .75rem;
  background: var(--button); color: var(--on-button); font: inherit; font-weight: 600; cursor: pointer;
}
a { display: inline-flex; align-items: center; min-height: 2.75rem; margin-top: .75rem; padding: 0 .75rem; color: var(--title); font-weight: 500; }
:focus-visible { outline: 2px solid var(--title); outline-offset: 2px; }
.small { margin: 0; color: var(--muted); font-size: .875rem; }
#status { min-height: 1.5rem; }
</style>
<script>
try {
  var t = localStorage.getItem("overplanner-theme") || "system";
  if (t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
  var vars = JSON.parse(localStorage.getItem("overplanner-palette") || "null");
  for (var k in vars) document.documentElement.style.setProperty(k, vars[k]);
} catch (e) {}
document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
</script>
</head>
<body>
<main>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h.01M8.5 16.429a5 5 0 0 1 7 0M5 12.859a10 10 0 0 1 5.17-2.69M19 12.859a10 10 0 0 0-2.007-1.523M2 8.82a15 15 0 0 1 4.177-2.643M22 8.82a15 15 0 0 0-11.288-3.764M2 2l20 20"/></svg>
<h1>Can't reach your PC</h1>
<p>Check that it's on, and that Tailscale is connected on this phone.</p>
<button type="button">Retry</button>
<p id="status" class="small" role="status"></p>
<a href="/capture/">Open Capture</a>
<p class="small">It saves items until the PC is back.</p>
</main>
<script>
var button = document.querySelector("button"), message = document.getElementById("status"), trying = false;
// Reloads only once the PC answers, so the page doesn't flash.
function retry(asked) {
  if (trying) return;
  trying = true;
  if (asked) { button.textContent = "Trying…"; message.textContent = ""; }
  var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, ${WAIT_MS});
  fetch("/api/health", { cache: "no-store", signal: stop.signal })
    .then(function (r) { if (!r.ok) throw new Error(); location.reload(); })
    .catch(function () {
      trying = false;
      button.textContent = "Retry";
      if (asked) message.textContent = "Still can't reach it.";
    })
    .finally(function () { clearTimeout(timer); });
}
button.addEventListener("click", function () { retry(true); });
document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") retry(false); });
window.addEventListener("online", function () { retry(false); });
</script>
</body>
</html>`;
