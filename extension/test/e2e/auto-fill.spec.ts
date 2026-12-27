// Automatic filling, on a site the user turned on: the user enters the code box and the code is there. The store build's own
// files run here (dist/, whose in-page suggestion is out), in a copy whose manifest has the e2e build's permissions,
// since a test cannot answer Chrome's prompt for a site.
import { expect, test, type Page } from "@playwright/test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { codesNow, GRANTED_TLS, popupPage, windowOpen, world, type World } from "./autofill-helpers";
import { STRONG } from "./harness";

const EXT = resolve(import.meta.dirname, "../..");
let dist = "";
let w: World;
test.beforeAll(async () => {
  dist = mkdtempSync(join(tmpdir(), "sixkey-e2e-store-"));
  cpSync(join(EXT, "dist"), dist, { recursive: true });
  const read = (d: string) => JSON.parse(readFileSync(join(d, "manifest.json"), "utf8")) as Record<string, unknown>;
  const { optional_host_permissions: _none, ...own } = read(dist);
  const { permissions, optional_permissions, host_permissions } = read(join(EXT, "dist-e2e"));
  const manifest = { ...own, permissions, optional_permissions, host_permissions };
  writeFileSync(join(dist, "manifest.json"), JSON.stringify(manifest));
  w = await world({ surface: "popup", tls: true, accounts: ["example"], dist });
  const worker = w.p.ctx.serviceWorkers()[0]!;
  await worker.evaluate((h) => chrome.storage.local.set({ sk_af_sites: { v: 1, hosts: [h] } }), GRANTED_TLS);
  await expect
    .poll(() => worker.evaluate(async () => (await chrome.scripting.getRegisteredContentScripts()).length), {
      timeout: 20_000,
    })
    .toBe(1);
});
test.afterAll(async () => {
  await w?.close();
  rmSync(dist, { recursive: true, force: true });
});

const value = (page: Page) =>
  page.locator("input").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value).join(""));
const shape = (name: string) => `/shape?n=${encodeURIComponent(name)}`;

test("a click in the code box, or the Tab key into it, fills it: a single box, separate boxes, and a page the finder reads by its headings", async () => {
  test.setTimeout(120_000);
  for (const [path, enter] of [
    ["/otc", (p: Page) => p.locator("input").click()],
    ["/otc", (p: Page) => p.keyboard.press("Tab")],
    ["/seg6", (p: Page) => p.locator("input").first().click()],
    [shape("a code named a PIN"), (p: Page) => p.locator("input").click()],
    [shape("a two-factor page that offers an SMS as another way"), (p: Page) => p.locator("input").click()],
  ] as const) {
    const page = await w.tab(GRANTED_TLS, path);
    // the content script comes once the page has loaded: a click before that does nothing, and the user clicks again
    await expect(async () => {
      await enter(page);
      await expect
        .poll(async () => (await codesNow()).includes(await value(page)), { message: path, timeout: 8_000 })
        .toBe(true);
    }).toPass({ timeout: 40_000 });
    await page.close();
  }
});

test("not filled: a box the user has typed in until they empty it, a page's own focus(), a code sent by SMS", async () => {
  const typed = await w.tab(GRANTED_TLS, "/otc");
  await typed.evaluate(() => document.querySelector("input")!.focus());
  await typed.waitForTimeout(1500);
  expect(await value(typed)).toBe(""); // focused by the page alone
  await typed.keyboard.type("12");
  await windowOpen(14); // a fill near the end of a code's time waits for the next code first
  await typed.locator("input").click();
  // the click did reach the worker, which left the box alone and says on the icon that Sixkey can fill
  const badge = () =>
    w.p.ctx.serviceWorkers()[0]!.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      return chrome.action.getBadgeText({ tabId: tab!.id });
    });
  await expect.poll(badge, { timeout: 15_000 }).toBe("1");
  expect(await value(typed)).toBe("12");
  await typed.locator("input").fill("");
  await typed.waitForTimeout(2100); // the content script's one look per box in 2 s
  await typed.locator("input").click();
  await expect.poll(async () => (await codesNow()).includes(await value(typed)), { timeout: 15_000 }).toBe(true);
  await typed.close();
  const sms = await w.tab(GRANTED_TLS, "/sms");
  await sms.locator("input").last().click();
  await sms.waitForTimeout(1500);
  expect(await value(sms)).toBe("");
  await sms.close();
});

test("locked: the click opens Sixkey to unlock, and the password typed there fills the page", async () => {
  await w.p.ctx.serviceWorkers()[0]!.evaluate(() => chrome.storage.session.clear());
  await windowOpen(20);
  const page = await w.tab(GRANTED_TLS, "/otc");
  await page.locator("input").click();
  const pop = await popupPage(w.d, w.p);
  await pop.until("document.querySelector('#lock-fill')", "the line");
  expect(await value(page)).toBe("");
  await pop.eval(`(() => {
    const i = document.querySelector("#secret");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(STRONG)});
    i.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  await pop.until("!document.querySelector('form.lock button[type=submit]')?.disabled", "the button");
  await pop.eval("document.querySelector('form.lock button[type=submit]').click()");
  await expect.poll(async () => (await codesNow()).includes(await value(page)), { timeout: 20_000 }).toBe(true);
});
