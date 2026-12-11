// Compare a job ad with a CV: which of the ad's words and short phrases are not in the CV.
// The app only lists them. It never adds them to the CV, and the screen says to add a word
// only if it is true for the person.

import { searchKey } from "./vendor/arabic-kit/text.js";
import { cvText } from "./render.js";

const STOP_EN = new Set(
  ("a about above after all also an and any are as at be been being but by can could do does for from had has have he her " +
    "his how i if in into is it its may me more most must my no not of on or other our out over own per she should so " +
    "some such than that the their them then there these they this those through to under up upon us very was we were " +
    "again what when where which while who whom why will with within would you your yours etc e.g i.e plus strong excellent good " +
    "great ability able experience experienced years year work working including include includes required requirements " +
    "preferred responsibilities responsible role job position candidate candidates team company join looking skills skill " +
    "knowledge new well using use based least minimum need needs needed seeking seek want ideal").split(" "),
);

// Arabic stop words, written in their search-key form (see vendor/arabic-kit/text.js).
const STOP_AR = new Set(
  ("في من الى إلى على عن مع او أو و ثم ان أن إن كان كانت يكون تكون هذا هذه ذلك تلك التي الذي الذين اللذين ما لا لم لن " +
    "قد كل بعض غير بين عند حتى اي أي اذا إذا كما لدى لديه لديها نحن هو هي هم انت أنت يجب ضمن خلال حول مثل ايضا أيضا\u064B " +
    "سنوات سنة خبرة الخبرة عمل العمل المرشح المتقدم الوظيفة وظيفة فريق الشركة شركة مهارات المهارات القدرة قدرة جيد جيدة ممتاز " +
    "ممتازة برنامج برامج مطلوب مطلوبة المطلوب المطلوبة لديك لديه لديها متطلبات المسؤوليات مسؤول مسؤولة يفضل الأفضلية افضلية على الأقل الاقل اقل").split(/\s+/).map(searchKey),
);

