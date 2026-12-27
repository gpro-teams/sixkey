// The backup in the Downloads folder, in the service worker: while it is on, every change of the vault is written, as one
// encrypted file, into "Sixkey" in the browser's downloads folder. Uninstalling an extension, or losing the browser's
// profile, takes its storage with it; a file there stays.
//   - What: the cloud backup's file (core/cloud/format.ts), made from the generation as the store reads it with no key, so
//     it is written while Sixkey is locked too. The master password or the recovery key opens it, with "Choose file".
//   - When: csb-worker.ts's scheduling (createSchedule), under alarms of its own. Every run writes, the daily one too: a
//     file removed from the folder is back within a day (chrome.downloads tells of a removal late, or not at all).
//   - Under which name: one file per vault and month. The first write of a name never replaces a file ("uniquify"), and
//     the name the browser gave it is the only one overwritten afterwards: so neither a new vault after a reinstall, nor
//     a vault restored from an older copy, nor the store's fall back to one (cloud-mark.ts forgets the name) replaces a
//     file that may hold more.
//   - `downloads` is an optional permission: asked for in the click that turns the backup on, given back when it is
//     turned off. `downloads.ui` goes with it, to write without the browser's download bubble.
//   - A browser set to ask where to save each file opens its dialog at every write. No extension can read that setting: a
//     download still without a file name after ASK_MS is waiting for the dialog. Nothing more is written until the user
//     asks for it on the card ("asks").
import { CloudBackupError, cloudBackupText, makeCloudBackup } from "../core/cloud/format";
import { toB64, utf8 } from "../core/crypto/bytes";
import type { Generation } from "../core/storage/format";
import type { KV, Lock } from "../core/storage/kv";
import type { LoadResult } from "../core/storage/store";
import { LB_KEY } from "./cloud-mark";
import { NAME_RE, parseLbState, type LbError, type LbFile, type LbState } from "./local-backup-state";
import { createSchedule, failedWith, LAST_BACKUP_KEY, SOON_MS, succeeded, type Alarms } from "./csb-worker";

export const LB_SOON_ALARM = "sk-lb-soon";
export const LB_RETRY_ALARM = "sk-lb-retry";
/** How long a download may be without a file name before it is taken to wait for a dialog. */
export const ASK_MS = 3_000;
/** How long one write may take. */
const WRITE_MS = 60_000;
const POLL_MS = 250;
/** The folder inside the browser's downloads folder. */
export const LB_FOLDER = "Sixkey";

/** The part of chrome.downloads this needs. */
export type Downloads = Pick<typeof chrome.downloads, "download" | "search" | "cancel" | "erase" | "setUiOptions">;

class LbFailure extends Error {
  constructor(readonly code: LbError) {
    super(code);
  }
}

