import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BackupStatus } from "../../shared/types";
import { backupFailed } from "../lib/backup";
import type { Mark } from "../ui/StatusMark";

const SHOW_MS = 2000;

// Running during a backup, then done or failed for a moment. Only a new time
// counts as either, so a backup that never reached the PC shows neither.
export function useBackupMark(backup: BackupStatus | null): Mark | null {
  const [result, setResult] = useState<"done" | "failed" | null>(null);
  const started = useRef<BackupStatus | null>(null);

  useLayoutEffect(() => {
    if (!backup) return;
    if (backup.running) {
      started.current ??= backup;
      setResult(null);
      return;
    }
    const before = started.current;
    started.current = null;
    if (!before) return;
    if (backup.lastSuccessAt !== before.lastSuccessAt) setResult("done");
    else if (backup.lastAttemptAt !== before.lastAttemptAt && backupFailed(backup)) setResult("failed");
  }, [backup]);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [result]);

  return backup?.running ? "running" : result;
}
