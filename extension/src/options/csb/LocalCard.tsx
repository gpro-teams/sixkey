// Settings › Backup's second card: the backup in the Downloads folder (platform/local-backup.ts), also offered at the end
// of first run. It needs no unlock. "Turn on" asks Chrome for `downloads` as the first thing its click does, then sends
// the worker sk-lb-on, whose answer comes once the first file is written. The state is the worker's one record, read
// again at every change of it.
import { useEffect, useRef, useState } from "preact/hooks";
import { LB_KEY } from "../../platform/cloud-mark";
import { parseLbState, type LbError, type LbState } from "../../platform/local-backup-state";
import { cs } from "../../ui/csb-text";
import { getLang } from "../../ui/i18n";
import { Icon } from "../icons";
import { BoxTitle } from "../shared";
import { ask } from "./merge";
import { ago } from "./model";

const TICK_MS = 30_000;
const ERROR_LINE: Record<LbError, string> = {
  asks: "lbAsks",
  refused: "lbRefused",
  no_password: "lbNoPassword",
  unreadable: "csUnreadable",
};

export function LocalCard() {
  const [ready, setReady] = useState(cs.words() != null);
  const [st, setSt] = useState<LbState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const acting = useRef(false);

  useEffect(() => {
    const read = () =>
      chrome.storage.local.get([LB_KEY]).then(
        (r) => setSt(parseLbState(r[LB_KEY])),
        () => undefined,
      );
    void cs.loaded.then(() => setReady(cs.words() != null));
    void read();
    const changed = (c: Record<string, unknown>) => {
      if (LB_KEY in c) void read();
    };
    chrome.storage.local.onChanged.addListener(changed);
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => {
      chrome.storage.local.onChanged.removeListener(changed);
      clearInterval(tick);
    };
  }, []);

  async function act(fn: () => Promise<unknown>): Promise<void> {
    if (acting.current) return;
    acting.current = true;
    setBusy(true);
    try {
      await fn();
    } catch {
      /* the permission not asked for: the card stays as it is */
    } finally {
      acting.current = false;
      setBusy(false);
    }
  }
  const turnOn = () =>
    act(async () => {
      if (await chrome.permissions.request({ permissions: ["downloads", "downloads.ui"] })) await ask("sk-lb-on");
    });

  if (!ready || !st) return null;
  const line = !st.on
    ? null
    : st.err !== null
      ? cs(ERROR_LINE[st.err])
      : st.pendingSince !== null || st.lastOk === null
        ? cs("lbWaiting")
        : cs("lbOk", ago(st.lastOk, now, getLang()));
  const good = st.err === null && st.pendingSince === null && st.lastOk !== null;
  return (
    <div class="box" id="lb-card" data-state={!st.on ? "off" : (st.err ?? (good ? "ok" : "waiting"))}>
      <BoxTitle icon="archive">{cs("lbTitle")}</BoxTitle>
      {!st.on && <p class="muted">{cs("lbBody")}</p>}
      {line !== null && (
        <p class={st.err ? "callout warn" : good ? "callout good" : "callout"} id="lb-status" role="status">
          <Icon name={st.err ? "alert" : good ? "check" : "info"} size={16} />
          <span>{line}</span>
        </p>
      )}
      <div class="row2">
        {!st.on && (
          <button class="btn" type="button" id="lb-on" disabled={busy} onClick={() => void turnOn()}>
            {cs("csOn")}
          </button>
        )}
        {st.on && (
          <button
            class="btn ghost sm"
            type="button"
            id="lb-now"
            disabled={busy}
            onClick={() => void act(() => ask("sk-lb-now"))}
          >
            {cs("csNow")}
          </button>
        )}
        {st.on && (
          <button
            class="btn ghost sm"
            type="button"
            id="lb-off"
            disabled={busy}
            onClick={() => void act(() => ask("sk-lb-off"))}
          >
            {cs("csOff")}
          </button>
        )}
      </div>
    </div>
  );
}
