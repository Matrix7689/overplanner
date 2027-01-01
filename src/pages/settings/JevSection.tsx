import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { ClassifyResult } from "../../../shared/types";
import { api } from "../../lib/api";
import { formatDateTime } from "../../lib/dates";
import { useStore } from "../../store/useStore";
import { Button } from "../../ui/Button";
import { Section, Status } from "./parts";

const SAMPLE_TEXT = "Pick up Ethiopian beans before the Portland trip";

export function JevSection() {
  const classifier = useStore((s) => s.classifier);
  const refresh = useStore((s) => s.refreshClassifier);
  const categories = useStore((s) => s.categories);
  const [text, setText] = useState(SAMPLE_TEXT);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<ClassifyResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const test = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setTesting(true);
    setTestError(null);
    try {
      setResult(await api.classify({ text, jev: true }));
    } catch (err) {
      setTestError(err instanceof Error ? err.message : String(err));
    }
    setTesting(false);
    void refresh();
  };

  const jev = classifier?.jev;
  const last = jev?.lastCall;
  const top = result
    ? Object.entries(result.scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    : [];

  return (
    <Section title="JEV" description="TypeSafe AI classifier, called from the server. The API key stays on the server.">
      <Status
        label="Connection"
        value={!jev ? "Unknown" : jev.configured ? `Configured (${jev.model})` : "Not configured. Add JEV_API_KEY to .env and restart the server."}
      />
      <Status
        label="Last call"
        value={
          !last
            ? "None since the server started"
            : last.ok
              ? `OK at ${formatDateTime(last.at)}: ${last.latencyMs} ms${last.model ? `, ${last.model}` : ""}${last.inputTokens ? `, ${last.inputTokens.toLocaleString()} input tokens` : ""}`
              : `Failed at ${formatDateTime(last.at)}: ${last.error}`
        }
      />
      <Status label="Corrections logged" value={String(classifier?.feedbackCount ?? 0)} />

      {jev?.configured && (
        <form onSubmit={test} className="space-y-3 border-t border-line pt-3">
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-line bg-transparent px-3 py-1.5 text-sm max-md:h-11 text-title outline-none focus:border-accent"
              aria-label="Test text"
            />
            <Button type="submit" variant="outlined" size="sm" disabled={testing || !text.trim()}>
              {testing && <Loader2 className="size-3.5 animate-spin" />}
              Test
            </Button>
          </div>
          {testError && <p className="text-xs text-danger">{testError}</p>}
          {result && (
            <div className="space-y-1.5">
              <p className="text-xs text-caption">
                {result.jev.status === "ok" ? "JEV scores (merged with keyword rules):" : `JEV ${result.jev.status}: ${result.jev.error ?? ""}. Keyword scores:`}
              </p>
              {top.length === 0 && <p className="text-xs text-faint">No category scored above zero.</p>}
              {top.map(([slug, score]) => {
                const c = categories.find((x) => x.slug === slug);
                return (
                  <div key={slug} className="flex items-center gap-3 text-xs">
                    <span className="w-36 shrink-0 max-md:w-28 max-md:max-w-[35%] truncate">
                      {c?.name ?? slug}
                    </span>
                    <div className="h-1.5 flex-1 rounded-full bg-soft">
                      <div className="h-1.5 rounded-full" style={{ width: `${score * 100}%`, backgroundColor: c?.color ?? "#78716c" }} />
                    </div>
                    <span className="w-10 text-right font-mono tabular-nums text-caption">{score.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </form>
      )}
    </Section>
  );
}
