// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
// Keeps schema.service.json (https://flisk.sh/schema.service.json, which editors and the service definitions registry
// read) the same as the schema the Flisk CLI checks service.json with. The weekly sync docs job runs it and opens the
// pull request; by hand it sat 19 fields behind the CLI.
//   node scripts/sync-schema.mjs               write the CLI's schema
//   node scripts/sync-schema.mjs --from <file> read it from a local file instead of GitHub
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SOURCE = "https://raw.githubusercontent.com/flisk-sh/flisk-cli/main/runtime/engine/schemas/service-schema.json";
const ID = "https://flisk.sh/schema.service.json";

// Returns the text to publish. Refuses an answer that is not the service schema.
export function checkSchema(text) {
  const schema = JSON.parse(text);
  if (schema.$id !== ID) throw new Error(`the schema's $id is not ${ID}`);
  if (!schema.properties?.appName || !schema.properties?.port) throw new Error("the schema has no appName or port");
  return text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL("../schema.service.json", import.meta.url);
  const from = process.argv.indexOf("--from");
  let text;
  if (from !== -1) {
    text = readFileSync(process.argv[from + 1], "utf8");
  } else {
    const res = await fetch(SOURCE);
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    text = await res.text();
  }
  const before = readFileSync(file, "utf8");
  const after = checkSchema(text);
  if (after !== before) writeFileSync(file, after);
  console.log(after === before ? "schema.service.json already current" : "schema.service.json updated");
}
