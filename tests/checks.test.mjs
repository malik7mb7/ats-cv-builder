import { test } from "node:test";
import assert from "node:assert/strict";
import { checkCv, wordCount } from "../app/checks.js";
import { example } from "./helpers.mjs";

const codes = (cv, today = "2026-12") => checkCv(cv, today).map((f) => f.code);

test("the complete examples have no warnings", () => {
  for (const lang of ["en", "ar"]) {
    assert.deepEqual(checkCv(example(lang), "2026-12").filter((f) => f.level === "warn"), [], lang);
  }
});

test("missing name, e-mail, phone and experience are reported", () => {
  assert.deepEqual(codes({}), ["noName", "noEmail", "noPhone", "noExperience", "noSkills"]);
});

test("an e-mail address without a domain is reported", () => {
  const cv = example("en");
  cv.basics.email = "lina.haddad@example";
  assert.ok(codes(cv).includes("badEmail"));
});

test("job and degree problems name the entry", () => {
  const cv = example("en");
  cv.work.push({ title: "", org: "Example Shop", start: "", end: "", current: false, bullets: [] });
  cv.work.push({ title: "Cashier", org: "", start: "2015-05", end: "2014-01", current: false, bullets: [] });
  cv.education.push({ degree: "Diploma", school: "", start: "2013", end: "", current: false, bullets: [] });
  const found = checkCv(cv, "2026-12");
  const where = (code) => found.filter((f) => f.code === code).map((f) => f.where);
  assert.deepEqual(where("jobNoTitle"), ["Example Shop"]);
  assert.deepEqual(where("jobNoOrg"), ["Cashier"]);
  assert.deepEqual(where("jobNoStart"), ["Example Shop"]);
  assert.deepEqual(where("endBeforeStart"), ["Cashier"]);
  assert.deepEqual(where("schoolNoEnd"), ["Diploma"]);
});

test("future dates and jobs out of order are reported", () => {
  const cv = example("en");
  cv.certificates = [];
  const job = (title, start, end) => ({ title, org: "Example Co", place: "", start, end, current: false, bullets: [] });
  cv.work = [job("Clerk", "2015-01", "2017-01"), job("Accountant", "2018-01", "2027-05")];
  const c = codes(cv);
  assert.ok(c.includes("futureDate"));
  assert.ok(c.includes("notNewestFirst"));
});

test("a current job may stay at the top, whatever its start date", () => {
  const cv = example("en");
  const job = (title, start, end, current) => ({ title, org: "Example Co", place: "", start, end, current, bullets: [] });
  cv.work = [job("Board member", "2015-01", "", true), job("Accountant", "2018-01", "2020-01", false), job("Clerk", "2016-01", "2017-12", false)];
  assert.ok(!codes(cv).includes("notNewestFirst"));
  cv.work = [job("Board member", "2015-01", "", true), job("Clerk", "2016-01", "2017-12", false), job("Accountant", "2018-01", "2020-01", false)];
  assert.ok(codes(cv).includes("notNewestFirst"));
});

test("a year alone as an end date means the whole year", () => {
  const cv = example("en");
  cv.work = [{ title: "Clerk", org: "Acme", place: "", start: "2020-05", end: "2020", current: false, bullets: [] }];
  assert.ok(!codes(cv).includes("endBeforeStart"));
  cv.work[0].end = "2019";
  assert.ok(codes(cv).includes("endBeforeStart"));
  // A year in the current year is not "in the future".
  cv.work[0] = { ...cv.work[0], start: "2026-01", end: "2026" };
  assert.ok(!checkCv(cv, "2026-03").some((f) => f.code === "futureDate"));
});

test("a degree with only its graduation year is fine; a degree with no date is noted", () => {
  const cv = example("en");
  cv.education = [{ degree: "BSc Accounting", school: "Example University", place: "", start: "", end: "2019", current: false, bullets: [] }];
  assert.ok(!codes(cv).some((c) => c.startsWith("school")));
  cv.education[0].end = "";
  const f = checkCv(cv, "2026-12").find((x) => x.code === "schoolNoDate");
  assert.equal(f.level, "info");
});

test("emoji, icon-font characters, spaced letters and template text are reported", () => {
  const withValue = (key, value) => {
    const cv = example("en");
    cv.basics[key] = value;
    return codes(cv);
  };
  assert.ok(withValue("headline", "Accountant 🚀").includes("symbols"));
  assert.ok(withValue("headline", "Accountant \uF0E0").includes("symbols"));
  assert.ok(withValue("headline", "➤ Accountant").includes("symbols"));
  assert.ok(withValue("headline", "A C C O U N T A N T").includes("letterSpaced"));
  assert.ok(withValue("location", "Lorem ipsum").includes("placeholder"));
  assert.ok(withValue("location", "Your name").includes("placeholder"));
  const cv = example("en");
  cv.work[1].org = "Company 1";
  assert.ok(codes(cv).includes("placeholder"));
  const ar = example("ar");
  ar.work[1].org = "شركة 1";
  assert.ok(codes(ar).includes("placeholder"));
  // Real schools with a number in their name are not template text; "School name" is.
  const school = example("en");
  school.education[0].school = "School 21";
  assert.ok(!codes(school).includes("placeholder"));
  school.education[0].school = "School name";
  assert.ok(codes(school).includes("placeholder"));
  // Ordinary text is not flagged, including names that contain "University" or "Company".
  assert.deepEqual(codes(example("en")).filter((c) => c === "placeholder"), []);
  assert.ok(!withValue("location", "Example Company, Amman").includes("placeholder"));
  assert.deepEqual(withValue("headline", "C# and C++ developer, ISO 9001 (2015)").filter((c) => ["symbols", "letterSpaced", "placeholder"].includes(c)), []);
});

test("a CV written in the other language than its setting is reported", () => {
  const ar = example("ar");
  assert.ok(codes({ ...ar, lang: "en" }).includes("mostlyArabic"));
  const en = example("en");
  assert.ok(codes({ ...en, lang: "ar" }).includes("mostlyEnglish"));
});

test("very long bullets and very long CVs are reported, as information only", () => {
  const cv = example("en");
  cv.work[0].bullets.push("word ".repeat(80));
  cv.work[1].bullets = Array(10).fill("word ".repeat(150));
  const found = checkCv(cv, "2026-12");
  assert.equal(found.find((f) => f.code === "longBullet").level, "info");
  assert.equal(found.find((f) => f.code === "long").level, "info");
  assert.ok(wordCount(cv) > 1100);
});

test("every finding has a known level and basis, and there is no score", () => {
  const found = checkCv({ work: [{ title: "x", start: "2030", end: "2020" }] }, "2026-12");
  for (const f of found) {
    assert.ok(["warn", "info"].includes(f.level));
    assert.ok(["greenhouse", "recruiter", "consistency", "app"].includes(f.basis));
    assert.deepEqual(Object.keys(f).sort(), ["basis", "code", "level", "where"]);
  }
});

test("the copyright, registered and trade mark signs are ordinary text; the symbol check is the app's own", () => {
  const cv = example("en");
  for (const name of ["PMP\u00AE", "Scrum Master\u2122", "\u00A9 2021 annual report"]) {
    cv.certificates = [{ name, issuer: "Example Institute", date: "2021" }];
    assert.ok(!codes(cv).includes("symbols"), name);
  }
  cv.certificates = [{ name: "PMP \u2B50", issuer: "Example Institute", date: "2021" }];
  const f = checkCv(cv, "2026-12").find((x) => x.code === "symbols");
  assert.equal(f.basis, "app");
});
