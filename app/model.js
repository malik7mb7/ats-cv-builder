// The CV data and its checks. Everything read from storage or from an imported file goes
// through cleanCv(), which builds a fresh copy field by field and drops anything unknown.

export const LANGS = ["en", "ar"];
export const DATE_STYLES = ["month", "numeric"];
export const MONTH_NAMES = ["gulf", "levant"];

export const LIMITS = {
  short: 200,
  long: 3000,
  bullet: 1000,
  entries: 50,
  bullets: 30,
  links: 10,
  extra: 20,
  cvs: 50,
};

export class DataError extends Error {
  constructor(path) {
    super(`Invalid data at ${path}`);
    this.path = path;
  }
}

// Control characters and bidi embedding, override and isolate marks. The app adds its own
// direction handling; marks typed or pasted by a person could reorder the printed text.
// Noncharacters (U+FFFE, U+FFFF, U+FDD0-U+FDEF ...) are not allowed in XML and would break the Word file.
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]|\p{Noncharacter_Code_Point}/gu;

/** Clean one text value. Single-line values lose their line breaks. Too long text is cut. */
export function cleanText(value, max = LIMITS.short, multiline = false) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" && typeof value !== "number") return "";
  let s = String(value).replace(/\r\n?/g, "\n").replace(UNSAFE, "").replace(/\p{Surrogate}/gu, "");
  s = multiline ? s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/[\n\t]+/g, " ");
  s = s.trim();
  return s.length > max ? s.slice(0, max).trim() : s;
}

/** "2024-03", "2024" or "" (unknown). Full dates are cut to the month. */
export function cleanDate(value) {
  const s = cleanText(value, 20);
  const m = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/.exec(s);
  if (!m) return "";
  const year = Number(m[1]);
  if (year < 1900 || year > 2200) return "";
  if (m[2] === undefined) return m[1];
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? `${m[1]}-${m[2]}` : m[1];
}

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const asObject = (v) => (isObject(v) ? v : {});
const list = (value, max, item) => (Array.isArray(value) ? value.slice(0, max).map((v) => item(asObject(v))) : []);
const bullets = (value) =>
  (Array.isArray(value) ? value : [])
    .slice(0, LIMITS.bullets)
    .map((b) => cleanText(b, LIMITS.bullet))
    .filter(Boolean);
const oneOf = (values, value, fallback) => (values.includes(value) ? value : fallback);

// "example.com:8080/x" or "localhost:3000" is a host and port, not a scheme. A name with no dot,
// as in "javascript:1/x", is not a host.
const HOST_PORT = /^(?:localhost|[a-z0-9-]+(?:\.[a-z0-9-]+)+):\d+(\/|$)/i;

/**
 * A link as typed ("linkedin.com/in/x", a web address, "mailto:" or "tel:"). Any other scheme, such as
 * "javascript:" or "data:", is dropped: links are printed as text, but an exported file may be
 * opened by another tool that makes them clickable.
 */
export function cleanLink(value) {
  const s = cleanText(value, 500);
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  if (scheme && !/^(https?|mailto|tel)$/i.test(scheme[1]) && !HOST_PORT.test(s)) return "";
  return s;
}

const period = (v) => {
  const current = v.current === true;
  return { start: cleanDate(v.start), end: current ? "" : cleanDate(v.end), current };
};

