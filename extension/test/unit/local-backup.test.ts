// The backup in the Downloads folder in the service worker (src/platform/local-backup.ts), over a fake chrome.downloads
// that keeps a folder as Chrome does (uniquify, overwrite, the save dialog) and real vaults.
import { beforeAll, expect, it } from "vitest";
import { openCloudFile } from "../../src/options/csb/file";
import type { Generation } from "../../src/core/storage/format";
import { createMutex, MemoryKV } from "../../src/core/storage/kv";
import { LB_KEY, markCsbHeld } from "../../src/platform/cloud-mark";
import {
  ASK_MS,
  createLocalBackup,
  LB_RETRY_ALARM,
  LB_SOON_ALARM,
  type Downloads,
} from "../../src/platform/local-backup";
import { parseLbState } from "../../src/platform/local-backup-state";
import { account, PASSWORD, protectedKeys, seal, vaultOf, type Keys } from "../helpers/cloud";

const T = new Date(2026, 11, 27, 12).getTime();
let keys: Keys;
let g1: Generation;
let g2: Generation;
beforeAll(async () => {
  keys = await protectedKeys();
  const v = keys.keyring.vaultId;
  g1 = await seal(keys, vaultOf(v, [account("GitHub", "JBSWY3DPEHPK3PXP")]), 1);
  g2 = await seal(keys, vaultOf(v, [account("GitHub", "JBSWY3DPEHPK3PXP"), account("GitLab", "JBSWY3DPEHPK3PXP")]), 2);
});

/** A downloads folder, which outlives the profiles that write to it. */
type Folder = Map<string, string>;
function world(folder: Folder = new Map(), o: { asks?: boolean } = {}) {
  const kv = new MemoryKV();
  const lock = createMutex();
  const s = { t: T, gen: g1, asks: o.asks ?? false, dialogs: 0, granted: true, ui: true, popped: 0 };
  let ids = 0;
  const items = new Map<number, { id: number; state: string; filename: string; error?: string }>();
  const dl = {
    download: async (d: { url: string; filename: string; conflictAction: string }) => {
      const id = ++ids;
      if (s.asks) {
        s.dialogs++;
        items.set(id, { id, state: "in_progress", filename: "" });
        return id;
      }
      let key = d.filename;
      if (d.conflictAction === "uniquify")
        for (let n = 1; folder.has(key); n++) key = d.filename.replace(/\.json$/, ` (${n}).json`);
      folder.set(key, atob(d.url.split(",")[1]!));
      items.set(id, { id, state: "complete", filename: `/Users/someone/Downloads/${key}` });
      if (s.ui) s.popped++;
      return id;
    },
    search: async ({ id }: { id: number }) => [items.get(id)].filter((i) => i !== undefined),
    cancel: async (id: number) => void Object.assign(items.get(id)!, { state: "interrupted", error: "USER_CANCELED" }),
    erase: async ({ id }: { id: number }) => void items.delete(id),
    setUiOptions: async ({ enabled }: { enabled: boolean }) => {
      if (enabled) s.popped += [...items.values()].filter((i) => i.state === "complete").length;
      s.ui = enabled;
    },
  } as unknown as Downloads;
  const alarms = new Map<string, number>();
  const w = createLocalBackup({
    kv,
    lock,
    load: async () => ({ status: "ok", gen: s.gen }) as never,
    downloads: () => (s.granted ? dl : undefined),
    giveBack: async () => (s.granted = false),
    alarms: { create: (n, i) => void alarms.set(n, i.when), clear: async (n) => alarms.delete(n) },
    now: () => s.t,
    app: "Sixkey 0.1.8",
    wait: async (ms) => void (s.t += ms),
  });
  const state = async () => parseLbState((await kv.get([LB_KEY]))[LB_KEY]);
  return { w, s, kv, lock, folder, alarms, state };
}
const NAME = () => `Sixkey/sixkey-backup-${keys.keyring.vaultId.slice(0, 8)}-2026-12`;
const accountsIn = async (text: string) => {
  const r = await openCloudFile(JSON.parse(text), PASSWORD, "device-1");
  return r && r !== "typo" ? r.vault.entries.map((e) => e.issuer).sort() : null;
};

it("keeps one file up to date, and never replaces one that another install or a fallen-back vault left", async () => {
  const a = world();
  expect(await a.w.on()).toEqual({ ok: true });
  a.s.gen = g2;
  await a.w.now();
  expect([...a.folder.keys()]).toEqual([`${NAME()}.json`]);
  expect(await accountsIn(a.folder.get(`${NAME()}.json`)!)).toEqual(["GitHub", "GitLab"]);
  expect([a.s.popped, a.s.ui]).toEqual([0, true]); // no download bubble, and the user's own downloads show theirs

  // removed from the folder: written again
  a.folder.clear();
  await a.w.now();
  expect(a.folder.size).toBe(1);

  // the store fell back to an older copy: its file gets a name of its own
  await markCsbHeld(a.kv, a.lock);
  a.s.gen = g1;
  await a.w.now();
  expect([...a.folder.keys()]).toEqual([`${NAME()}.json`, `${NAME()} (1).json`]);
  expect(await accountsIn(a.folder.get(`${NAME()}.json`)!)).toEqual(["GitHub", "GitLab"]);

  // or the vault on disk is an older one with no such notice
  a.s.gen = g2;
  await a.w.now();
  a.s.gen = g1;
  await a.w.now();
  expect([...a.folder.keys()].at(-1)).toBe(`${NAME()} (2).json`);

  // the extension installed anew, the same vault restored: nothing in the folder is replaced
  const b = world(a.folder);
  await b.w.on();
  expect([...a.folder.keys()].at(-1)).toBe(`${NAME()} (3).json`);
});

it("stops at a browser that asks where to save, until the user asks again, and gives the permission back when off", async () => {
  const { w, s, folder, alarms, state } = world(new Map(), { asks: true });
  expect(await w.on()).toEqual({ ok: false });
  expect(await state()).toMatchObject({ on: true, err: "asks", lastOk: null });
  expect(s.ui).toBe(true);
  expect(s.t - T).toBeGreaterThanOrEqual(ASK_MS);
  await w.changed();
  await w.routine(false);
  expect([s.dialogs, alarms.has(LB_SOON_ALARM), alarms.has(LB_RETRY_ALARM)]).toEqual([1, false, false]);

  s.asks = false;
  expect(await w.now()).toEqual({ ok: true });
  expect(folder.size).toBe(1);
  s.ui = false; // as a worker stopped during a write leaves it
  await w.start();
  expect(s.ui).toBe(true);
  await w.off();
  expect([s.granted, (await state()).on, folder.size]).toEqual([false, false, 1]);
});
