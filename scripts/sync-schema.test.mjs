// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkSchema } from "./sync-schema.mjs";

const published = readFileSync(new URL("../schema.service.json", import.meta.url), "utf8");

test("the published schema is a service schema and is passed on unchanged", () => {
  assert.equal(checkSchema(published), published);
});

test("the published schema knows the fields that flisk import writes", () => {
  const { properties } = JSON.parse(published);
  for (const name of ["container", "volumes", "configs", "healthCheck", "env", "command", "profiles"]) assert.ok(properties[name], name);
});

test("an error page or another schema is refused", () => {
  assert.throws(() => checkSchema("<html></html>"));
  assert.throws(() => checkSchema('{"$id":"https://flisk.sh/project-schema.json"}'), /\$id/);
  assert.throws(() => checkSchema('{"$id":"https://flisk.sh/schema.service.json","properties":{}}'), /appName/);
});
