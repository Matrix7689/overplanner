import assert from "node:assert/strict";
import test from "node:test";
import { BackLayers } from "../src/lib/backLayers";

// A browser history where go() arrives later, as in a real one.
function setup(entries = [0]) {
  let index = entries.length - 1;
  const queue: (() => void)[] = [];
  const layers = new BackLayers(
    {
      depth: () => entries[index],
      push: (depth) => {
        entries.splice(++index, Infinity, depth);
      },
      go: (delta) => void queue.push(() => travel(delta)),
    },
    (run) => void queue.push(run),
  );
  const travel = (delta: number) => {
    index += delta;
    layers.onPop();
  };
  const settle = () => {
    while (queue.length) queue.shift()!();
  };
  return { layers, settle, back: () => (travel(-1), settle()), at: () => ({ index, depth: entries[index] }) };
}

test("opening adds an entry and closing on screen removes it", () => {
  const { layers, settle, at } = setup();
  const close = layers.open({ requestClose: () => {} });
  settle();
  assert.deepEqual(at(), { index: 1, depth: 1 });
  close();
  settle();
  assert.deepEqual(at(), { index: 0, depth: 0 });
});

test("Back closes only the top layer", () => {
  const { layers, settle, back, at } = setup();
  const closed: string[] = [];
  const open = (name: string) => {
    const close = layers.open({ requestClose: () => (closed.push(name), close()) });
  };
  open("sheet");
  open("menu");
  settle();
  assert.equal(at().depth, 2);
  back();
  assert.deepEqual(closed, ["menu"]);
  assert.equal(at().depth, 1);
  back();
  assert.deepEqual(closed, ["menu", "sheet"]);
  assert.deepEqual(at(), { index: 0, depth: 0 });
});

test("Back on unsaved edits opens a question; Back again answers no; discarding closes both", () => {
  const { layers, settle, back, at } = setup();
  let asking = false;
  let closeQuestion = () => {};
  const ask = () => {
    asking = true;
    const close = layers.open({ requestClose: () => closeQuestion() });
    closeQuestion = () => ((asking = false), close());
  };
  const closeEditor = layers.open({ requestClose: ask });
  settle();
  back();
  assert.equal(asking, true);
  assert.equal(at().depth, 2);
  back();
  assert.equal(asking, false);
  assert.equal(at().depth, 1);
  back();
  closeQuestion();
  closeEditor();
  settle();
  assert.deepEqual(at(), { index: 0, depth: 0 });
});

test("a layer that refuses to close keeps its entry", () => {
  const { layers, settle, back, at } = setup();
  layers.open({ requestClose: () => {} });
  settle();
  back();
  assert.deepEqual(at(), { index: 1, depth: 1 });
});

test("an entry left over from before a reload is removed", () => {
  const { layers, settle, at } = setup([0, 1]);
  layers.schedule();
  settle();
  assert.deepEqual(at(), { index: 0, depth: 0 });
});
