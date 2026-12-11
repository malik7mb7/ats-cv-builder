import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { KEYS, t, hasString } from "../app/i18n.js";
import { checkCv } from "../app/checks.js";
import { createAppServer, DEFAULT_PORT } from "../scripts/serve.mjs";

const appDir = new URL("../app/", import.meta.url);
const sources = readdirSync(appDir, { recursive: true })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => f.endsWith(".js"))
  .map((f) => [f, readFileSync(new URL(f, appDir), "utf8")]);
const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("no source file parses strings as HTML or code, or talks to the network", () => {
  const banned = /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|navigator\.share|import\(/;
  for (const [name, text] of sources) assert.doesNotMatch(text, banned, name);
  // The only web addresses are XML namespace names inside the Word file, which are never loaded.
  for (const [name, text] of sources) {
    for (const url of text.match(/https?:\/\/[^\s"'<>]+/g) ?? []) {
      assert.match(url, /^http:\/\/(schemas\.openxmlformats\.org|purl\.org)\//, `${name}: ${url}`);
    }
  }
});

test("the page's security policy blocks every request and inline code", () => {
  assert.match(page, /default-src 'none'/);
  assert.match(page, /connect-src 'none'/);
  // The only image is the empty data: icon; without data: here the browser logs a policy error on every load.
  assert.match(page, /img-src data:;/);
  assert.match(page, /<link rel="icon" href="data:,">/);
  assert.match(page, /form-action 'none'/);
  assert.doesNotMatch(page, /https?:\/\/|<style|<script>| style=| on\w+=/);
});

test("every interface string exists in English and Arabic", () => {
  for (const key of KEYS) {
    assert.ok(t(key, "en").trim(), `en ${key}`);
    assert.ok(t(key, "ar").trim(), `ar ${key}`);
  }
});

test("every string the page asks for exists", () => {
  const main = sources.find(([name]) => name === "main.js")[1];
  const used = new Set([
    ...[...main.matchAll(/\bL\("([A-Za-z_]+)"\)/g)].map((m) => m[1]),
    ...[...main.matchAll(/(?:field|checkbox|button|entryList|bulletsField|radios)\((?:"[a-z]+", )?"([A-Za-z]+)"/g)].map((m) => m[1]),
  ]);
  for (const key of used) assert.ok(hasString(key), key);
});

test("every check has a message and a basis text in both languages", () => {
  const codes = /add\("([A-Za-z]+)"|add\(`\$\{kind\}(NoStart|NoEnd)`/g;
  const checks = sources.find(([name]) => name === "checks.js")[1];
  const found = new Set();
  for (const m of checks.matchAll(codes)) {
    if (m[1]) found.add(m[1]);
    else for (const kind of ["job", "school"]) found.add(`${kind}${m[2]}`);
  }
  assert.ok(found.size >= 18, `found ${found.size}`);
  for (const code of found) assert.ok(hasString(`check_${code}`), code);
  for (const basis of ["greenhouse", "recruiter", "consistency", "app"]) assert.ok(hasString(`basis_${basis}`), basis);
  for (const level of ["warn", "info"]) assert.ok(hasString(`level_${level}`), level);
  for (const f of checkCv({}, "2026-12")) assert.ok(hasString(`check_${f.code}`), f.code);
});

test("the interface promises nothing about scores or results", () => {
  const all = KEYS.flatMap((k) => [t(k, "en"), t(k, "ar")]).join("\n");
  assert.doesNotMatch(all, /(?<!not a )\bscore\b|guarantee|ATS[- ]proof|100%|beat the/i);
  assert.doesNotMatch(all, /نضمن|مضمون|درجة التوافق/);
  assert.match(t("noPromise", "en"), /No tool can promise/);
});

test("the local server serves only the app's own files", async () => {
  const server = createAppServer().listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const ok = async (path) => (await fetch(base + path)).status;
    assert.equal(await ok("/"), 200);
    assert.equal(await ok("/app/main.js"), 200);
    assert.equal(await ok("/app/vendor/arabic-kit/text.js"), 200);
    assert.equal(await ok("/app/vendor/arabic-kit/README.md"), 404);
    assert.equal(await ok("/css/styles.css"), 200);
    assert.equal(await ok("/package.json"), 404);
    assert.equal(await ok("/examples/lina-haddad-en.json"), 404);
    assert.equal(await ok("/app/../package.json"), 404);
    assert.equal(await ok("/app/%2e%2e/package.json"), 404);
  } finally {
    server.close();
  }
});

test("the page code keeps tabs apart, keeps Delete all, and stays usable by keyboard", () => {
  const main = sources.find(([name]) => name === "main.js")[1];
  const fn = (name) => main.slice(main.indexOf(`function ${name}(`), main.indexOf("\n}\n", main.indexOf(`function ${name}(`)));
  // Another tab's save or delete reloads this tab and cancels its waiting save.
  assert.match(main, /addEventListener\("storage"/);
  assert.match(main.slice(main.indexOf('addEventListener("storage"')), /cancelSave\(\);[\s\S]*store\.load\(\)/);
  // A finished save clears the timer, so leaving the page does not write again.
  assert.match(fn("cancelSave"), /saveTimer = 0/);
  assert.match(fn("persist"), /cancelSave\(\)/);
  // Drawing the page never saves, so Delete all is not undone by the empty CV shown next.
  assert.doesNotMatch(fn("render"), /persist/);
  assert.match(main.slice(main.indexOf('button("deleteAll"')), /cancelSave\(\);\s*store\.clear\(\)/);
  // A redraw keeps focus and opened panels; a half-typed date stays in its field.
  assert.match(fn("render"), /focusMark\(\)[\s\S]*restoreFocus/);
  assert.match(fn("panel"), /panelOpen\.get\(name\)/);
  assert.match(fn("dateField"), /dateDrafts/);
  // Import is a real button; Remove, Move up and Move down name the entry they act on.
  assert.doesNotMatch(main, /el\("label", \{ for: "import-file"/);
  assert.match(main, /button\("importJson", \(\) => input\.click\(\)\)/);
  assert.match(fn("entryList"), /label: `\$\{L\(key\)\}: \$\{which\}`/);
  // The PDF file name is set for any print, including Ctrl+P.
  assert.match(main, /addEventListener\("beforeprint"/);
  assert.match(main, /addEventListener\("afterprint"/);
  // Findings say their level in words, not only by colour.
  assert.match(main, /L\(`level_\$\{f\.level\}`\)/);
});

test("the server has its own default port, and the README names it", () => {
  // Not 8080: the browser keeps saved data per address, so apps on the same port share it.
  assert.equal(DEFAULT_PORT, 8095);
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /Open http:\/\/127\.0\.0\.1:8095\//);
  assert.doesNotMatch(readme, /127\.0\.0\.1:8080/);
});