// Words: letters and digits, plus the joiners in names such as C++, C#, .NET, Node.js, ISO-9001.
const WORD = /(?:\.(?=\p{L}))?[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}]|[+#](?![\p{L}\p{N}])|[.\-/](?=[\p{L}\p{N}]))*[+#]*/gu;

// Arabic article with an attached letter: "والمحاسبة", "بالمحاسبة" and "للمحاسبة" match
// "المحاسبة" and "محاسبة". Only the article is removed for certain; a single leading و ب ل ف ك
// may be a root letter ("برمجة", "بيانات", "وزارة", "لغات"), so that form is only an alternative.
const AR_ARTICLE = /^(?:[وبفكل]?ال|لل)(?=\p{Script=Arabic}{3,})/u;
const AR_LETTER = /^[وبفكل](?=\p{Script=Arabic}{3,})/u;
const AR_FINAL_TAA = /(?<=\p{Script=Arabic}{3})ه$/u; // taa marbuta, after searchKey turned it into ه

function stemLatin(w) {
  if (!/^\p{Script=Latin}+$/u.test(w) || w.length < 4) return w;
  // Plurals and common endings, so "reports", "reporting" and "report" match.
  if (/ies$/.test(w) && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (/(?:ss|us|is)$/.test(w)) return w;
  else if (/(?:sh|ch|x|z|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (/s$/.test(w)) w = w.slice(0, -1);
  if (/ing$/.test(w) && w.length >= 6) w = w.slice(0, -3);
  else if (/ed$/.test(w) && w.length >= 5) w = w.slice(0, -2);
  if (/e$/.test(w) && w.length > 4) w = w.slice(0, -1);
  return w;
}

/** One word as used for matching: the Arabic article, a final taa marbuta and English plural and verb endings are dropped. */
export function stem(word) {
  const w = searchKey(word);
  if (/\p{Script=Arabic}/u.test(w)) return w.replace(AR_ARTICLE, "").replace(AR_FINAL_TAA, "");
  return stemLatin(w);
}

/** The same word without a single leading و ب ل ف ك, or "" when there is none. */
function altStem(word) {
  const w = searchKey(word);
  if (!/\p{Script=Arabic}/u.test(w) || AR_ARTICLE.test(w) || !AR_LETTER.test(w)) return "";
  return stem(w.replace(AR_LETTER, ""));
}

// Stop words are compared in every form a word can take here.
const STOP_STEMS = new Set([...STOP_EN, ...STOP_AR].map(stem));
const isStop = (w) => Boolean(w) && (STOP_EN.has(w) || STOP_AR.has(w) || STOP_STEMS.has(w));
const stopToken = (t) => isStop(t.base) || isStop(t.key) || isStop(t.alt);
// Worth listing: not a stop word or a plain number; three letters or more, or a short name
// such as "C#", "R" is skipped, "HR" and "QA" (two capitals) are kept.
const keep = (t) => !stopToken(t) && !/^\d+$/.test(t.key) && (t.key.length >= 3 || /[+#]/.test(t.key) || /^\p{Lu}{2}$/u.test(t.raw));

function tokens(text) {
  return (String(text).match(WORD) ?? []).map((raw) => ({ raw, base: searchKey(raw), key: stem(raw), alt: altStem(raw) }));
}

/**
 * Words and two-word phrases from the job ad, and whether each is in the CV.
 * Returns { missing: [{ term, count }], found: [{ term, count }] }, most frequent first.
 */
export function compareJobAd(jobAd, cv, { max = 40 } = {}) {
  const cvTokens = tokens(cvText(cv));
  // A word in the CV counts in its plain form and, for Arabic, without a leading و ب ل ف ك.
  const forms = (t) => (t.alt ? [t.key, t.alt] : [t.key]);
  const cvKeys = new Set(cvTokens.flatMap(forms));
  const cvPairs = new Set();
  for (let i = 1; i < cvTokens.length; i++) {
    for (const a of forms(cvTokens[i - 1])) for (const b of forms(cvTokens[i])) cvPairs.add(`${a} ${b}`);
  }

  const counts = new Map(); // key -> { term, count, order, pair, alts }
  const bump = (key, term, order, pair, alts) => {
    const entry = counts.get(key) ?? { term, count: 0, order, pair, alts };
    entry.count++;
    counts.set(key, entry);
  };
  // Phrases do not cross sentence or list boundaries.
  // A full stop ends a sentence only before a space or the end, so ".NET" and "Node.js" stay whole.
  const pieces = String(jobAd).split(/[\n;:،؛!?؟()\[\]•·|]+|\.(?=\s|$)/);
  let order = 0;
  for (const piece of pieces) {
    const words = tokens(piece);
    words.forEach((t, i) => {
      order++;
      if (keep(t)) bump(t.key, t.raw, order, false, forms(t));
      const prev = words[i - 1];
      if (prev && keep(prev) && keep(t)) {
        const alts = forms(prev).flatMap((a) => forms(t).map((b) => `${a} ${b}`));
        bump(`${prev.key} ${t.key}`, `${prev.raw} ${t.raw}`, order, true, alts);
      }
    });
  }
  // A phrase is listed only if it appears at least twice. A single word is left out when it
  // only appears inside listed phrases ("Power" and "BI" inside "Power BI").
  const phrases = [...counts.entries()].filter(([, e]) => e.pair && e.count >= 2);
  const inPhrases = new Map();
  for (const [key, e] of phrases) for (const part of key.split(" ")) inPhrases.set(part, (inPhrases.get(part) ?? 0) + e.count);
  const words = [...counts.entries()].filter(([key, e]) => !e.pair && e.count > (inPhrases.get(key) ?? 0));
  const entries = [...phrases, ...words];
  const inCv = ([, e]) => e.alts.some((k) => (e.pair ? cvPairs.has(k) : cvKeys.has(k)));
  const sorted = (list) =>
    list
      .sort((a, b) => b[1].count - a[1].count || a[1].order - b[1].order)
      .slice(0, max)
      .map(([, e]) => ({ term: e.term, count: e.count }));
  return {
    missing: sorted(entries.filter((x) => !inCv(x))),
    found: sorted(entries.filter(inCv)),
  };
}
