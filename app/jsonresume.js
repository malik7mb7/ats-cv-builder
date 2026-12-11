// Import and export in the JSON Resume format (jsonresume.org, schema v1.0.0).
// Fields JSON Resume has no place for (CV language, nationality, visa status ...) are kept
// under "x-ats-cv-builder"; the schema allows extra fields.

import { cleanCv, cleanDate, defaultCv, newId } from "./model.js";

export const EXTENSION = "x-ats-cv-builder";
/** Largest JSON file accepted for import. */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export class ImportError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const dates = (item) => ({
  ...(item.start ? { startDate: item.start } : {}),
  ...(item.end ? { endDate: item.end } : {}),
});

/** The CV as a JSON Resume object. */
export function toJsonResume(input) {
  const cv = cleanCv(input);
  const b = cv.basics;
  const [url = "", ...others] = b.links;
  return {
    basics: {
      name: b.name,
      label: b.headline,
      email: b.email,
      phone: b.phone,
      url,
      summary: b.summary,
      location: { city: b.location },
      profiles: others.map((u) => ({ url: u })),
    },
    work: cv.work.map((j) => ({ name: j.org, position: j.title, location: j.place, ...dates(j), highlights: j.bullets })),
    education: cv.education.map((e) => ({ institution: e.school, studyType: e.degree, location: e.place, ...dates(e), highlights: e.bullets })),
    skills: cv.skills.map((s) => ({ name: s.group, keywords: s.items.split(/\s*[,،]\s*/).filter(Boolean) })),
    languages: cv.languages.map((l) => ({ language: l.name, fluency: l.level })),
    certificates: cv.certificates.map((c) => ({ name: c.name, issuer: c.issuer, ...(c.date ? { date: c.date } : {}) })),
    projects: cv.projects.map((p) => ({ name: p.name, url: p.link, highlights: p.bullets })),
    [EXTENSION]: {
      version: 1,
      lang: cv.lang,
      dateStyle: cv.dateStyle,
      monthNames: cv.monthNames,
      educationFirst: cv.educationFirst,
      details: cv.details,
      extra: cv.extra,
      current: {
        work: cv.work.map((j) => j.current),
        education: cv.education.map((e) => e.current),
      },
    },
  };
}

const arr = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (typeof v === "object" && v !== null && !Array.isArray(v) ? v : {});
const str = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

// A JSON Resume entry without an end date is taken as current, unless this app saved it.
const period = (item, saved) => {
  const start = cleanDate(item.startDate);
  const end = cleanDate(item.endDate);
  const current = typeof saved === "boolean" ? saved : Boolean(start && !end);
  return { start, end: current ? "" : end, current };
};

/** A CV from a JSON Resume object (or a file this app exported). Unknown fields are ignored. */
export function fromJsonResume(value, id = newId()) {
  const data = obj(value);
  const looksLikeResume = ["basics", "work", "education", "skills"].some((k) => k in data);
  if (!looksLikeResume) throw new ImportError("notResume");
  const b = obj(data.basics);
  const ext = obj(data[EXTENSION]);
  const current = obj(ext.current);
  const location = obj(b.location);
  const links = [str(b.url), ...arr(b.profiles).map((p) => str(obj(p).url))].filter(Boolean);
  const place = (v) => (typeof v === "string" ? v : [obj(v).city, obj(v).region, obj(v).countryCode].filter(Boolean).join(", "));
  const cv = {
    ...defaultCv(ext.lang === "ar" ? "ar" : "en", id),
    dateStyle: ext.dateStyle,
    monthNames: ext.monthNames,
    educationFirst: ext.educationFirst,
    basics: {
      name: str(b.name),
      headline: str(b.label),
      email: str(b.email),
      phone: str(b.phone),
      location: [location.address, location.city, location.region, location.countryCode].filter((x) => typeof x === "string" && x).join(", "),
      links,
      summary: str(b.summary),
    },
    details: obj(ext.details),
    extra: arr(ext.extra),
    work: arr(data.work).map((w, i) => {
      const j = obj(w);
      return {
        title: str(j.position),
        org: str(j.name ?? j.company),
        place: place(j.location),
        ...period(j, arr(current.work)[i]),
        bullets: [...(j.summary ? [str(j.summary)] : []), ...arr(j.highlights).map(str)],
      };
    }),
    education: arr(data.education).map((x, i) => {
      const e = obj(x);
      const degree = [str(e.studyType), str(e.area)].filter(Boolean).join(ext.lang === "ar" ? "، " : ", ");
      return {
        degree,
        school: str(e.institution),
        place: place(e.location),
        ...period(e, arr(current.education)[i]),
        bullets: [...(e.score ? [str(e.score)] : []), ...arr(e.highlights).map(str), ...arr(e.courses).map(str)],
      };
    }),
    skills: arr(data.skills).map((x) => {
      const s = obj(x);
      const keywords = arr(s.keywords).map(str).filter(Boolean);
      return keywords.length ? { group: str(s.name), items: keywords.join(ext.lang === "ar" ? "، " : ", ") } : { group: "", items: str(s.name) };
    }),
    languages: arr(data.languages).map((x) => ({ name: str(obj(x).language), level: str(obj(x).fluency) })),
    certificates: arr(data.certificates).map((x) => ({ name: str(obj(x).name), issuer: str(obj(x).issuer), date: str(obj(x).date) })),
    projects: arr(data.projects).map((x) => {
      const p = obj(x);
      return { name: str(p.name), link: str(p.url), bullets: [...(p.description ? [str(p.description)] : []), ...arr(p.highlights).map(str)] };
    }),
  };
  return cleanCv(cv);
}

/** Parse a JSON file's text. Throws ImportError("badJson" | "tooLarge" | "notResume"). */
export function parseImport(text) {
  if (typeof text !== "string" || new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw new ImportError("tooLarge");
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new ImportError("badJson");
  }
  return fromJsonResume(data);
}
