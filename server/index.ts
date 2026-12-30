import { createApp } from "./app";
import { BackupService } from "./backup";
import { CategoryRepo } from "./categories";
import { Classifier } from "./classify/classifier";
import { JevClient } from "./classify/jev";
import { config } from "./config";
import { FeedbackRepo } from "./feedback";
import { ItemRepo } from "./items";
import { SearchIndex } from "./search";
import { SettingsRepo } from "./settings";

const PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;

async function main() {
  const categories = new CategoryRepo(config.dataDir, config.seedCategoriesFile);
  await categories.load();
  // Icons are only decoration, so a failure here never stops the server.
  await categories
    .fillBlankIcons()
    .then((done) => done && console.log(`Gave ${done.filled} categor${done.filled === 1 ? "y" : "ies"} an icon. The file as it was: ${done.copy}`))
    .catch((err) => console.error("Filling blank category icons failed:", err));

  const items = new ItemRepo(config.dataDir, categories);
  await items.load();

  const settings = new SettingsRepo(config.dataDir);
  await settings.load();

  const feedback = new FeedbackRepo(config.dataDir);
  await feedback.load();

  const backup = new BackupService(config.dataDir, settings);
  await backup.load();

  const search = new SearchIndex(items, categories);
  const jev = new JevClient(config.jev);
  const classifier = new Classifier(categories, jev, feedback);

  // Removal job: on startup, then once a day.
  const purge = () =>
    items
      .purgeDeleted()
      .then((n) => n > 0 && console.log(`Purged ${n} deleted item${n === 1 ? "" : "s"} past the 30-day hold.`))
      .catch((err) => console.error("Purge failed:", err));
  await purge();
  setInterval(purge, PURGE_INTERVAL_MS);

  const app = createApp({ categories, items, settings, search, classifier, feedback, backup, distDir: config.distDir });
  app.listen(config.port, config.host, () => {
    console.log(`Overplanner API on http://${config.host}:${config.port} (data: ${config.dataDir})`);
    console.log(jev.configured ? `JEV classification on (${config.jev.model}).` : "JEV_API_KEY not set: keyword rules only.");
    const { configured, path } = backup.status();
    console.log(configured ? `Backups every 6 hours to ${path}` : "No backup folder set: backups off.");
    backup.start();
  });
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
