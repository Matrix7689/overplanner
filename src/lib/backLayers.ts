// Makes the phone's Back close what's open (a sheet, the editor, a question)
// before it leaves the page.
//
// Each open layer has one extra history entry for the same page. This only
// keeps the two in step: after any change it adds or removes entries until
// there are as many as open layers. A Back that a layer refuses, or answers by
// opening a question, sorts itself out the same way.

type Layer = { requestClose: () => void };

export type HistoryPort = {
  // How many layers the current history entry stands for.
  depth: () => number;
  push: (depth: number) => void;
  go: (delta: number) => void;
};

export class BackLayers {
  private layers: Layer[] = [];
  private scheduled = false;
  private traveling = false; // our own go() hasn't arrived yet

  constructor(
    private readonly history: HistoryPort,
    // Runs a function once the current change is finished.
    private readonly defer: (run: () => void) => void,
  ) {}

  open(layer: Layer): () => void {
    this.layers.push(layer);
    this.schedule();
    return () => {
      this.layers = this.layers.filter((l) => l !== layer);
      this.schedule();
    };
  }

  // The current history entry changed, by Back, a link or our own go().
  onPop(): void {
    const ours = this.traveling;
    this.traveling = false;
    if (!ours && this.history.depth() < this.layers.length) this.layers.at(-1)?.requestClose();
    this.schedule();
  }

  // Also removes entries left by a reload, which closes everything.
  schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    this.defer(() => {
      this.scheduled = false;
      this.sync();
    });
  }

  private sync(): void {
    if (this.traveling) return;
    const depth = this.history.depth();
    for (let d = depth + 1; d <= this.layers.length; d++) this.history.push(d);
    if (depth > this.layers.length) {
      this.traveling = true;
      this.history.go(this.layers.length - depth);
    }
  }
}
