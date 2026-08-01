import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the browser entry point mounts a canvas", async () => {
  const source = await readFile(new URL("../src/app/main.ts", import.meta.url), "utf8");

  assert.match(source, /document\.createElement\("canvas"\)/);
  assert.match(source, /clearRect/);
});
