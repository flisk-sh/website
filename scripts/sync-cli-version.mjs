// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// Keeps cli_version in _data/flisk.yml (the version in the header) at the latest @flisk-sh/flisk on npm. The weekly
// sync docs job runs it and opens the pull request; by hand it sat at 1.4.45 while npm was at 1.4.86.
//   node scripts/sync-cli-version.mjs            write the latest npm version
//   node scripts/sync-cli-version.mjs 1.4.90     write this version (tests, or a registry outage)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const REGISTRY = "https://registry.npmjs.org/@flisk-sh/flisk/latest";
const SEMVER = /^\d+\.\d+\.\d+$/;
const LINE = /^(cli_version:\s*)"[^"]*"/m;

// Puts version on the cli_version line, keeping its comment. Refuses anything that is not a plain x.y.z.
export function setCliVersion(yaml, version) {
  if (!SEMVER.test(version)) throw new Error(`not a version: ${version}`);
  if (!LINE.test(yaml)) throw new Error("no cli_version line in _data/flisk.yml");
  return yaml.replace(LINE, `$1"${version}"`);
}

export async function latestVersion(fetchImpl = fetch) {
  const res = await fetchImpl(REGISTRY, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`npm answered ${res.status}`);
  const { version } = await res.json();
  return version;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL("../_data/flisk.yml", import.meta.url);
  const version = process.argv[2] || (await latestVersion());
  const before = readFileSync(file, "utf8");
  const after = setCliVersion(before, version);
  if (after !== before) writeFileSync(file, after);
  // The version is not echoed: it can come from the command line, and only fixed text goes to the log.
  console.log(after === before ? "cli_version already current" : "cli_version updated in _data/flisk.yml");
}
