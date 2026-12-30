# Changelog

What changed for people who use the extension, by the version in the
[Chrome Web Store](https://chromewebstore.google.com/detail/bbfpkjnpfcddoagjiadebfafdfbckpho). Each date is the day the
store listed the version. The source of a version is the tag `v` plus its number, starting with `v0.1.7`: the public
history begins there.

## 0.1.9 (2026-12-30)

- Locked out with neither the master password nor the recovery key: "Use recovery key" now leads on to starting over with
  an empty vault. The old data can be saved to a file first, and backups made before stay.
- The Fill shortcut on a locked Sixkey that is not linked with Sixkey for Mac asks for the unlock first, also on a page
  where it finds no code box.

## 0.1.8 (2026-12-28)

- On a site you turn on, a click in the code box is enough: Sixkey fills the code by itself, and asks you to unlock first
  if it is locked.
- Fill finds the code box on many more sites, also where it is a single box with no name, and no longer takes a recovery
  code, device name or password field for one.
- Automatic backup to this computer: once turned on, an encrypted copy in Downloads/Sixkey is updated whenever your
  accounts change, and is still there after the extension is removed or the browser loses its data.
- First run restores from such a copy too, with the master password or the recovery key.

## 0.1.7 (2026-11-29)

- A long account name takes a second line in the list instead of being cut short. Compact rows keep one line.

## 0.1.6 (2026-11-27)

- The lookalike warning no longer appears on another subdomain of a site you already have an account for.

## 0.1.5 (2026-11-26)

- First run offers to set up a PIN right after the recovery key.
- Splitting the recovery key into shares is removed. The recovery key itself works as before.

## 0.1.4 (2026-11-25)

- Exports, deleting for good, clearing the security record, a new recovery key, and PIN and Touch ID or Windows Hello
  changes can be confirmed with your PIN instead of the master password.
- Changing the lock mode no longer asks for the master password at the next unlock.
- A weak password for a backup file gets a warning and "Use anyway". The 12-character minimum stays.

## 0.1.3 (2026-11-24)

- Each export in Settings › Backup has its own master password field, and says what it is waiting for.

## 0.1.2 (2026-11-22)

- Sixkey can link with the Sixkey app on the same Mac (Settings › Advanced).

## 0.1.1 (2026-11-19)

- First version in the Chrome Web Store.
