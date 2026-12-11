// Checks on a CV. They point at things a person may want to fix. They are not a score, and
// passing them does not mean any applicant tracking system will read the CV correctly.
//
// Each finding has a `basis`:
//   "greenhouse"  listed by Greenhouse as a cause of failed parsing (support article "Unsuccessful resume parse")
//   "recruiter"   what a reader needs: who you are, how to reach you, what you did and when
//   "consistency" the CV contradicts itself, or a date is impossible
//   "app"         this app's own reasoning, with no vendor source

import { cleanCv } from "./model.js";
import { cvText } from "./render.js";

// Emoji, pictographs, dingbats, arrows, box drawing, geometric shapes and private-use
// characters (icon fonts put their icons there; in a PDF they become unreadable boxes).
// The copyright, registered and trade mark signs are ordinary text characters and are allowed.
const SYMBOLS = /(?![\u00A9\u00AE\u2122])[\p{Extended_Pictographic}\u2190-\u21FF\u2500-\u27BF\u2B00-\u2BFF\uE000-\uF8FF\u{F0000}-\u{FFFFD}]/u;
// "S A L E S" or "M A N A G E R": letters with a space between each.
const LETTER_SPACED = /(?:^|\s)(?:\p{L} ){4,}\p{L}(?=\s|$)/u;
// Template text left in place: a whole value such as "Company 1", "Employer name", "شركة 1",
// or "lorem ipsum" anywhere. Schools and universities with a number are real names ("School 21"),
// so only "School name" and "University name" count for them.
const PLACEHOLDER = /^\s*(?:(?:company|employer|organi[sz]ation)\s*(?:\d+|name)|(?:university|school)\s*name|job title|your name|(?:شركة|جهة العمل)\s*\d+|اسم الشركة|اسم الجامعة|اسمك هنا|x{3,})\s*$|lorem ipsum/iu;

const WORDS_PER_PAGE = 550; // a dense one-column A4 page in 10.5 pt text holds roughly this many words
const LONG_BULLET = 300;

// A year alone means "some time in that year": as a start it is read as January, as an end as
// December, so "May 2020 – 2020" is not reported as ending before it starts.
const startMonth = (date) => (date ? date.length === 4 ? `${date}-01` : date : "");
const endMonth = (date) => (date ? date.length === 4 ? `${date}-12` : date : "");

/**
 * Findings for a CV, in the order they appear on it.
 * today: "YYYY-MM" (passed in so results do not depend on the clock).
 * Each finding: { code, level: "warn" | "info", basis, where?: string }
 */
export function checkCv(input, today) {
  const cv = cleanCv(input);
  const out = [];
  const add = (code, level, basis, where = "") => out.push({ code, level, basis, where });
  const b = cv.basics;

  if (!b.name) add("noName", "warn", "recruiter");
  if (!b.email) add("noEmail", "warn", "recruiter");
  if (!b.phone) add("noPhone", "info", "recruiter");
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) add("badEmail", "warn", "consistency", b.email);

  const periods = (items, kind, label) => {
    items.forEach((item, i) => {
      const where = label(item) || `#${i + 1}`;
      // Many people list only the graduation year for a degree, which is enough; a degree is
      // reported only when it has no date at all. A job needs its start date.
      if (kind === "job" && !item.start) add("jobNoStart", "warn", "recruiter", where);
      if (kind === "school" && !item.start && !item.end && !item.current) add("schoolNoDate", "info", "recruiter", where);
      if (!item.end && !item.current && item.start) add(`${kind}NoEnd`, "info", "recruiter", where);
      if (item.start && item.end && endMonth(item.end) < startMonth(item.start)) add("endBeforeStart", "warn", "consistency", where);
      // A date is in the future only if its earliest possible month is after today.
      if ((item.start && startMonth(item.start) > today) || (item.end && startMonth(item.end) > today)) add("futureDate", "info", "consistency", where);
    });
  };

  cv.work.forEach((job, i) => {
    const where = job.title || job.org || `#${i + 1}`;
    if (!job.title) add("jobNoTitle", "warn", "recruiter", where);
    if (!job.org) add("jobNoOrg", "warn", "recruiter", where);
  });
  periods(cv.work, "job", (j) => j.title || j.org);
  periods(cv.education, "school", (e) => e.degree || e.school);

  // Newest first: each start should not be later than the one above it. Current jobs are left
  // out of the comparison, so a long-running current role may stay at the top.
  const starts = cv.work.filter((j) => !j.current).map((j) => startMonth(j.start));
  for (let i = 1; i < starts.length; i++) {
    if (starts[i] && starts[i - 1] && starts[i] > starts[i - 1]) {
      add("notNewestFirst", "info", "recruiter");
      break;
    }
  }

  const allBullets = [...cv.work, ...cv.education, ...cv.projects].flatMap((x) => x.bullets);
  for (const bullet of allBullets) {
    if (bullet.length > LONG_BULLET) add("longBullet", "info", "recruiter", `${bullet.slice(0, 40)}…`);
  }

  if (!cv.work.length && !cv.education.length) add("noExperience", "warn", "recruiter");
  if (!cv.skills.some((s) => s.items)) add("noSkills", "info", "recruiter");

  // Look at every value the person typed.
  const values = [
    b.name, b.headline, b.location, b.summary,
    ...Object.values(cv.details),
    ...cv.extra.flatMap((e) => [e.label, e.value]),
    ...cv.work.flatMap((j) => [j.title, j.org, j.place, ...j.bullets]),
    ...cv.education.flatMap((e) => [e.degree, e.school, e.place, ...e.bullets]),
    ...cv.skills.flatMap((s) => [s.group, s.items]),
    ...cv.languages.flatMap((l) => [l.name, l.level]),
    ...cv.certificates.flatMap((c) => [c.name, c.issuer]),
    ...cv.projects.flatMap((p) => [p.name, ...p.bullets]),
  ].filter(Boolean);

  const firstWith = (re) => values.find((v) => re.test(v));
  const symbol = firstWith(SYMBOLS);
  if (symbol) add("symbols", "warn", "app", symbol.slice(0, 40));
  const spaced = firstWith(LETTER_SPACED);
  if (spaced) add("letterSpaced", "warn", "greenhouse", spaced.slice(0, 40));
  const placeholder = firstWith(PLACEHOLDER);
  if (placeholder) add("placeholder", "warn", "greenhouse", placeholder.slice(0, 40));

  // Is the CV's language setting right? Arabic letters against Latin letters in the text.
  const text = values.join(" ");
  const arabic = (text.match(/\p{Script=Arabic}/gu) ?? []).length;
  const latin = (text.match(/\p{Script=Latin}/gu) ?? []).length;
  if (cv.lang === "en" && arabic > 40 && arabic > latin) add("mostlyArabic", "warn", "consistency");
  if (cv.lang === "ar" && latin > 40 && latin > 2 * arabic) add("mostlyEnglish", "warn", "consistency");

  const words = cvText(cv).split(/\s+/).filter(Boolean).length;
  if (words > 2 * WORDS_PER_PAGE) add("long", "info", "recruiter", String(words));

  return out;
}

/** The CV text's word count, for the screen. */
export function wordCount(input) {
  return cvText(input).split(/\s+/).filter(Boolean).length;
}
