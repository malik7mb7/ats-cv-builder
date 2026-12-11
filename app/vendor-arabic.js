// Copied from arabic-kit 0.1.0 (js/text.js, same author, MIT): normalize() and searchKey(),
// trimmed to what this app needs. Used to match job-ad words against the CV.

const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;
const TATWEEL = /\u0640/g;
const PRESENTATION_FORMS = /[\uFB50-\uFDFF\uFE70-\uFEFF]+/g;
const SPACES = /[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+/g;
const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to 0-9. */
export function toLatinDigits(text) {
  return String(text).replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : PERSIAN.indexOf(d));
  });
}

/** A key for search and matching: no diacritics or tatweel, one alef, yaa and taa marbuta form, Latin digits, lower case. */
export function searchKey(text) {
  return toLatinDigits(
    String(text)
      .replace(PRESENTATION_FORMS, (m) => m.normalize("NFKC"))
      .replace(DIACRITICS, "")
      .replace(TATWEEL, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ک/g, "ك")
      .replace(/[یې]/g, "ي")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي"),
  )
    .replace(SPACES, " ")
    .trim()
    .toLowerCase();
}
