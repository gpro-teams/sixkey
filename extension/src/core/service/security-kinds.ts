// The kinds of the local security record (security-log.ts), by name: what Sixkey records and the settings page lists
// (src/options/SecurityCard.tsx, a label for every kind). Only the settings page and the service's types need the
// names: the record itself (the class every page and the worker build, the popup's and the side panel's included)
// checks a kind's form only (security-log.ts isKind), so that no page has to carry this list (about 165 B of the
// popup's counted bundle). No module imports it but for its types, so the popup and the side panel never load it
// (test/unit/bundle-budget-rules.test.ts, its first group); and every kind a caller passes is one of these:
// `SecurityKind` types it, and a source rule holds the first argument of every record(…) and recordAction(…) to a
// quoted name of this list, or to one of a few typed parameters it lists.

/**
 * Version 1:
 * - unlock_failed: a wrong master password, wherever it was asked: the lock screen, or again before an export
 *   (verifyPassword), a password change or a key rotation.
 * - recovery_failed: a wrong recovery code (unlocking with it, or resetting the password with it). A code that is not
 *   even well-formed is a typo, not a guess, and is not recorded.
 * - recovery_used: the recovery code was accepted for an unlock. Recorded as soon as it is accepted, before the vault is
 *   opened, so whoever holds the code cannot avoid the entry (even if opening then fails).
 * - export_encrypted / export_plain / export_subset: recorded by the settings page after an export (recordExport).
 * - password_enabled (a device-key vault got its master password), password_changed, password_reset (by the recovery
 *   code), key_rotated, recovery_code_new: the keys changed.
 * - log_cleared: the log was cleared (with the master password); the one entry clear() leaves, so clearing is not silent.
 * Added by version 2:
 * - sync_on, sync_off, identity_restored, keys_adopted, device_approved, device_revoked, history_cleared: the server
 *   sync's (SYNC-DESIGN), whose client is not in the extension. Nothing records them, so they are not kinds
 *   (bundle-budget-rules: no kind nobody records); entries of theirs already in a record (a developer profile's) are
 *   kept there as a newer version's are, not listed.
 * - prf_enrolled / prf_removed / prf_failed: the device unlock (Touch ID / Windows Hello) added, removed, or an answer
 *   that did not open its wrap. prf_failed is not a wrong-password guess and is not counted with them. (A version keeps
 *   the entries of kinds it does not know, so a kind needs no reservation: the YubiKey kinds come with that feature.)
 * Added in version 2 without a bump: a new kind needs none, since a version keeps the entries of kinds it does not know
 * when it rewrites the record (security-log.ts StoredEntry; so does every version from this one on, and none before
 * shipped). keys_adopted_back, the server sync's (keys this device had committed before, adopted back from the server),
 * is not a kind, as the server sync's kinds above are not.
 * Added in version 2 without a bump (the rule above):
 * - pin_set / pin_removed: the PIN was set (or changed) / removed, each after the master password (or the PIN in force)
 *   was typed again; or the first PIN set on first run, right after the vault was made with the master password typed
 *   on that page (pin-admin.ts setFirstPin).
 * - pin_failed: a wrong PIN at the lock screen. A wrong guess like a wrong password: counted in FAILURES, so the popup's
 *   notice reports it. A PIN that is not even 4 to 8 digits is a typo, not a guess, and is not recorded.
 * - quick_ended: quick unlock was ended: the 5th wrong PIN, or "End quick unlock now". The Touch ID / Windows Hello
 *   gate's 12-hour end, a browser restart and the hard locks that follow a key change are not recorded.
 * pin_restart_on / pin_restart_off (the PIN's "Also after a restart" switch turned on / off) are not kinds: the PIN
 * always works after a restart, so there is no such switch and nothing records them (bundle-budget-rules: no kind
 * nobody records); entries of theirs already in a record are kept there as a newer version's are, not listed.
 * shares_made (recovery code shares of the current code) is not a kind either: there are no recovery code shares, and
 * its entries are kept in the same way.
 */
export const SECURITY_KINDS = [
  "unlock_failed",
  "recovery_failed",
  "recovery_used",
  "export_encrypted",
  "export_plain",
  "export_subset",
  "password_enabled",
  "password_changed",
  "password_reset",
  "key_rotated",
  "recovery_code_new",
  "log_cleared",
  "prf_enrolled",
  "prf_removed",
  "prf_failed",
  "pin_set",
  "pin_removed",
  "pin_failed",
  "quick_ended",
] as const;
export type SecurityKind = (typeof SECURITY_KINDS)[number];