export function newId() {
  return `cv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const emptyJob = () => ({ title: "", org: "", place: "", start: "", end: "", current: false, bullets: [] });
export const emptySchool = () => ({ degree: "", school: "", place: "", start: "", end: "", current: false, bullets: [] });
export const emptySkill = () => ({ group: "", items: "" });
export const emptyLanguage = () => ({ name: "", level: "" });
export const emptyCertificate = () => ({ name: "", issuer: "", date: "" });
export const emptyProject = () => ({ name: "", link: "", bullets: [] });
export const emptyExtra = () => ({ label: "", value: "" });

export function defaultCv(lang = "en", id = newId()) {
  return {
    id,
    lang: oneOf(LANGS, lang, "en"),
    dateStyle: "month",
    monthNames: "gulf",
    educationFirst: false,
    basics: { name: "", headline: "", email: "", phone: "", location: "", links: [], summary: "" },
    details: { nationality: "", visa: "", notice: "", licence: "" },
    extra: [],
    work: [],
    education: [],
    skills: [],
    languages: [],
    certificates: [],
    projects: [],
    updatedAt: "",
  };
}

/** A clean, complete CV from any value. Unknown keys are dropped; wrong types become empty. */
export function cleanCv(value) {
  const v = asObject(value);
  const b = asObject(v.basics);
  const d = asObject(v.details);
  const id = typeof v.id === "string" && /^[A-Za-z0-9-]{1,64}$/.test(v.id) ? v.id : newId();
  return {
    id,
    lang: oneOf(LANGS, v.lang, "en"),
    dateStyle: oneOf(DATE_STYLES, v.dateStyle, "month"),
    monthNames: oneOf(MONTH_NAMES, v.monthNames, "gulf"),
    educationFirst: v.educationFirst === true,
    basics: {
      name: cleanText(b.name),
      headline: cleanText(b.headline),
      email: cleanText(b.email),
      phone: cleanText(b.phone, 60),
      location: cleanText(b.location),
      links: (Array.isArray(b.links) ? b.links : []).slice(0, LIMITS.links).map(cleanLink).filter(Boolean),
      summary: cleanText(b.summary, LIMITS.long, true),
    },
    details: {
      nationality: cleanText(d.nationality),
      visa: cleanText(d.visa),
      notice: cleanText(d.notice),
      licence: cleanText(d.licence),
    },
    extra: list(v.extra, LIMITS.extra, (e) => ({ label: cleanText(e.label, 100), value: cleanText(e.value) })),
    work: list(v.work, LIMITS.entries, (w) => ({
      title: cleanText(w.title),
      org: cleanText(w.org),
      place: cleanText(w.place),
      ...period(w),
      bullets: bullets(w.bullets),
    })),
    education: list(v.education, LIMITS.entries, (e) => ({
      degree: cleanText(e.degree),
      school: cleanText(e.school),
      place: cleanText(e.place),
      ...period(e),
      bullets: bullets(e.bullets),
    })),
    skills: list(v.skills, LIMITS.entries, (s) => ({ group: cleanText(s.group, 100), items: cleanText(s.items, LIMITS.bullet) })),
    languages: list(v.languages, LIMITS.entries, (l) => ({ name: cleanText(l.name, 100), level: cleanText(l.level, 100) })),
    certificates: list(v.certificates, LIMITS.entries, (c) => ({
      name: cleanText(c.name),
      issuer: cleanText(c.issuer),
      date: cleanDate(c.date),
    })),
    projects: list(v.projects, LIMITS.entries, (p) => ({ name: cleanText(p.name), link: cleanLink(p.link), bullets: bullets(p.bullets) })),
    updatedAt: typeof v.updatedAt === "string" && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v.updatedAt) ? v.updatedAt : "",
  };
}

/** Bullet points typed one per line. Leading "-", "*" or "•" are removed. */
export function bulletsFromText(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•·▪◦‣]|\d+[.)])\s+/, ""))
    .map((line) => cleanText(line, LIMITS.bullet))
    .filter(Boolean);
}

/** A copy of the CV for the other language: same content, new id, other headings. */
export function copyForLanguage(cv, lang, id = newId()) {
  return cleanCv({ ...structuredClone(cv), id, lang, updatedAt: "" });
}

/** True when nothing has been typed into the CV yet. */
export function isEmptyCv(cv) {
  const c = cleanCv({ ...cv, id: "x", lang: "en", dateStyle: "month", monthNames: "gulf", educationFirst: false, updatedAt: "" });
  return JSON.stringify(c) === JSON.stringify(defaultCv("en", "x"));
}
