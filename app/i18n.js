// Interface strings: [English, formal Arabic]. The CV's own headings are in layout.js.

const STRINGS = {
  appName: ["CV builder", "منشئ السيرة الذاتية"],
  otherLanguage: ["العربية", "English"],
  privacy: [
    "Everything stays in this browser on this device. No account, no server, no tracking.",
    "كل شيء يبقى في هذا المتصفح على هذا الجهاز. لا حساب ولا خادم ولا تتبع.",
  ],
  noPromise: [
    "No tool can promise that an applicant tracking system will read a CV correctly. Each employer sets its own system. This app shows checks, not a score.",
    "لا تستطيع أي أداة أن تضمن أن يقرأ نظام تتبع المتقدمين السيرة الذاتية قراءة صحيحة، فلكل جهة توظيف إعداداتها. يعرض هذا التطبيق ملاحظات، لا درجة.",
  ],

  myCvs: ["My CVs", "سيرتي الذاتية المحفوظة"],
  untitled: ["Untitled CV", "سيرة بلا اسم"],
  newCv: ["New CV", "سيرة جديدة"],
  copyToAr: ["Copy as Arabic version", "نسخة باللغة العربية"],
  copyToEn: ["Copy as English version", "نسخة باللغة الإنجليزية"],
  copyNote: [
    "The copy has the same content with headings in the other language. Translate the text yourself; nothing is translated automatically.",
    "النسخة فيها المحتوى نفسه بعناوين اللغة الأخرى. ترجم النص بنفسك؛ لا ت\u064Fترجم أي كلمة تلقائيا\u064B.",
  ],
  deleteCv: ["Delete this CV", "حذف هذه السيرة"],
  confirmDeleteCv: ["Delete this CV from this browser? This cannot be undone.", "هل تريد حذف هذه السيرة من هذا المتصفح؟ لا يمكن التراجع."],

  settings: ["CV settings", "إعدادات السيرة"],
  cvLanguage: ["CV language", "لغة السيرة"],
  english: ["English", "الإنجليزية"],
  arabic: ["Arabic", "العربية"],
  dateStyle: ["Dates", "التواريخ"],
  dateMonth: ["Month name and year", "اسم الشهر والسنة"],
  dateNumeric: ["03/2024", "03/2024"],
  monthNames: ["Arabic month names", "أسماء الأشهر"],
  gulf: ["يناير، فبراير، مارس", "يناير، فبراير، مارس"],
  levant: ["كانون الثاني، شباط، آذار", "كانون الثاني، شباط، آذار"],
  educationFirst: ["Education before experience (for recent graduates)", "المؤهلات العلمية قبل الخبرات (لحديثي التخرج)"],

  personal: ["Personal details", "البيانات الشخصية"],
  name: ["Full name", "الاسم الكامل"],
  headline: ["Headline (your role, e.g. Senior Accountant)", "المسمى المهني (مثل: محاسب أول)"],
  email: ["E-mail", "البريد الإلكتروني"],
  phone: ["Phone (with country code, e.g. +962 7…)", "الهاتف (مع رمز الدولة، مثل \u200E+962 7…)"],
  location: ["City and country", "المدينة والدولة"],
  links: ["Links, one per line (LinkedIn, portfolio)", "روابط، رابط في كل سطر (LinkedIn، معرض الأعمال)"],
  summary: ["Summary", "الملخص المهني"],

  regional: ["Optional details", "بيانات اختيارية"],
  regionalNote: [
    "Often included in the Gulf. Leave empty what you do not want to share. The app does not ask for age, marital status or religion; add a line below only if you choose to.",
    "ت\u064Fذكر غالبا\u064B في الخليج. اترك فارغا\u064B ما لا تريد مشاركته. لا يطلب التطبيق العمر ولا الحالة الاجتماعية ولا الديانة؛ أضف سطرا\u064B أدناه فقط إن أردت.",
  ],
  nationality: ["Nationality", "الجنسية"],
  visa: ["Visa status", "الإقامة أو التأشيرة"],
  notice: ["Notice period", "فترة الإشعار"],
  licence: ["Driving licence", "رخصة القيادة"],
  extraLine: ["Other line", "سطر آخر"],
  label: ["Label", "العنوان"],
  value: ["Value", "القيمة"],

  work: ["Experience", "الخبرات العملية"],
  education: ["Education", "المؤهلات العلمية"],
  skills: ["Skills", "المهارات"],
  languages: ["Languages", "اللغات"],
  certificates: ["Certificates", "الشهادات المهنية"],
  projects: ["Projects", "المشاريع"],

  jobTitle: ["Job title", "المسمى الوظيفي"],
  employer: ["Employer", "جهة العمل"],
  place: ["City, country", "المدينة، الدولة"],
  start: ["Start (YYYY-MM)", "البداية (YYYY-MM)"],
  end: ["End (YYYY-MM)", "النهاية (YYYY-MM)"],
  currentJob: ["I still work here", "ما زلت أعمل هنا"],
  currentStudy: ["Still studying", "ما زلت أدرس"],
  bullets: ["What you did and achieved, one point per line", "ما قمت به وما حققته، نقطة في كل سطر"],
  degree: ["Degree and subject", "الدرجة والتخصص"],
  school: ["University or school", "الجامعة أو المدرسة"],
  notes: ["Notes, one per line (grade, project, award)", "ملاحظات، واحدة في كل سطر (التقدير، مشروع، جائزة)"],
  skillGroup: ["Group (optional, e.g. Software)", "المجموعة (اختياري، مثل: البرامج)"],
  skillItems: ["Skills, separated by commas", "المهارات، تفصل بينها فواصل"],
  languageName: ["Language", "اللغة"],
  languageLevel: ["Level (e.g. Native, Fluent, Good)", "المستوى (مثل: اللغة الأم، بطلاقة، جيد)"],
  certName: ["Certificate", "الشهادة"],
  issuer: ["Issued by", "الجهة المانحة"],
  date: ["Date (YYYY-MM)", "التاريخ (YYYY-MM)"],
  projectName: ["Project", "المشروع"],
  projectLink: ["Link (optional)", "رابط (اختياري)"],

  add: ["Add", "إضافة"],
  remove: ["Remove", "حذف"],
  level_warn: ["Fix", "يحتاج إصلاحا\u064B"],
  level_info: ["Note", "ملاحظة"],
  up: ["Move up", "نقل للأعلى"],
  down: ["Move down", "نقل للأسفل"],
  invalidDate: ["Use YYYY-MM, for example 2024-03, or a year such as 2024.", "اكتب التاريخ بالصيغة YYYY-MM، مثل 2024-03، أو السنة فقط مثل 2024."],

  preview: ["Preview", "معاينة"],
  words: ["words", "كلمة"],

  save: ["Save and download", "الحفظ والتنزيل"],
  pdf: ["Save as PDF", "حفظ بصيغة PDF"],
  pdfNote: [
    "In the print window choose “Save as PDF” and turn off “Headers and footers”, so the browser does not add the date and page address to every page.",
    "في نافذة الطباعة اختر «حفظ بصيغة PDF» وأوقف «الرؤوس والتذييلات»، حتى لا يضيف المتصفح التاريخ وعنوان الصفحة إلى كل صفحة.",
  ],
  arabicPdfNote: [
    "Arabic in a PDF is stored in display order, and some reading software puts the letters or words back in the wrong order. Where an employer accepts Word files, the .docx keeps Arabic text in typing order.",
    "ي\u064Fخز\u064E\u0651ن النص العربي في ملف PDF بترتيب العرض، وبعض البرامج التي تقرؤه تعيد ترتيب الحروف أو الكلمات خطأ\u064B. إن قبلت جهة التوظيف ملفات Word فملف \u200E.docx يحفظ النص العربي بترتيب كتابته.",
  ],
  docx: ["Download Word (.docx)", "تنزيل ملف Word \u200F(.docx)"],
  txt: ["Download text (.txt)", "تنزيل نص (.txt)"],
  txtNote: ["Plain text is handy for pasting into application forms.", "النص العادي مفيد للصق في نماذج التقديم."],
  exportJson: ["Export JSON (backup)", "تصدير JSON (نسخة احتياطية)"],
  importJson: ["Import JSON", "استيراد JSON"],
  importNote: ["A file exported by this app or any JSON Resume file.", "ملف صد\u0651ره هذا التطبيق أو أي ملف بصيغة JSON Resume."],
  imported: ["Imported as a new CV.", "است\u064Fورد كسيرة جديدة."],
  badJson: ["This file is not valid JSON.", "هذا الملف ليس JSON صالحا\u064B."],
  tooLarge: ["This file is too large (more than 2 MB).", "هذا الملف كبير جدا\u064B (أكثر من 2 ميغابايت)."],
  notResume: ["This file does not look like a CV in JSON Resume format.", "لا يبدو هذا الملف سيرة ذاتية بصيغة JSON Resume."],
  tooManyCvs: ["You have reached the limit of 50 CVs. Delete one first.", "وصلت إلى الحد الأقصى وهو 50 سيرة. احذف واحدة أولا\u064B."],
  changedElsewhere: [
    "Your CVs were changed in another tab or window. This tab now shows the saved version.",
    "تغي\u0651رت سيرك في تبويب أو نافذة أخرى. يعرض هذا التبويب الآن النسخة المحفوظة.",
  ],
  saveFailed: ["The browser refused to save. Export a JSON backup now.", "رفض المتصفح الحفظ. صد\u0651ر نسخة JSON احتياطية الآن."],
  unreadable: [
    "Saved data in this browser could not be read and was set aside. You are starting with an empty CV.",
    "تعذرت قراءة البيانات المحفوظة في هذا المتصفح فو\u064Fضعت جانبا\u064B. تبدأ الآن بسيرة فارغة.",
  ],

  checks: ["Checks", "ملاحظات"],
  checksNote: [
    "Each point says why it is there. Fix what applies to you; ignore the rest.",
    "كل ملاحظة تذكر سببها. أصلح ما ينطبق عليك وتجاهل الباقي.",
  ],
  noFindings: ["No findings.", "لا توجد ملاحظات."],
  basis_greenhouse: [
    "Source: Greenhouse support lists this as a cause of failed CV parsing.",
    "المصدر: دعم Greenhouse يذكر هذا سببا\u064B لفشل قراءة السيرة.",
  ],
  basis_recruiter: ["Reason: a reader needs this to understand your CV.", "السبب: يحتاجه القارئ ليفهم سيرتك."],
  basis_app: [
    "Reason: this app's own judgement, not a vendor rule. Some fonts and readers cannot show these characters.",
    "السبب: تقدير هذا التطبيق، وليس قاعدة من جهة مصن\u0651عة. بعض الخطوط والبرامج لا تعرض هذه الرموز.",
  ],
  basis_consistency: ["Reason: the CV contradicts itself or a date looks wrong.", "السبب: في السيرة تعارض أو تاريخ يبدو خاطئا\u064B."],

  check_noName: ["Add your name.", "أضف اسمك."],
  check_noEmail: ["Add an e-mail address so employers can reach you.", "أضف بريدا\u064B إلكترونيا\u064B حتى تتمكن جهات التوظيف من التواصل معك."],
  check_noPhone: ["No phone number. Many employers call candidates.", "لا يوجد رقم هاتف. كثير من جهات التوظيف تتصل بالمتقدمين."],
  check_badEmail: ["This e-mail address looks incomplete", "يبدو عنوان البريد الإلكتروني ناقصا\u064B"],
  check_jobNoTitle: ["A job has no title", "وظيفة بلا مسمى وظيفي"],
  check_jobNoOrg: ["A job has no employer", "وظيفة بلا جهة عمل"],
  check_jobNoStart: ["A job has no start date", "وظيفة بلا تاريخ بداية"],
  check_jobNoEnd: ["A job has no end date; tick “I still work here” if it is your current job", "وظيفة بلا تاريخ نهاية؛ اختر «ما زلت أعمل هنا» إن كانت وظيفتك الحالية"],
  check_schoolNoDate: ["A degree has no dates; add at least the year you finished", "مؤهل بلا تاريخ؛ أضف سنة التخرج على الأقل"],
  check_schoolNoEnd: ["A degree has no end date; tick “Still studying” if it is current", "مؤهل بلا تاريخ نهاية؛ اختر «ما زلت أدرس» إن كان حاليا\u064B"],
  check_endBeforeStart: ["The end date is before the start date", "تاريخ النهاية قبل تاريخ البداية"],
  check_futureDate: ["A date is in the future", "تاريخ في المستقبل"],
  check_notNewestFirst: ["Jobs are not in order, newest first. Readers expect your latest job at the top.", "الوظائف ليست مرتبة من الأحدث. يتوقع القارئ أحدث وظيفة في الأعلى."],
  check_longBullet: ["A point is longer than 300 characters; shorter points are easier to read", "نقطة أطول من 300 حرف؛ النقاط القصيرة أسهل في القراءة"],
  check_noExperience: ["Add at least one job or one degree.", "أضف وظيفة واحدة أو مؤهلا\u064B واحدا\u064B على الأقل."],
  check_noSkills: ["No skills listed.", "لا توجد مهارات."],
  check_symbols: ["Emoji or symbols can become empty boxes or disappear when software reads the CV", "الرموز التعبيرية والرموز الأخرى قد تتحول إلى مربعات فارغة أو تختفي عند قراءة السيرة آليا\u064B"],
  check_letterSpaced: ["Letters with spaces between them are read as separate letters", "الحروف المفصولة بمسافات ت\u064Fقرأ حروفا\u064B منفصلة"],
  check_placeholder: ["This looks like template text left in place", "يبدو هذا نصا\u064B من قالب لم ي\u064Fستبدل"],
  check_mostlyArabic: ["Most of the text is Arabic, but the CV language is English. Set the CV language to Arabic so the text runs right to left.", "معظم النص عربي ولغة السيرة الإنجليزية. اجعل لغة السيرة العربية حتى يكون اتجاه النص من اليمين إلى اليسار."],
  check_mostlyEnglish: ["Most of the text is English, but the CV language is Arabic. Set the CV language to English.", "معظم النص إنجليزي ولغة السيرة العربية. اجعل لغة السيرة الإنجليزية."],
  check_long: ["Number of words, likely more than two pages. One or two pages is the usual advice", "عدد الكلمات، وهذا غالبا\u064B أكثر من صفحتين. النصيحة المعتادة صفحة أو صفحتان"],

  jobAd: ["Compare with a job ad", "مقارنة مع إعلان وظيفة"],
  jobAdNote: [
    "Paste the job ad. The app lists its words and phrases that are not in your CV. Add a word only if it is true for you. The ad is not saved.",
    "الصق نص الإعلان. يعرض التطبيق كلماته وعباراته غير الموجودة في سيرتك. أضف الكلمة فقط إن كانت صحيحة في حقك. لا ي\u064Fحفظ الإعلان.",
  ],
  jobAdPlaceholder: ["Job ad text", "نص إعلان الوظيفة"],
  missing: ["In the ad, not in your CV", "في الإعلان وليست في سيرتك"],
  found: ["In both", "في كليهما"],
  noneFound: ["None", "لا شيء"],

  data: ["Data in this browser", "البيانات في هذا المتصفح"],
  dataNote: [
    "Your CVs are saved in this browser's storage on this device. Clearing the browser's data deletes them; export a JSON backup. On a shared computer, delete your data when you finish.",
    "ت\u064Fحفظ سيرك في تخزين هذا المتصفح على هذا الجهاز. مسح بيانات المتصفح يحذفها؛ صد\u0651ر نسخة JSON احتياطية. على جهاز مشترك احذف بياناتك عند الانتهاء.",
  ],
  deleteAll: ["Delete all my data from this browser", "حذف كل بياناتي من هذا المتصفح"],
  confirmDeleteAll: ["Delete all CVs saved by this app in this browser? This cannot be undone.", "هل تريد حذف كل السير المحفوظة في هذا المتصفح؟ لا يمكن التراجع."],
  deletedAll: ["All data was deleted from this browser.", "ح\u064Fذفت كل البيانات من هذا المتصفح."],

  footer: ["Open source, MIT licence. Made by malik7mb7.", "مفتوح المصدر برخصة MIT. من إعداد malik7mb7."],
};

export const KEYS = Object.keys(STRINGS);

/** The string for a key in the interface language. Unknown keys return the key. */
export function t(key, lang) {
  const pair = STRINGS[key];
  if (!pair) return key;
  return pair[lang === "ar" ? 1 : 0];
}

export function hasString(key) {
  return Object.hasOwn(STRINGS, key);
}
