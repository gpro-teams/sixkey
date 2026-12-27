// The backup in the Downloads folder in the real extension (dist-e2e/, whose manifest holds `downloads` from the start:
// Playwright cannot answer Chrome's prompt for it): turned on at the end of first run, it writes a file, and writes it
// again after an account is added; a profile that never had Sixkey, as after an uninstall, restores from that file.
import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addByPaste,
  close,
  finishWizard,
  GITHUB_URI,
  launch,
  openOptions,
  openPopup,
  showSection,
  skipFirstPin,
  STRONG,
  type Profile,
} from "./harness";

const downloads = mkdtempSync(join(tmpdir(), "sixkey-downloads-"));
const open: Profile[] = [];
test.afterEach(async () => {
  for (const p of open.splice(0)) await close(p);
  rmSync(downloads, { recursive: true, force: true });
});

/** A profile whose browser saves into `downloads` by itself, as Chrome does, not under Playwright's names. */
async function profile(): Promise<Profile> {
  const dir = mkdtempSync(join(tmpdir(), "sixkey-e2e-"));
  mkdirSync(join(dir, "Default"));
  writeFileSync(
    join(dir, "Default/Preferences"),
    JSON.stringify({ download: { default_directory: downloads, prompt_for_download: false } }),
  );
  const p = await launch(dir);
  open.push(p);
  const page = p.ctx.pages()[0] ?? (await p.ctx.newPage());
  await (await p.ctx.newCDPSession(page)).send("Browser.setDownloadBehavior", { behavior: "default" });
  return p;
}
const files = () => readdirSync(join(downloads, "Sixkey"));

test("written to Downloads/Sixkey at every change, and restored from there on a new install", async () => {
  test.setTimeout(150_000);
  const a = await profile();
  const pop = await openPopup(a);
  const [opt] = await Promise.all([a.ctx.waitForEvent("page"), pop.locator("#start-secure").click()]);
  await finishWizard(opt);
  await expect(opt.locator("#lb-card")).toHaveAttribute("data-state", "off");
  await opt.locator("#lb-on").click();
  await expect(opt.locator("#lb-card")).toHaveAttribute("data-state", "ok", { timeout: 20_000 });
  expect(files()).toHaveLength(1);
  const file = join(downloads, "Sixkey", files()[0]!);
  const empty = readFileSync(file, "utf8");

  await addByPaste(a, GITHUB_URI);
  await expect.poll(() => readFileSync(file, "utf8") !== empty, { timeout: 60_000 }).toBe(true);
  expect(files()).toHaveLength(1);
  await opt.reload();
  await showSection(opt, "backup");
  await expect(opt.locator("#lb-card")).toHaveAttribute("data-state", "ok");

  // removed from the folder: written again
  rmSync(file);
  await opt.locator("#lb-now").click();
  await expect.poll(() => existsSync(file), { timeout: 20_000 }).toBe(true);
  expect(files()).toHaveLength(1);

  const b = await profile();
  const start = await openOptions(b);
  await start.locator("#fr-to-restore").click();
  await start.locator("#fr-backup-file").setInputFiles(file);
  await start.locator("#fr-open-pw").fill(STRONG);
  await start.locator("#fr-open").click();
  await start.locator("#fr-finish").click({ timeout: 30_000 });
  await skipFirstPin(start);
  await expect(start.locator("#fr-hint")).toBeVisible();
  const list = await openPopup(b);
  await expect(list.locator("body")).toContainText("GitHub");
});
