import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanText, cleanDate, cleanCv, cleanLink, defaultCv, bulletsFromText, copyForLanguage, isEmptyCv, LIMITS,
} from "../app/model.js";
import { example } from "./helpers.mjs";

test("text loses control characters and direction overrides that could reorder printed text", () => {
  assert.equal(cleanText("Lina\u202E Haddad\u2066x\u2069\u200F"), "Lina Haddadx");
  assert.equal(cleanText("a\u0000b\u0007c"), "abc");
  assert.equal(cleanText("one\ntwo\tthree"), "one two three");
  assert.equal(cleanText("one\r\n\r\n\r\n\r\ntwo", 100, true), "one\n\ntwo");
  assert.equal(cleanText("x".repeat(500)).length, LIMITS.short);
  assert.equal(cleanText({ toString: () => "no" }), "");
  assert.equal(cleanText(2024), "2024");
  assert.equal(cleanText("\uD800bad"), "bad");
});

test("dates are year-month or year; anything else is empty", () => {
  assert.equal(cleanDate("2024-03"), "2024-03");
  assert.equal(cleanDate("2024-03-17"), "2024-03");
  assert.equal(cleanDate("2024"), "2024");
  assert.equal(cleanDate("2024-13"), "2024");
  assert.equal(cleanDate("03/2024"), "");
  assert.equal(cleanDate("1850-01"), "");
  assert.equal(cleanDate("next year"), "");
  assert.equal(cleanDate(undefined), "");
});

test("a CV is rebuilt field by field: unknown keys go, wrong types become empty", () => {
  const cv = cleanCv({
    id: "bad id!",
    lang: "fr",
    basics: { name: ["x"], email: "a@example.com", evil: "x" },
    work: [{ title: "Clerk", current: "yes", end: "2020-01", bullets: ["one", 5, "", null] }, "not an object"],
    __proto__: { polluted: true },
    script: "<script>",
  });
  assert.match(cv.id, /^cv-/);
  assert.equal(cv.lang, "en");
  assert.equal(cv.basics.name, "");
  assert.equal(cv.basics.email, "a@example.com");
  assert.equal("evil" in cv.basics, false);
  assert.equal("script" in cv, false);
  assert.equal(cv.work[0].current, false);
  assert.equal(cv.work[0].end, "2020-01");
  assert.deepEqual(cv.work[0].bullets, ["one", "5"]);
  assert.equal(cv.work[1].title, "");
  assert.deepEqual(Object.keys(cleanCv(null)), Object.keys(defaultCv()));
});

test("a current job has no end date", () => {
  const cv = cleanCv({ work: [{ title: "Clerk", start: "2022-01", end: "2023-01", current: true }] });
  assert.equal(cv.work[0].end, "");
});

test("lists are capped", () => {
  const cv = cleanCv({ work: Array.from({ length: 80 }, () => ({ title: "x", bullets: Array(40).fill("b") })) });
  assert.equal(cv.work.length, LIMITS.entries);
  assert.equal(cv.work[0].bullets.length, LIMITS.bullets);
});

test("bullet points: one per line, typed bullet signs and numbers removed", () => {
  assert.deepEqual(bulletsFromText("- one\n• two\n\n3) three\n  * four  \n2024 was good"), ["one", "two", "three", "four", "2024 was good"]);
});

test("copy for the other language keeps the content and changes only language and id", () => {
  const en = example("en");
  const ar = copyForLanguage(en, "ar", "cv-copy");
  assert.equal(ar.lang, "ar");
  assert.equal(ar.id, "cv-copy");
  assert.deepEqual(ar.work, en.work);
  assert.deepEqual(ar.basics, en.basics);
});

test("an untouched CV counts as empty; any typed value does not", () => {
  assert.equal(isEmptyCv(defaultCv("ar")), true);
  assert.equal(isEmptyCv({ ...defaultCv(), basics: { ...defaultCv().basics, name: "x" } }), false);
});

test("noncharacters such as U+FFFE and U+FFFF are removed: XML does not allow them", () => {
  assert.equal(cleanText("Sami\uFFFETest\uFFFF"), "SamiTest");
  assert.equal(cleanText("a\uFDD0b\uFDEFc\u{1FFFE}d\u{10FFFF}"), "abcd");
  const cv = cleanCv({ ...defaultCv("en", "n1"), basics: { name: "Omar\uFFFFKarim", summary: "x\uFFFE\ny", links: ["a.example\uFFFF"] } });
  assert.equal(cv.basics.name, "OmarKarim");
  assert.equal(cv.basics.summary, "x\ny");
  assert.deepEqual(cv.basics.links, ["a.example"]);
});

test("a scheme followed by digits is not taken for a host and port", () => {
  for (const bad of ["javascript:1/alert(document.domain)", "data:1/x", "vbscript:80", "javascript:80", "JAVASCRIPT:1/x"]) assert.equal(cleanLink(bad), "", bad);
  for (const good of ["localhost:8095/", "localhost:3000", "example.com:8080", "my-site.example.org:443/cv", "LOCALHOST:80/x"]) assert.equal(cleanLink(good), good, good);
});

test("links keep web, mail and phone addresses and drop other schemes", () => {
  assert.equal(cleanLink("linkedin.com/in/example"), "linkedin.com/in/example");
  assert.equal(cleanLink("https://example.com/a"), "https://example.com/a");
  assert.equal(cleanLink("mailto:a@example.com"), "mailto:a@example.com");
  assert.equal(cleanLink("example.com:8080/x"), "example.com:8080/x");
  for (const bad of ["javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,x", "vbscript:x", "file:///c/x"]) assert.equal(cleanLink(bad), "", bad);
  const cv = cleanCv({ ...defaultCv("en", "l1"), basics: { links: ["javascript:alert(1)", "github.com/example"] }, projects: [{ name: "P", link: "data:x" }] });
  assert.deepEqual(cleanCv({ ...defaultCv("en", "l2"), basics: { links: ["javascript:1/alert(1)", "example.com"] } }).basics.links, ["example.com"]);
  assert.deepEqual(cv.basics.links, ["github.com/example"]);
  assert.equal(cv.projects[0].link, "");
});
