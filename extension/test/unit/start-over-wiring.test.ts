// The settings page's start over, read as source. Starting over erases what is left of an unreadable vault, or a locked
// one that nothing opens any more: the page puts it behind typing DELETE (options/Misc.tsx ConfirmStartOver), so every way
// into the wizard's start over is that confirmed button.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const DIR = resolve(__dirname, "../../src/options");
function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.tsx?$/.test(n)) out.push(p);
  }
  return out;
}

describe("the settings page's start over", () => {
  it("only the confirmed button starts the start-over wizard", () => {
    const starts: string[] = [];
    for (const f of files(DIR))
      for (const m of readFileSync(f, "utf8").matchAll(/mode:\s*"startOver"/g))
        starts.push(
          `${f
            .slice(DIR.length + 1)
            .split("\\")
            .join("/")}@${m.index}`,
        );
    // the wizard's own type names the mode (FirstRun.tsx SetupStart); Misc.tsx's button is the one start
    expect(starts.filter((x) => !x.startsWith("Misc.tsx@") && !x.startsWith("FirstRun.tsx@"))).toEqual([]);
    expect(starts.filter((x) => x.startsWith("Misc.tsx@"))).toHaveLength(1);
    expect(readFileSync(join(DIR, "Misc.tsx"), "utf8")).toMatch(
      /disabled=\{confirm !== "DELETE"\}[^>]*onClick=\{\(\) => onSetup\(\{ mode: "startOver", [^>]*\}\)\}/,
    );
    expect(readFileSync(join(DIR, "FirstRun.tsx"), "utf8")).toMatch(/\| \{ mode: "startOver"; over\?: VaultAt \}/);
  });
});
