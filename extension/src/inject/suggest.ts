// Automatic filling's content script: the code box noticed and, only in a build with the in-page suggestion's release
// gate open, the suggestion drawn next to it. Registered by the worker (platform/autofill-register.ts) for the sites
// the user turned on, and only while storage.local and storage.session are closed to content scripts. It runs in
// Sixkey's ISOLATED world after inject/otp.js, the Fill button's finder, and uses that same finder (`__skOtp`, one per
// page): no detection of its own, and the same tokens the Fill button and the shortcut use.
//
// With the gate closed (scripts/suggest-ui.mjs; the store build), what it does, all of it:
//   - it listens, in the capture phase and passively (it never cancels or changes an event), for the user's entering an
//     <input> a code could be typed into: a pointerdown on it, or the Tab key let go in it, that the browser marks as the
//     user's (`isTrusted`). Typing in it is not entering it: a user who types the code by hand is left alone. A page's own
//     focus(), autofocus, or an event the page made itself is never a reason to look;
//   - then, at most once every 2 s for the same box, it asks the finder to look, and when the box the user is in is one the
//     finder names as a code box (score 60 or more, not weak, room for a 6- or 8-digit code), it sends the worker one
//     message, `{type: "sk-af-cand"}`, each time: no field, no token, nothing of the page.
//     The worker takes who sent it from the browser (sender-policy.ts contentSender), checks the site again, and fills the
//     box, opens Sixkey to unlock, or sets the toolbar badge of that tab; this script gets no answer;
//   - nothing else: no element, attribute, style, event or global the page can see (`__skOtp` and this file's state live
//     in the isolated world), no storage, no network, no other message, no timer. check-dist holds the built file to that.
//
// With the gate open (the e2e build until it is flipped), none of the list above holds as written: ./suggest-ui.ts
// takes over the listening (still only the user's own events), and the page gets an element of Sixkey's (`sixkey-suggest`,
// its content in a closed shadow root), Esc consumed while the suggestion is shown, the worker's answer to `sk-af-cand`, a
// second message (`sk-af-open`, the suggestion's click) and a frame loop while it is shown. Still no storage and no
// network. Its header says what and why; check-dist holds that build to its own rules (`checkSuggestion`).
import { watcher, type Finder } from "./suggest-core";
import { startSuggestion } from "./suggest-ui";

// The in-page suggestion's release gate (scripts/suggest-ui.mjs, the build's define): with it open the content script
// draws its suggestion next to the box (./suggest-ui.ts); with it closed this file holds none of it, and
// ./suggest-ui.ts is not in the build (scripts/suggest-guard.mjs).
declare const __SUGGEST_UI__: boolean;
const SUGGEST_UI = typeof __SUGGEST_UI__ === "boolean" && __SUGGEST_UI__;

const finder = () => (globalThis as { __skOtp?: Finder }).__skOtp;
/** The one message; a context Chrome has since cut off (Sixkey reloaded) throws: then there is no one to tell. */
const send = () => {
  try {
    void chrome.runtime.sendMessage({ type: "sk-af-cand" }).catch(() => undefined);
  } catch {
    /* no extension context any more */
  }
};
const onEvent = watcher(finder, send);
const listen = (e: Event) => {
  if (e.type !== "keyup" || (e as KeyboardEvent).key === "Tab") onEvent(e);
};
if (!SUGGEST_UI) document.addEventListener("pointerdown", listen, { capture: true, passive: true });
if (!SUGGEST_UI) document.addEventListener("keyup", listen, { capture: true, passive: true });
if (SUGGEST_UI) startSuggestion(finder); // the gate open: the suggestion's own listeners, which tell the worker too
