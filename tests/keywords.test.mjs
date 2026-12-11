import { test } from "node:test";
import assert from "node:assert/strict";
import { compareJobAd, stem } from "../app/keywords.js";
import { example } from "./helpers.mjs";

const terms = (list) => list.map((x) => x.term);

test("words in the ad and not in the CV are listed; words in both are listed apart", () => {
  const ad = "Senior Accountant. We need IFRS, Oracle Financials and Excel. Oracle Financials experience is a plus. Payroll.";
  const { missing, found } = compareJobAd(ad, example("en"));
  assert.deepEqual(terms(missing), ["Oracle Financials", "Payroll"]);
  assert.deepEqual(terms(found), ["Senior", "Accountant", "IFRS", "Excel"]);
});

test("names with symbols stay whole: C#, C++, .NET, Node.js", () => {
  const { missing } = compareJobAd("Skills: C#, C++, .NET and Node.js.", { lang: "en" });
  assert.deepEqual(terms(missing), ["C#", "C++", ".NET", "Node.js"]);
});

test("two capital letters count (HR, QA); stop words and numbers do not", () => {
  const { missing } = compareJobAd("The HR team and the QA team need 5 years with us", { lang: "en" });
  assert.deepEqual(terms(missing), ["HR", "QA"]);
});

test("Arabic matching ignores diacritics, letter forms and attached prefixes", () => {
  assert.equal(stem("والمحاسبة"), stem("محاسبة"));
  assert.equal(stem("بالمحاسبة"), stem("الم\u064Fحاسبة"));
  assert.equal(stem("إعداد"), stem("اعداد"));
  const ad = "مطلوب محاسب لديه خبرة في المحاسبة والضرائب وإعداد التقارير المالية.";
  const { missing, found } = compareJobAd(ad, example("ar"));
  assert.ok(terms(found).includes("محاسب"));
  assert.ok(terms(found).includes("المالية"));
  assert.ok(terms(missing).includes("والضرائب"));
  for (const stop of ["مطلوب", "لديه", "خبرة", "في"]) assert.ok(!terms(missing).includes(stop), stop);
});

test("the CV is never changed by a comparison", () => {
  const cv = example("en");
  const before = JSON.stringify(cv);
  compareJobAd("Kubernetes Terraform AWS", cv);
  assert.equal(JSON.stringify(cv), before);
});

test("an empty ad gives empty lists; the number of terms is capped", () => {
  assert.deepEqual(compareJobAd("", example("en")), { missing: [], found: [] });
  const many = Array.from({ length: 100 }, (_, i) => `term${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(" ");
  assert.equal(compareJobAd(many, { lang: "en" }).missing.length, 40);
});

test("a leading و ب ل ف ك is not cut from words where it is a root letter", () => {
  for (const [a, b] of [["برمجة", "البرمجة"], ["بيانات", "البيانات"], ["وزارة", "الوزارة"], ["لغات", "اللغات"], ["فريق", "الفريق"]]) {
    assert.equal(stem(a), stem(b), a);
  }
  assert.equal(stem("بيانات"), "بيانات");
  assert.equal(stem("لغات"), "لغات");
  const cv = { lang: "ar", basics: { name: "سامي", summary: "خبرة في البرمجة وتحليل البيانات لدى الوزارة واللغات" } };
  const { missing, found } = compareJobAd("برمجة. بيانات. وزارة. لغات. ومهارات تواصل. ومهارات تواصل.", cv);
  assert.deepEqual(terms(found).sort(), ["برمجة", "بيانات", "لغات", "وزارة"].sort());
  assert.deepEqual(terms(missing), ["تواصل"]);
});

test("Arabic stop words are left out with attached letters too", () => {
  const { missing } = compareJobAd("بخبرة جيدة. للوظيفة. بالشركة. والمهارات. ومهارات. لديك خبرة.", { lang: "ar" });
  assert.deepEqual(terms(missing), []);
});

test("English plurals and -ing forms match the CV's word", () => {
  const cv = { lang: "en", basics: { name: "Sami", summary: "Prepared the monthly report and each reconciliation; managed accounts." } };
  const { missing, found } = compareJobAd("Reports, reporting and reconciliations. Managing accounts. Reports again. Reconciliations again.", cv);
  assert.deepEqual(terms(missing), []);
  assert.ok(terms(found).includes("Reports"));
  assert.ok(terms(found).includes("reconciliations"));
});
