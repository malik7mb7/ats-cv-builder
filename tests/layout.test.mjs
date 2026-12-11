import { test } from "node:test";
import assert from "node:assert/strict";
import { cvBlocks, formatDate, formatPeriod, documentTitle, fileName, CV_WORDS, MONTHS, SEP } from "../app/layout.js";
import { cvText } from "../app/render.js";
import { cleanCv } from "../app/model.js";
import { example } from "./helpers.mjs";

test("dates in each style", () => {
  const en = cleanCv({ lang: "en" });
  const gulf = cleanCv({ lang: "ar", monthNames: "gulf" });
  const levant = cleanCv({ lang: "ar", monthNames: "levant" });
  const numeric = cleanCv({ lang: "ar", dateStyle: "numeric" });
  assert.equal(formatDate("2024-03", en), "Mar 2024");
  assert.equal(formatDate("2024-03", gulf), "مارس 2024");
  assert.equal(formatDate("2024-03", levant), "آذار 2024");
  assert.equal(formatDate("2024-03", numeric), "03/2024");
  assert.equal(formatDate("2024", levant), "2024");
  assert.equal(formatDate("", en), "");
});

test("periods: present, a year range, or one side only", () => {
  const en = cleanCv({ lang: "en" });
  const ar = cleanCv({ lang: "ar", monthNames: "gulf" });
  assert.equal(formatPeriod({ start: "2021-03", current: true }, en), "Mar 2021 – Present");
  assert.equal(formatPeriod({ start: "2021-03", current: true }, ar), "مارس 2021 – حتى الآن");
  assert.equal(formatPeriod({ start: "2019", end: "2021" }, en), "2019 – 2021");
  assert.equal(formatPeriod({ start: "", end: "2021" }, en), "2021");
  assert.equal(formatPeriod({ start: "", end: "" }, en), "");
});

test("sections come in the expected order; education can go first", () => {
  const headings = (cv) => cvBlocks(cv).filter((b) => b.type === "heading").map((b) => b.text);
  const cv = example("en");
  assert.deepEqual(headings(cv), ["Summary", "Experience", "Education", "Skills", "Languages", "Certificates"]);
  assert.deepEqual(headings({ ...cv, educationFirst: true }).slice(1, 3), ["Education", "Experience"]);
  assert.deepEqual(headings(example("ar")), ["الملخص المهني", "الخبرات العملية", "المؤهلات العلمية", "المهارات", "اللغات", "الشهادات المهنية"]);
});

test("empty sections and empty entries are left out", () => {
  const blocks = cvBlocks({ basics: { name: "Omar Example" }, work: [{}], skills: [{ group: "Tools", items: "" }] });
  assert.deepEqual(blocks, [{ type: "name", text: "Omar Example" }]);
});

test("e-mail, phone and links are marked left to right; English contact is one line", () => {
  const contact = cvBlocks(example("en")).filter((b) => b.type === "contact");
  assert.equal(contact.length, 1);
  assert.deepEqual(contact[0].parts.map((p) => p.ltr), [true, true, false, true]);
});

test("Arabic contact details get one line each, so left-to-right runs never sit side by side", () => {
  const blocks = cvBlocks(example("ar"));
  const contact = blocks.filter((b) => b.type === "contact");
  assert.deepEqual(contact.map((b) => b.parts.length), [1, 1, 1, 1]);
  assert.equal(contact[0].parts[0].text, "lina.haddad@example.com");
  assert.equal(blocks.filter((b) => b.type === "details").length, 2);
});

test("a job with only an employer uses the employer as its title", () => {
  const [entry] = cvBlocks({ work: [{ org: "Example Co.", start: "2020" }] }).filter((b) => b.type === "entry");
  assert.equal(entry.title, "Example Co.");
  assert.deepEqual(entry.parts.map((p) => p.text), ["2020"]);
});

test("the app never adds words of its own beyond headings, labels, months and separators", () => {
  // Every typed value is a unique marker. Removing them and the app's fixed words must leave
  // only separators and spaces.
  let n = 0;
  const mark = () => `Q${++n}Q`;
  const filled = (lang) => ({
    lang,
    basics: { name: mark(), headline: mark(), email: `${mark()}@x.y`, phone: mark(), location: mark(), links: [mark()], summary: mark() },
    details: { nationality: mark(), visa: mark(), notice: mark(), licence: mark() },
    extra: [{ label: mark(), value: mark() }],
    work: [{ title: mark(), org: mark(), place: mark(), start: "2020-01", current: true, bullets: [mark()] }],
    education: [{ degree: mark(), school: mark(), place: mark(), start: "2015", end: "2019", bullets: [mark()] }],
    skills: [{ group: mark(), items: mark() }],
    languages: [{ name: mark(), level: mark() }],
    certificates: [{ name: mark(), issuer: mark(), date: "2022-11" }],
    projects: [{ name: mark(), link: mark(), bullets: [mark()] }],
  });
  for (const lang of ["en", "ar"]) {
    n = 0;
    let rest = cvText(filled(lang));
    rest = rest.replace(/Q\d+Q(@x\.y)?/g, "");
    const fixed = [
      ...Object.values(CV_WORDS[lang]).map((w) => w.toLocaleUpperCase(lang)),
      ...Object.values(CV_WORDS[lang]),
      ...MONTHS.en, ...MONTHS.gulf, ...MONTHS.levant,
    ].sort((a, b) => b.length - a.length);
    for (const word of fixed) rest = rest.split(word).join("");
    rest = rest.replace(/\b(19|20)\d\d\b/g, "");
    for (const s of Object.values(SEP[lang])) rest = rest.split(s.trim()).join("");
    assert.match(rest, /^[\s\-]*$/, `${lang}: unexpected text ${JSON.stringify(rest)}`);
  }
});

test("document title and file name", () => {
  assert.equal(documentTitle(example("en")), "Lina Haddad - CV");
  assert.equal(documentTitle(example("ar")), "لينا حداد - السيرة الذاتية");
  assert.equal(documentTitle({}), "CV");
  assert.equal(fileName({ basics: { name: 'A/B:C*"D<E>|F?' } }, "pdf"), "ABCDEF - CV.pdf");
  assert.equal(fileName({ lang: "ar" }, "docx"), "السيرة الذاتية.docx");
});
