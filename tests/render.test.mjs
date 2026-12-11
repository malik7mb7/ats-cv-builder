import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cvPage, cvText } from "../app/render.js";
import { example, fakeDom } from "./helpers.mjs";

test("the English text file matches the saved example exactly", () => {
  const expected = readFileSync(new URL("../examples/lina-haddad-en.txt", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(cvText(example("en")), expected);
});

test("the Arabic text file is in typing order, with no direction marks added", () => {
  const text = cvText(example("ar"));
  const expected = readFileSync(new URL("../examples/lina-haddad-ar.txt", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(text, expected);
  assert.doesNotMatch(text, /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/);
  assert.match(text, /^لينا حداد\n/);
  assert.match(text, /آذار 2021 – حتى الآن/);
});

test("the Arabic page is right to left; e-mail and phone are isolated left to right", () => {
  const page = cvPage(fakeDom, example("ar"));
  assert.equal(page.attributes.dir, "rtl");
  assert.equal(page.attributes.lang, "ar");
  const ltr = page.all("span").filter((s) => s.attributes.dir === "ltr").map((s) => s.textContent);
  assert.deepEqual(ltr, ["lina.haddad@example.com", "+962 7 9000 0000", "linkedin.com/in/example-lina-haddad"]);
});

test("the page uses real headings and lists, and no tables, pictures or links", () => {
  const page = cvPage(fakeDom, example("en"));
  assert.equal(page.all("h1").length, 1);
  assert.equal(page.all("h2").length, 6);
  assert.equal(page.all("li").length, 6);
  for (const tag of ["table", "img", "svg", "a", "header", "footer", "script", "style"]) assert.equal(page.all(tag).length, 0, tag);
});

test("the page and the text file have the same words in the same order", () => {
  for (const lang of ["en", "ar"]) {
    const words = (s) => s.toLocaleLowerCase(lang).split(/[\s|-]+/).filter(Boolean);
    const page = cvPage(fakeDom, example(lang));
    const pageText = page.all("#text").map((n) => n.text).join(" ");
    assert.deepEqual(words(pageText), words(cvText(example(lang))), lang);
  }
});

test("typed text stays text, never markup", () => {
  const cv = example("en");
  cv.basics.name = "<script>alert(1)</script>";
  cv.work[0].bullets = ['<img src=x onerror="alert(1)">'];
  const page = cvPage(fakeDom, cv);
  assert.equal(page.all("script").length, 0);
  assert.equal(page.all("img").length, 0);
  assert.ok(page.textContent.includes("<script>alert(1)</script>"));
});
