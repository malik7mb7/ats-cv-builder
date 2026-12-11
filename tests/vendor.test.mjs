import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// The vendored copy must stay byte-for-byte equal to arabic-kit v0.1.2 js/text.js.
// Line endings are normalised and a leading BOM is removed, so a Windows checkout gives the same hash.
const UPSTREAM = { tag: "v0.1.2", file: "js/text.js", sha256: "2b15ee31426e1ddd2f585e987c426d65253710a714056f54512f56ab73200747" };

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

test("app/vendor/arabic-kit/text.js is arabic-kit v0.1.2 js/text.js", () => {
  const hash = createHash("sha256").update(read("../app/vendor/arabic-kit/text.js")).digest("hex");
  assert.equal(hash, UPSTREAM.sha256);
});

test("the vendor README names the tag and the hash", () => {
  const readme = read("../app/vendor/arabic-kit/README.md");
  assert.match(readme, new RegExp(`tag \`${UPSTREAM.tag}\``));
  assert.ok(readme.includes(UPSTREAM.sha256));
});
