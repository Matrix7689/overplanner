import { useEffect } from "react";
import { useBackupMark } from "../../components/useBackupMark";
import { backupFailed } from "../../lib/backup";
import { formatDateTime } from "../../lib/dates";
import { useStore } from "../../store/useStore";
import { Button } from "../../ui/Button";
import { StatusMark } from "../../ui/StatusMark";
import { Section, Status } from "./parts";

export function BackupSection() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const backup = useStore((s) => s.backup);
  const refresh = useStore((s) => s.refreshBackup);
  const forceBackup = useStore((s) => s.forceBackup);
  const mark = useBackupMark(backup);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <Section
      title="Backup"
      description="Every 6 hours, data/ is copied into a new dated folder here. Use a Google Drive for desktop folder so it reaches the cloud."
    >
      <label className="block text-sm">
        <span className="text-body">Backup folder</span>
        <input
          value={settings.backupPath}
          onChange={(e) => updateSettings({ backupPath: e.target.value })}
          placeholder="G:\My Drive\Overplanner backups"
          className="mt-1 w-full rounded-lg border border-line bg-transparent px-3 py-2 font-mono max-md:h-11 text-sm text-title outline-none focus:border-accent"
        />
      </label>
      <label className="flex items-center gap-3 text-sm max-md:flex-wrap">
        <span className="text-body">Backups to keep</span>
        <input
          type="number"
          min={1}
          max={1000}
          value={settings.backupKeep}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            if (n >= 1 && n <= 1000) updateSettings({ backupKeep: n });
          }}
          className="w-20 rounded-lg border border-line bg-transparent px-2 py-1 max-md:h-11 text-sm text-title outline-none focus:border-accent"
        />
        <span className="text-xs text-faint">Older overplanner-… folders are deleted. Nothing else in the folder is touched.</span>
      </label>

      {backup && (
        <div className="space-y-3 border-t border-line pt-3">
          <Status
            label="Last backup"
            value={backup.lastSuccessAt ? formatDateTime(backup.lastSuccessAt) : "None yet"}
          />
          {backup.lastSuccessFolder && <Status label="Saved to" value={backup.lastSuccessFolder} />}
          {backupFailed(backup) && (
            <p className="rounded-lg bg-warn-soft px-3 py-2 text-xs text-warn">
              Last attempt failed at {formatDateTime(backup.lastAttemptAt!)}: {backup.lastError}
            </p>
          )}
          <Status
            label="Next scheduled"
            value={backup.configured && backup.nextRunAt ? formatDateTime(backup.nextRunAt) : "Off until a folder is set"}
          />
          <Button variant="outlined" size="sm" onClick={() => void forceBackup()} disabled={!backup.configured || backup.running}>
            {mark && <StatusMark status={mark} />}
            Back up now
          </Button>
        </div>
      )}
    </Section>
  );
}
