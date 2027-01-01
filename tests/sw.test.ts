import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { beforeEach, mock } from "node:test";
import vm from "node:vm";

// public/sw.js, run with just enough of a browser around it.
type Answer = Response | undefined;
let network: () => Promise<Response>;
let handlers: Record<string, (event: object) => void>;

beforeEach(() => {
  handlers = {};
  const scope = {
    addEventListener: (type: string, fn: (event: object) => void) => (handlers[type] = fn),
    skipWaiting: async () => {},
    location: { origin: "https://pc.test" },
    // Any use of storage fails the test.
    get caches() {
      throw new Error("it must not store anything");
    },
  };
  const context = { self: scope, location: scope.location, URL, Response, setTimeout, clearTimeout, Promise, fetch: () => network() };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), context);
});

const open = async (path: string, request: object = {}): Promise<Answer> => {
  let answer: Promise<Response> | undefined;
  handlers.fetch({ request: { url: `https://pc.test${path}`, method: "GET", mode: "navigate", ...request }, respondWith: (r: Promise<Response>) => (answer = Promise.resolve(r)) });
  return answer;
};
const isOurs = async (answer: Answer) => (await answer!.text()).includes("Can't reach your PC");

test("with the PC on, pages come from the PC, whatever it answers", async () => {
  for (const status of [200, 404, 500]) {
    network = async () => new Response("from the PC", { status });
    const answer = await open("/category/food");
    assert.equal(answer!.status, status);
    assert.equal(await answer!.text(), "from the PC");
  }
});

test("with the PC off, or Overplanner not running on it, our page is shown", async () => {
  network = async () => Promise.reject(new TypeError("Failed to fetch"));
  const answer = await open("/");
  assert.equal(answer!.status, 503);
  assert.match(answer!.headers.get("content-type")!, /text\/html/);
  assert.equal(answer!.headers.get("cache-control"), "no-store");
  assert.ok(await isOurs(answer));
  for (const status of [502, 503, 504]) {
    network = async () => new Response("proxy error", { status });
    assert.ok(await isOurs(await open("/")));
  }
});

test("it gives up after 6 seconds", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  // The worker took the real setTimeout before the mock, so load it again.
  const scope = { addEventListener: (type: string, fn: (event: object) => void) => (handlers[type] = fn), location: { origin: "https://pc.test" } };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self: scope, location: scope.location, URL, Response, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, Promise, fetch: () => new Promise(() => {}) });
  let done = false;
  const answer = open("/").then((a) => ((done = true), a));
  await Promise.resolve();
  mock.timers.tick(5900);
  await new Promise((r) => setImmediate(r));
  assert.equal(done, false);
  mock.timers.tick(200);
  assert.ok(await isOurs(await answer));
  mock.timers.reset();
});

test("it leaves Capture, the API, files and other sites alone", async () => {
  network = async () => Promise.reject(new Error("must not be asked"));
  assert.equal(await open("/capture/"), undefined);
  assert.equal(await open("/capture"), undefined);
  assert.equal(await open("/api/items"), undefined);
  assert.equal(await open("/api/items", { mode: "cors" }), undefined);
  assert.equal(await open("/assets/index.js", { mode: "no-cors" }), undefined);
  assert.equal(await open("/", { method: "POST" }), undefined);
  assert.equal(await open("/", { url: "https://elsewhere.test/" }), undefined);
});
