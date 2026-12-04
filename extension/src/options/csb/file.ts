// "Choose file" with a downloaded cloud backup: a file in the cloud format (format.ts sixkey-cloud-backup), as an
// earlier version's Google Drive backup wrote it or as one kept on a USB stick, opened here with the master password or
// the recovery key, as a restore from Chrome Sync opens its copies (open.ts, restore.ts), only with nothing behind it
// to continue. In every build.
import { parseCloudBackup } from "../../core/cloud/format";
import type { CloudRestore } from "../../core/cloud/restore";
import { openBackups } from "./open";

/** The file opened with what was typed; null when that does not open it, "typo" for a recovery key mistyped (open.ts).
 *  Throws when it is not a valid cloud backup. */
export async function openCloudFile(
  json: unknown,
  typed: string,
  device: string,
): Promise<CloudRestore | null | "typo"> {
  const backup = await parseCloudBackup(json);
  const now = Date.now();
  return openBackups([{ id: "file", head: "file", modified: now, backup }], typed, { now, device });
}
