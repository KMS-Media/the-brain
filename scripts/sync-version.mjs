#!/usr/bin/env node
// Keeps the version in package.json, package-lock.json and
// .claude-plugin/plugin.json identical.
//   node scripts/sync-version.mjs 0.2.6   set all to 0.2.6 (a leading "v" is ignored)
//   node scripts/sync-version.mjs --check fail if the files disagree
import { readFileSync, writeFileSync } from "node:fs";

const FILES = ["package.json", ".claude-plugin/plugin.json"];
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const read = (f) => JSON.parse(readFileSync(f, "utf8"));

const arg = process.argv[2];
if (arg === "--check") {
  const versions = FILES.map((f) => [f, read(f).version]);
  if (new Set(versions.map(([, v]) => v)).size > 1) {
    console.error("Version mismatch:\n" + versions.map(([f, v]) => `  ${f}: ${v}`).join("\n"));
    process.exit(1);
  }
  console.log(`Versions in sync: ${versions[0][1]}`);
} else {
  const version = (arg ?? "").replace(/^v/, "");
  if (!SEMVER.test(version)) {
    console.error("Usage: sync-version.mjs <x.y.z> | --check");
    process.exit(2);
  }
  // Replace only the version line so the files keep their formatting.
  const setFirst = (f, re) => {
    const text = readFileSync(f, "utf8");
    if (!re.test(text)) throw new Error(`no version field found in ${f}`);
    writeFileSync(f, text.replace(re, `$1${version}$2`));
  };
  const field = /^(  "version": ")[^"]*(")/m;
  for (const f of FILES) setFirst(f, field);
  // package-lock.json: top-level version and packages[""].version
  setFirst("package-lock.json", field);
  setFirst("package-lock.json", /("packages": \{\s*"": \{[^}]*?"version": ")[^"]*(")/);
  console.log(`Set version to ${version}`);
}
