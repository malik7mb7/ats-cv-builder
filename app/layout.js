// The CV as an ordered list of blocks. The page, the Word file and the text file are all made
// from this one list, so they have the same content in the same reading order.
//
// The only words the app adds to a CV are in CV_WORDS and MONTHS below. Everything else comes
// from what the person typed.

import { cleanCv } from "./model.js";

export const CV_WORDS = {
  en: {
    summary: "Summary",
    work: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certificates: "Certificates",
    projects: "Projects",
    nationality: "Nationality",
    visa: "Visa status",
    notice: "Notice period",
    licence: "Driving licence",
    present: "Present",
    cv: "CV",
  },
  ar: {
    summary: "الملخص المهني",
    work: "الخبرات العملية",
    education: "المؤهلات العلمية",
    skills: "المهارات",
    languages: "اللغات",
    certificates: "الشهادات المهنية",
    projects: "المشاريع",
    nationality: "الجنسية",
    visa: "الإقامة أو التأشيرة",
    notice: "فترة الإشعار",
    licence: "رخصة القيادة",
    present: "حتى الآن",
    cv: "السيرة الذاتية",
  },
};

export const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  gulf: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  levant: ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"],
};

/** Separators the app puts between values. */
export const SEP = {
  en: { list: ", ", field: " | ", range: " – ", label: ": " },
  ar: { list: "، ", field: " | ", range: " – ", label: ": " },
};

/** "2024-03" -> "Mar 2024", "مارس 2024", "03/2024"; "2024" -> "2024". */
export function formatDate(date, cv) {
  if (!date) return "";
  const [year, month] = date.split("-");
  if (!month) return year;
  if (cv.dateStyle === "numeric") return `${month}/${year}`;
  const names = cv.lang === "ar" ? MONTHS[cv.monthNames] ?? MONTHS.gulf : MONTHS.en;
  return `${names[Number(month) - 1]} ${year}`;
}

/** "Mar 2021 – Present", "2019 – 2021", "2019", or "". */
export function formatPeriod(item, cv) {
  const w = CV_WORDS[cv.lang];
  const start = formatDate(item.start, cv);
  const end = item.current ? w.present : formatDate(item.end, cv);
  if (start && end) return `${start}${SEP[cv.lang].range}${end}`;
  return start || end;
}

// Text that must read left to right even inside Arabic: e-mail, phone, links.
const ltr = (text) => ({ text, ltr: true });
const plain = (text) => ({ text, ltr: false });

/**
 * Blocks, in reading order:
 *   { type: "name", text }            the person's name (the document title)
 *   { type: "headline", text }
 *   { type: "contact", parts: [{ text, ltr }] }   parts joined by SEP.field (Arabic: one part per block)
 *   { type: "details", parts: [{ text, ltr }] }   nationality, visa ... (same)
 *   { type: "heading", text }         a section heading
 *   { type: "paragraph", text }       may contain line breaks
 *   { type: "entry", title, parts: [{ text, ltr }] }   a job, degree, certificate or project;
 *                                     parts (employer, place, dates) are joined by SEP.field
 *   { type: "bullet", text }
 *   { type: "line", text }            a skill group or a language
 */
export function cvBlocks(input) {
  const cv = cleanCv(input);
  const w = CV_WORDS[cv.lang];
  const sep = SEP[cv.lang];
  const b = cv.basics;
  const blocks = [];

  if (b.name) blocks.push({ type: "name", text: b.name });
  if (b.headline) blocks.push({ type: "headline", text: b.headline });

  const contact = [
    b.email && ltr(b.email),
    b.phone && ltr(b.phone),
    b.location && plain(b.location),
    ...b.links.map(ltr),
  ].filter(Boolean);
  // Arabic CVs get one item per line. In a right-to-left line, an e-mail address next to a
  // phone number is two left-to-right runs side by side, and PDF text extractors tested
  // (poppler, PyMuPDF, pdfminer) put them back in different orders.
  const lines = (type, parts) => {
    if (!parts.length) return;
    if (cv.lang === "ar") for (const part of parts) blocks.push({ type, parts: [part] });
    else blocks.push({ type, parts });
  };
  lines("contact", contact);

  const details = [
    ...["nationality", "visa", "notice", "licence"].filter((k) => cv.details[k]).map((k) => plain(`${w[k]}${sep.label}${cv.details[k]}`)),
    ...cv.extra.filter((e) => e.value).map((e) => plain(e.label ? `${e.label}${sep.label}${e.value}` : e.value)),
  ];
  lines("details", details);

  const section = (heading, items) => {
    if (items.length) blocks.push({ type: "heading", text: heading }, ...items);
  };

  const entry = (title, parts, list = []) => [
    { type: "entry", title, parts: parts.filter((p) => p && p.text) },
    ...list.map((text) => ({ type: "bullet", text })),
  ];

  const work = () =>
    section(
      w.work,
      cv.work
        .filter((j) => j.title || j.org || j.bullets.length)
        .flatMap((j) => entry(j.title || j.org, [plain(j.title ? j.org : ""), plain(j.place), plain(formatPeriod(j, cv))], j.bullets)),
    );

  const education = () =>
    section(
      w.education,
      cv.education
        .filter((e) => e.degree || e.school || e.bullets.length)
        .flatMap((e) => entry(e.degree || e.school, [plain(e.degree ? e.school : ""), plain(e.place), plain(formatPeriod(e, cv))], e.bullets)),
    );

  if (b.summary) section(w.summary, [{ type: "paragraph", text: b.summary }]);
  if (cv.educationFirst) {
    education();
    work();
  } else {
    work();
    education();
  }
  section(
    w.skills,
    cv.skills.filter((s) => s.items).map((s) => ({ type: "line", text: s.group ? `${s.group}${sep.label}${s.items}` : s.items })),
  );
  section(
    w.languages,
    cv.languages.filter((l) => l.name).map((l) => ({ type: "line", text: l.level ? `${l.name}${sep.label}${l.level}` : l.name })),
  );
  section(
    w.certificates,
    cv.certificates
      .filter((c) => c.name)
      .flatMap((c) => entry(c.name, [plain(c.issuer), plain(formatDate(c.date, cv))])),
  );
  section(
    w.projects,
    cv.projects
      .filter((p) => p.name || p.bullets.length)
      .flatMap((p) => entry(p.name, [ltr(p.link)], p.bullets)),
  );
  return blocks;
}

/** The title a browser proposes as the PDF file name, and the Word file's title. */
export function documentTitle(input) {
  const cv = cleanCv(input);
  const w = CV_WORDS[cv.lang];
  return cv.basics.name ? `${cv.basics.name} - ${w.cv}` : w.cv;
}

/** A file name without characters that Windows, macOS or Linux reject. */
export function fileName(input, extension) {
  const base = documentTitle(input)
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return `${base || "CV"}.${extension}`;
}
