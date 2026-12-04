# Sixkey roadmap

Where Sixkey stands and what comes next. Nothing here is a promise of a date, and the order can change.

## In the Chrome Web Store

The extension's store build is a local authenticator: no host permission at install, no way to turn sync on, and no
network request of its own.

- TOTP codes (RFC 6238; SHA-1, SHA-256, SHA-512; 6 or 8 digits), with the accounts that match the current site first.
  HOTP accounts are stored and backed up; they do not generate codes yet.
- Adding accounts from `otpauth://` links, Google Authenticator export QR codes, a QR code on the page or in a pasted
  screenshot, key lines, files (link lists, the unencrypted exports of Aegis, 2FAS, andOTP, Raivo, Bitwarden, FreeOTP+
  and Proton Authenticator, CSV, QR images; encrypted exports are named, not opened), the computer's camera, and Sixkey
  backups. After an import from a file, Sixkey offers to delete that file.
- The encrypted vault: a vault key protected by your own master password and by a random recovery key, and several
  local copies so that a crash or a damaged write does not lose saved data. A very weak master password is refused; one
  under about 50 bits gets a warning and "use anyway". A generator makes one on request.
- Quick unlock: a PIN of 4 to 8 digits, also after a browser restart (5 wrong tries in a row ask for the master
  password), and Touch ID or Windows Hello through a passkey with the WebAuthn PRF extension.
- Your PIN or master password again before every export, and a local record of wrong tries and of exports.
- Fill: a Fill button and a `Fill code` shortcut type the current code into the page's code box, for an account
  registered for that site, on your click only. On sites you turn on one at a time, the toolbar icon shows when a code
  can be filled, and the shortcut pressed while Sixkey is locked fills the code once you unlock. Every build carries the
  site rules' bundle, which Fill reads.
- Backup in Chrome sync: an encrypted copy of the vault in the browser's own sync storage, written about 30 seconds after
  each change (also while Sixkey is locked), which Chrome's sync carries to your other computers signed in to the same
  Google account. A new computer restores it with the master password or the recovery key. Its status is always shown.
  An encrypted backup file can also be saved by hand.
- The list in the browser's side panel instead of the popup, and the View menu (theme, rows, order, hidden codes) one
  click from the search field.

Built, and off in the store build until they pass checks in a real Chrome: a code suggestion next to the code box
(clicking it opens Sixkey's own popup to confirm), and signed updates of the site rules.

## Next

- Backing up to a folder you choose (iCloud Drive, OneDrive, Dropbox), uploaded by the system's own cloud program.
- The toolbar hint on any page with a code box (`declarativeContent`).
- HOTP codes.
- Measuring Windows Hello on real hardware.
- An external review of the local vault.

## Sync server

The design is [docs/SYNC-DESIGN.md](docs/SYNC-DESIGN.md) (in Chinese). The contract (`api/openapi.yaml`, the shared
known-answer vectors, a separately written Python reference) and the sync API server (FastAPI, PostgreSQL) are built and
tested. The server runs in development and test mode only, and the extension has no sync client: one person's devices
share the vault through Chrome sync.

Not started: application-layer encryption of the server's key bundles and write keys with a key management service, and
go-live (the production sign-in provider, the hosted database, mail, the API domain and TLS). Before a hosted sync could
ship:

- the production sign-in provider and the go-live checklist of SYNC-DESIGN §9, verified on the real hosted service;
- end-to-end tests on a staging service, and on the oldest supported Chromium (140, the manifest's
  `minimum_chrome_version`);
- a sync client in the extension with a way to turn sync on, and manual checks of it and of the permission prompt on a
  real Chrome;
- the store's permission text and listing changed in the same release;
- an external design and cryptography review of the sync protocol.

The hosted service would be operated by VIEW TECH LTD, with its API at `https://api.sixkey.app` (the one origin a store
build would name; no build names any server now).

## Self-hosting

A **separate self-host build** of the extension, so that the store build keeps its one fixed API origin, and a sign-in
provider that needs only PostgreSQL and SMTP, after the hosted service is live. Details:
[docs/SELF-HOSTING.md](docs/SELF-HOSTING.md).

## YubiKey

Showing a YubiKey's own OATH codes through an optional native helper, and unlocking with a security key (PRF). Not
started: it needs code signing for the native helper on macOS and Windows. The helper will be licensed Apache-2.0.

## Reviews

No independent review has been done yet. Planned: a review of the local vault, a design and cryptography review of sync
before sync ships, and an implementation audit later.