/** The month's file of a vault: "sixkey-backup-1a2b3c4d-2026-12". */
export function baseName(vaultId: string, now: number): string {
  const t = new Date(now);
  return `sixkey-backup-${vaultId.slice(0, 8)}-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
}

/** Shows or hides the browser's download button and bubble; the write goes on without it where that fails. */
async function showDownloads(dl: Downloads, enabled: boolean): Promise<void> {
  try {
    await dl.setUiOptions({ enabled });
  } catch {
    /* another extension keeps them hidden, or the browser has no such option */
  }
}

/**
 * Writes `text` to the folder under `name`, replacing that file or, without `replace`, under the first free name, and
 * returns the name it got. The bubble opens when a download completes: it is hidden until the entry is off the list.
 */
export async function writeFile(...args: Parameters<typeof write>): Promise<string> {
  await showDownloads(args[0], false);
  try {
    return await write(...args);
  } finally {
    await showDownloads(args[0], true);
  }
}

async function write(
  dl: Downloads,
  name: string,
  text: string,
  replace: boolean,
  wait: (ms: number) => Promise<void>,
): Promise<string> {
  const id = await dl.download({
    url: `data:application/octet-stream;base64,${toB64(utf8(text))}`,
    filename: `${LB_FOLDER}/${name}`,
    conflictAction: replace ? "overwrite" : "uniquify",
    saveAs: false,
  });
  const drop = async (code: LbError): Promise<never> => {
    await dl.cancel(id).catch(() => undefined);
    await dl.erase({ id }).catch(() => undefined);
    throw new LbFailure(code);
  };
  for (let waited = 0; waited < WRITE_MS; waited += POLL_MS) {
    const item = (await dl.search({ id }))[0];
    if (!item) throw new LbFailure("refused");
    if (item.state === "complete") {
      const [folder, saved] = item.filename.split(/[\\/]/).slice(-2);
      // a dialog the user answered: every write would open it again
      if (folder !== LB_FOLDER || !NAME_RE.test(saved ?? "")) throw new LbFailure("asks");
      await dl.erase({ id }).catch(() => undefined);
      return saved!;
    }
    if (item.state === "interrupted") return drop(item.error === "USER_CANCELED" ? "asks" : "refused");
    if (item.filename === "" && waited >= ASK_MS) throw new LbFailure("asks"); // not cancelled: its dialog can still save
    await wait(POLL_MS);
  }
  return drop("refused");
}

export type LocalBackupDeps = {
  /** storage.local: the one record, and the backup reminder's time. */
  kv: KV;
  /** The records' lock, the store's recovery hook's too (cloud-mark.ts). */
  lock: Lock;
  load(): Promise<LoadResult>;
  /** chrome.downloads, or undefined without the permission. */
  downloads(): Downloads | undefined;
  /** Gives the permission back. */
  giveBack(): Promise<unknown>;
  alarms: Alarms;
  now(): number;
  app: string;
  soonMs?: number;
  wait?: (ms: number) => Promise<void>;
};

export function createLocalBackup(d: LocalBackupDeps) {
  const wait = d.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const stateOf = async () => parseLbState((await d.kv.get([LB_KEY]))[LB_KEY]);
  const edit = (fn: (s: LbState) => LbState) =>
    d.lock(async () => {
      const next = fn(await stateOf());
      await d.kv.set({ [LB_KEY]: next });
      return next;
    });
  const sched = createSchedule({
    // "asks" waits for the user: a change must not open the browser's dialog again
    on: () => stateOf().then((s) => s.on && s.err !== "asks"),
    state: stateOf,
    pending: (at) => edit((s) => ({ ...s, pendingSince: s.pendingSince ?? at })),
    once,
    alarms: d.alarms,
    now: d.now,
    soonMs: d.soonMs ?? SOON_MS,
    soon: LB_SOON_ALARM,
    retry: LB_RETRY_ALARM,
  });

  /** Writes the vault to its file of this month. */
  async function save(gen: Generation, was: LbFile | null): Promise<LbFile> {
    const dl = d.downloads();
    if (!dl) throw new LbFailure("refused");
    const { vaultId } = gen.envelope;
    const base = baseName(vaultId, d.now());
    // a save counter behind the file's: an older copy of the vault, whose file must not replace a newer one's
    const own = was?.vaultId === vaultId && was.base === base && was.seq <= gen.seq ? was : null;
    const text = cloudBackupText(await makeCloudBackup(gen, "both", d.app));
    const name = await writeFile(dl, own?.name ?? `${base}.json`, text, own !== null, wait);
    return { vaultId, base, name, seq: gen.seq };
  }

  async function once(): Promise<void> {
    const before = await stateOf();
    if (!before.on || before.err === "asks") return;
    const startedAt = d.now();
    sched.begin();
    const loaded = await d.load().catch(() => ({ status: "lost" }) as const);
    if (loaded.status === "empty") return; // no vault yet
    const was = (await stateOf()).file; // after the load, whose recovery may have made the store's hook forget the name
    try {
      if (loaded.status !== "ok") throw new LbFailure("unreadable");
      const file = await save(loaded.gen, was);
      await edit((s) => ({
        ...s,
        ...succeeded(d.now(), sched.changedSince()),
        file: was !== null && s.file === null ? null : file, // forgotten while this run wrote: the next takes a new name
      }));
      await d.kv.set({ [LAST_BACKUP_KEY]: d.now() });
      await d.alarms.clear(LB_RETRY_ALARM);
    } catch (e) {
      const err: LbError =
        e instanceof LbFailure
          ? e.code
          : e instanceof CloudBackupError
            ? e.code === "device_key" || e.code === "no_wrap"
              ? "no_password"
              : "unreadable"
            : "refused";
      const s = await edit((x) => ({ ...x, ...failedWith(x, err, startedAt, d.now()) }));
      await sched.retryAfter(s.retries, err !== "refused");
    }
  }

  /** A run the user asked for: also after "asks". True when the file is there. */
  async function now(): Promise<{ ok: boolean }> {
    await sched.idle();
    await edit((s) => ({ ...s, err: null, errSince: null, retries: 0 }));
    await sched.run();
    await sched.idle();
    const s = await stateOf();
    return { ok: s.on && s.err === null };
  }

  return {
    /** At the worker's start: a worker stopped during a write left the download button hidden until the browser closes. */
    async start(): Promise<void> {
      const dl = d.downloads();
      if (dl) await showDownloads(dl, true);
    },
    changed: () => sched.changed(),
    routine: (pendingAlarm: boolean) => sched.routine(pendingAlarm),
    alarm: (name: string) => sched.alarm(name),
    now,
    async on(): Promise<{ ok: boolean }> {
      // granted in the page a moment ago: the worker's own chrome.downloads may come after the message
      for (let i = 0; i < 20 && !d.downloads(); i++) await wait(100);
      if (!d.downloads()) return { ok: false };
      await edit((s) => ({ ...s, on: true }));
      return now();
    },
    /** Off, the permission given back; the files stay. */
    async off(): Promise<{ ok: boolean }> {
      await edit((s) => ({ ...s, on: false, err: null, errSince: null, pendingSince: null, retries: 0 }));
      await sched.idle();
      await d.alarms.clear(LB_SOON_ALARM);
      await d.alarms.clear(LB_RETRY_ALARM);
      await d.giveBack();
      return { ok: true };
    },
  };
}
