// Comments and test titles across the repository say what the code does and why. How a change came about (who asked
// for it, when, which plan or review round it belonged to) belongs in the commit message, and a reference to a
// document outside the repository leads a reader nowhere (CONTRIBUTING.md).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "../../..");
const FOLDERS = ["extension/src", "extension/test", "extension/scripts", "api", "contract", "rules", "tools"];
const SKIP = new Set(["node_modules", ".venv", "__pycache__", "dist", "release", "published", "test-results"]);
const SLASH = /\.(ts|tsx|mjs|js|css)$/;
const HASH = /\.(py|sh|yml|yaml|toml)$/;

const RULES: [RegExp, string][] = [
  [new RegExp(["OWNER", "DECISIONS"].join("-")), "a folder that is not in this repository"],
  [
    /\bthe owner'?s (report|request|question|choice|decision|words|screenshot)\b|\bthe owner (asked|chose|said|reported|decided)\b/i,
    "who asked for the change",
  ],
  [/\b20\d\d-[01]\d-[0-3]\d\b/, "the date of a change"],
  [
    /\bPHASE0X-PLAN\b|\bAF\d-(\d[a-z]?|U\d)\b|\bCSB-[0-9R]\b|\bW[12][ab]\b|\b(re-)?review'?s? R\d|\bR\d-\d\d\b|\bRR\d\b/,
    "a plan or review round",
  ],
  [/\u8d1f\u8d23\u4eba|\u6240\u6709\u8005/, "who asked for the change"],
  [
    /\bdocs\/(design|audit|history|research)\b|\b(OWNER-CHECKLIST|RELEASING-THE-TREE|M0-NOTES)\b|\b[A-Z][A-Z0-9-]*-NOTES(\.md)?\b/,
    "a document outside the repository",
  ],
  [
    /\b(GM2|A4R|FIXa2|FIXb|AFSWITCH)\b|\bK3-\d|\bAUTOFILL\d[a-z]? patch\b|\bpatch \d+[a-z]?\b|\u00a70\.0[a-z]/,
    "a plan or review round",
  ],
  [
    /\b[Bb]udget work \d|\b[Ss]tage [1-9][a-z]?\b|\b(autofill\d[a-z]?|m\d|budget\d|cloudbk)-[a-z]/,
    "a plan or review round",
  ],
];

/** The comments of a file, line by line (1-based), and its test titles. */
function texts(path: string, src: string): { line: number; text: string }[] {
  const out: { line: number; text: string }[] = [];
  const lines = src.split("\n");
  let inBlock = false;
  lines.forEach((l, i) => {
    let text = "";
    if (SLASH.test(path)) {
      let rest = l;
      if (inBlock) {
        const end = rest.indexOf("*/");
        text += end < 0 ? rest : rest.slice(0, end);
        inBlock = end < 0;
        rest = end < 0 ? "" : rest.slice(end + 2);
      }
      const block = rest.search(/(^|\s)\/\*/);
      const line = rest.search(/(^|[\s;{}(),])\/\//);
      if (block >= 0 && (line < 0 || block < line)) {
        const body = rest.slice(block);
        const end = body.indexOf("*/", 2);
        text += end < 0 ? body : body.slice(0, end);
        inBlock = end < 0;
      } else if (line >= 0) text += rest.slice(line);
      const title = /\b(describe|it|test)(\.\w+(\([^)]*\))?)*\(\s*(["'`])((?:(?!\4).)*)\4/.exec(l);
      if (title) text += " " + title[5];
    } else if (HASH.test(path)) {
      const at = l.search(/(^|\s)#/);
      if (at >= 0) text = l.slice(at);
    }
    if (text.trim()) out.push({ line: i + 1, text });
  });
  return out;
}

// A working copy's own files that never leave it: the paths .git/info/exclude anchors at the root ("/path").
const LOCAL_ONLY = (() => {
  try {
    return readFileSync(join(ROOT, ".git/info/exclude"), "utf8")
      .split("\n")
      .filter((l) => l.startsWith("/"))
      .map((l) => join(ROOT, l.slice(1).replace(/\/$/, "")));
  } catch {
    return [];
  }
})();

const files: string[] = [];
function walk(dir: string) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n) || n.startsWith("dist") || n.startsWith(".")) continue;
    const p = join(dir, n);
    if (LOCAL_ONLY.includes(p)) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (SLASH.test(n) || HASH.test(n)) files.push(p);
  }
}
for (const f of FOLDERS) walk(join(ROOT, f));

describe("comments and test titles say what the code does, not how it came about", () => {
  it("the scan reaches the repository's code", () => {
    for (const f of FOLDERS) expect(files.some((p) => relative(ROOT, p).startsWith(f + "/"))).toBe(true);
  });
  it("no comment or test title names who asked, when, a plan or review round, or a document outside the repository", () => {
    const found: string[] = [];
    for (const p of files) {
      const rel = relative(ROOT, p).split("\\").join("/");
      for (const { line, text } of texts(rel, readFileSync(p, "utf8")))
        for (const [re, what] of RULES) if (re.test(text)) found.push(`${rel}:${line}: ${what}: ${text.trim()}`);
    }
    expect(found).toEqual([]);
  });
  it("every test file a comment or a test title names is in the repository", () => {
    const tests = new Set(files.map((p) => p.split(/[\\/]/).pop()!).filter((n) => /\.(test|spec)\.ts$/.test(n)));
    const found: string[] = [];
    for (const p of files) {
      const rel = relative(ROOT, p).split("\\").join("/");
      for (const { line, text } of texts(rel, readFileSync(p, "utf8")))
        for (const [name] of text.matchAll(/[\w.-]+\.(test|spec)\.ts\b/g))
          if (!tests.has(name)) found.push(`${rel}:${line}: ${name}`);
    }
    expect(found).toEqual([]);
  });
  it("no file names the decisions folder that is not in this repository, in a comment, a title or a string", () => {
    const folder = RULES[0]![0];
    const found = files
      .filter((p) => !p.endsWith("code-comments.test.ts") && folder.test(readFileSync(p, "utf8")))
      .map((p) => relative(ROOT, p));
    expect(found).toEqual([]);
  });
});
