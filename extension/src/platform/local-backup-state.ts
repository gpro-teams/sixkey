// The backup in the Downloads folder's one record in storage.local (LB_KEY), which the worker writes (local-backup.ts) and
// the settings page's card reads.

/** A name this backup gives its files, as the browser may have numbered it. */
export const NAME_RE = /^sixkey-backup-[\w-]+(?: \(\d+\))?\.json$/;

/** Why the last run wrote nothing: the browser asks where to save; it refused the file; nothing would open it; no data. */
export type LbError = "asks" | "refused" | "no_password" | "unreadable";
/**
 * The file this computer writes: whose vault, its name without the browser's " (1)", its name, the vault's save counter
 * in it, its download.
 */
export type LbFile = { vaultId: string; base: string; name: string; seq: number; dl: number };
export type LbState = {
  v: 1;
  on: boolean;
  lastOk: number | null;
  err: LbError | null;
  errSince: number | null;
  pendingSince: number | null;
  retries: number;
  lastRun: number | null;
  file: LbFile | null;
};
export const NEW_LB_STATE: LbState = {
  v: 1,
  on: false,
  lastOk: null,
  err: null,
  errSince: null,
  pendingSince: null,
  retries: 0,
  lastRun: null,
  file: null,
};

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const ERRORS: readonly unknown[] = ["asks", "refused", "no_password", "unreadable"];

/** The record as stored; anything that is not one is a backup never turned on. */
export function parseLbState(x: unknown): LbState {
  if (!isRecord(x) || x.v !== 1 || typeof x.on !== "boolean") return NEW_LB_STATE;
  const time = (t: unknown) => (typeof t === "number" && Number.isFinite(t) ? t : null);
  const f = isRecord(x.file) ? x.file : null;
  const file =
    f && [f.vaultId, f.base, f.name].every((s) => typeof s === "string") && [f.seq, f.dl].every(Number.isSafeInteger)
      ? (f as unknown as LbFile)
      : null;
  return {
    v: 1,
    on: x.on,
    lastOk: time(x.lastOk),
    err: ERRORS.includes(x.err) ? (x.err as LbError) : null,
    errSince: time(x.errSince),
    pendingSince: time(x.pendingSince),
    retries: time(x.retries) ?? 0,
    lastRun: time(x.lastRun),
    file: file && NAME_RE.test(file.name) ? file : null,
  };
}
