// The page: form on one side, the CV on the other, tools below.
// User text only ever becomes text nodes or input values (see dom.js).

import { h } from "./dom.js";
import { t, hasString } from "./i18n.js";
import {
  LIMITS, bulletsFromText, cleanDate, copyForLanguage, defaultCv,
  emptyJob, emptySchool, emptySkill, emptyLanguage, emptyCertificate, emptyProject, emptyExtra,
} from "./model.js";
import { cvPage, cvText } from "./render.js";
import { documentTitle, fileName } from "./layout.js";
import { docxBytes, DOCX_TYPE } from "./docx.js";
import { checkCv, wordCount } from "./checks.js";
import { compareJobAd } from "./keywords.js";
import { toJsonResume, parseImport, ImportError } from "./jsonresume.js";
import { createStore, currentCv, STORAGE_KEY } from "./store.js";

const store = createStore(window.localStorage, navigator.language?.startsWith("ar") ? "ar" : "en");
let state = store.load();
let cv = currentCv(state);
let jobAd = "";
let notice = store.hadUnreadable ? "unreadable" : "";
let saveTimer = 0; // non-zero while a save is waiting
// Panels the person opened or closed, by name, so a redraw keeps them as they were.
const panelOpen = new Map();
// Dates typed but not yet valid ("2024-1"), per entry, so a redraw does not empty the field.
const dateDrafts = new WeakMap();

const el = (tag, props, ...children) => h(document, tag, props, ...children);
const L = (key) => t(key, state.uiLang);

function cancelSave() {
  clearTimeout(saveTimer);
  saveTimer = 0;
}
function persist() {
  cancelSave();
  cv.updatedAt = new Date().toISOString();
  if (!store.save(state)) showNotice("saveFailed");
}
function persistSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 300);
}
/** Saves a change made by a button, box or menu, then redraws the page. */
function changed() {
  persist();
  render();
}

function showNotice(key) {
  notice = key;
  const box = document.getElementById("notice");
  if (box) box.textContent = key ? L(key) : "";
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = el("a", { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const thisMonth = () => new Date().toISOString().slice(0, 7);

// ---- form helpers ----

let fieldCount = 0;
function field(labelKey, value, onInput, { multiline = false, ltr = false, rows = 3, type = "text" } = {}) {
  const id = `f${++fieldCount}`;
  const props = {
    id,
    value: value ?? "",
    dir: ltr ? "ltr" : "auto",
    oninput: (e) => {
      onInput(e.target.value);
      refresh();
    },
  };
  const input = multiline ? el("textarea", { ...props, rows }) : el("input", { ...props, type });
  return el("div", { class: "field" }, el("label", { for: id }, L(labelKey)), input);
}

const badDate = (text) => Boolean(text.trim()) && !cleanDate(text);

/**
 * A date field for item[prop]. Text that is not a valid date yet stays in the field, marked
 * invalid with a visible message; the CV keeps no date until the text is valid.
 */
function dateField(labelKey, item, prop) {
  const id = `f${++fieldCount}`;
  const errorId = `${id}-error`;
  const shown = dateDrafts.get(item)?.[prop] ?? item[prop] ?? "";
  const error = el("p", { id: errorId, class: "field-error", hidden: !badDate(shown) }, L("invalidDate"));
  const input = el("input", {
    id,
    type: "text",
    value: shown,
    dir: "ltr",
    inputmode: "numeric",
    placeholder: "2024-03",
    maxlength: "7",
    "aria-invalid": String(badDate(shown)),
    "aria-describedby": `date-help ${errorId}`,
    oninput: (e) => {
      const text = e.target.value;
      const drafts = dateDrafts.get(item) ?? {};
      if (badDate(text)) drafts[prop] = text;
      else delete drafts[prop];
      dateDrafts.set(item, drafts);
      item[prop] = cleanDate(text);
      e.target.setAttribute("aria-invalid", String(badDate(text)));
      error.hidden = !badDate(text);
      refresh();
    },
  });
  return el("div", { class: "field" }, el("label", { for: id }, L(labelKey)), input, error);
}

function checkbox(labelKey, checked, onChange) {
  const id = `f${++fieldCount}`;
  return el("div", { class: "check" },
    el("input", { id, type: "checkbox", checked, onchange: (e) => { onChange(e.target.checked); changed(); } }),
    el("label", { for: id }, L(labelKey)));
}

function radios(name, labelKey, options, current, onChange) {
  return el("fieldset", { class: "radios" },
    el("legend", {}, L(labelKey)),
    options.map(([value, key]) => {
      const id = `f${++fieldCount}`;
      return el("span", {},
        el("input", { id, type: "radio", name, value, checked: value === current, onchange: () => { onChange(value); changed(); } }),
        el("label", { for: id }, L(key)));
    }));
}

// focusKey: a stable name, so the same button has focus again after the page is redrawn.
// label: the accessible name when the visible text alone is not enough ("Remove" what?).
function button(key, onClick, cls = "", { focusKey = "", label = "" } = {}) {
  return el("button", {
    type: "button",
    class: cls,
    onclick: onClick,
    "data-focus": focusKey || `button-${key}`,
    "aria-label": label || null,
  }, L(key));
}

// A collapsible panel that remembers whether the person opened or closed it.
function panel(name, openByDefault, ...children) {
  return el("details", {
    class: "panel",
    "data-panel": name,
    open: panelOpen.get(name) ?? openByDefault,
    ontoggle: (e) => panelOpen.set(name, e.target.open),
  }, ...children);
}

// A list of entries (jobs, degrees ...) with add, remove and move buttons.
function entryList(titleKey, items, makeEmpty, renderItem) {
  const rows = items.map((item, i) => {
    const which = `${L(titleKey)} ${i + 1}`;
    const tool = (key, action, cls = "") => button(key, action, cls, { focusKey: `${titleKey}-${i}-${key}`, label: `${L(key)}: ${which}` });
    return el("div", { class: "entry-form", role: "group", "aria-label": which },
      renderItem(item, i),
      el("div", { class: "row-tools" },
        i > 0 ? tool("up", () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; changed(); }) : null,
        i < items.length - 1 ? tool("down", () => { [items[i + 1], items[i]] = [items[i], items[i + 1]]; changed(); }) : null,
        tool("remove", () => { items.splice(i, 1); changed(); }, "danger")));
  });
  return panel(titleKey, true,
    el("summary", {}, L(titleKey)),
    rows,
    items.length < LIMITS.entries
      ? button("add", () => { items.push(makeEmpty()); changed(); }, "", { focusKey: `${titleKey}-add`, label: `${L("add")}: ${L(titleKey)}` })
      : null);
}

const bulletsField = (key, item) =>
  field(key, item.bullets.join("\n"), (v) => { item.bullets = bulletsFromText(v); }, { multiline: true, rows: 4 });

function periodFields(item, currentKey) {
  return [
    el("div", { class: "pair" },
      dateField("start", item, "start"),
      item.current ? null : dateField("end", item, "end")),
    checkbox(currentKey, item.current, (on) => {
      item.current = on;
      if (on) {
        item.end = "";
        delete dateDrafts.get(item)?.end;
      }
    }),
  ];
}

// ---- parts of the page ----

function cvBar() {
  const names = state.cvs.map((c) =>
    el("option", { value: c.id, selected: c.id === cv.id }, `${c.basics.name || L("untitled")} (${c.lang === "ar" ? "ع" : "EN"})`));
  const select = el("select", { id: "cv-select", onchange: (e) => { state.currentId = e.target.value; cv = currentCv(state); changed(); } }, names);
  const full = state.cvs.length >= LIMITS.cvs;
  const add = (newCv) => {
    if (full) return showNotice("tooManyCvs");
    state.cvs.push(newCv);
    state.currentId = newCv.id;
    cv = newCv;
    changed();
  };
  return el("section", { class: "panel bar" },
    el("label", { for: "cv-select" }, L("myCvs")), select,
    button("newCv", () => add(defaultCv(cv.lang))),
    button(cv.lang === "ar" ? "copyToEn" : "copyToAr", () => add(copyForLanguage(cv, cv.lang === "ar" ? "en" : "ar"))),
    button("deleteCv", () => {
      if (!window.confirm(L("confirmDeleteCv"))) return;
      state.cvs = state.cvs.filter((c) => c.id !== cv.id);
      state.currentId = state.cvs[0]?.id ?? "";
      cv = currentCv(state);
      changed();
    }, "danger"),
    el("p", { class: "hint" }, L("copyNote")));
}

function settingsForm() {
  return panel("settings", true,
    el("summary", {}, L("settings")),
    radios("lang", "cvLanguage", [["en", "english"], ["ar", "arabic"]], cv.lang, (v) => { cv.lang = v; }),
    radios("dates", "dateStyle", [["month", "dateMonth"], ["numeric", "dateNumeric"]], cv.dateStyle, (v) => { cv.dateStyle = v; }),
    cv.lang === "ar" && cv.dateStyle === "month"
      ? radios("months", "monthNames", [["gulf", "gulf"], ["levant", "levant"]], cv.monthNames, (v) => { cv.monthNames = v; })
      : null,
    checkbox("educationFirst", cv.educationFirst, (on) => { cv.educationFirst = on; }));
}

function personalForm() {
  const b = cv.basics;
  return panel("personal", true,
    el("summary", {}, L("personal")),
    field("name", b.name, (v) => { b.name = v; }),
    field("headline", b.headline, (v) => { b.headline = v; }),
    el("div", { class: "pair" },
      field("email", b.email, (v) => { b.email = v.trim(); }, { ltr: true, type: "email" }),
      field("phone", b.phone, (v) => { b.phone = v.trim(); }, { ltr: true, type: "tel" })),
    field("location", b.location, (v) => { b.location = v; }),
    field("links", b.links.join("\n"), (v) => { b.links = v.split(/\n/).map((s) => s.trim()).filter(Boolean).slice(0, LIMITS.links); }, { multiline: true, rows: 2, ltr: true }),
    field("summary", b.summary, (v) => { b.summary = v; }, { multiline: true, rows: 4 }));
}

function regionalForm() {
  const d = cv.details;
  return panel("regional", false,
    el("summary", {}, L("regional")),
    el("p", { class: "hint" }, L("regionalNote")),
    el("div", { class: "pair" },
      field("nationality", d.nationality, (v) => { d.nationality = v; }),
      field("visa", d.visa, (v) => { d.visa = v; })),
    el("div", { class: "pair" },
      field("notice", d.notice, (v) => { d.notice = v; }),
      field("licence", d.licence, (v) => { d.licence = v; })),
    cv.extra.map((x, i) =>
      el("div", { class: "pair" },
        field("label", x.label, (v) => { x.label = v; }),
        field("value", x.value, (v) => { x.value = v; }),
        button("remove", () => { cv.extra.splice(i, 1); changed(); }, "danger", { focusKey: `extra-${i}-remove`, label: `${L("remove")}: ${x.label || L("extraLine")} ${i + 1}` }))),
    cv.extra.length < LIMITS.extra ? button("extraLine", () => { cv.extra.push(emptyExtra()); changed(); }) : null);
}

function sectionsForms() {
  const work = entryList("work", cv.work, emptyJob, (j) => [
    el("div", { class: "pair" },
      field("jobTitle", j.title, (v) => { j.title = v; }),
      field("employer", j.org, (v) => { j.org = v; })),
    field("place", j.place, (v) => { j.place = v; }),
    ...periodFields(j, "currentJob"),
    bulletsField("bullets", j),
  ]);
  const education = entryList("education", cv.education, emptySchool, (e) => [
    el("div", { class: "pair" },
      field("degree", e.degree, (v) => { e.degree = v; }),
      field("school", e.school, (v) => { e.school = v; })),
    field("place", e.place, (v) => { e.place = v; }),
    ...periodFields(e, "currentStudy"),
    bulletsField("notes", e),
  ]);
  const order = cv.educationFirst ? [education, work] : [work, education];
  return [
    ...order,
    entryList("skills", cv.skills, emptySkill, (s) => [
      field("skillGroup", s.group, (v) => { s.group = v; }),
      field("skillItems", s.items, (v) => { s.items = v; }),
    ]),
    entryList("languages", cv.languages, emptyLanguage, (l) =>
      el("div", { class: "pair" },
        field("languageName", l.name, (v) => { l.name = v; }),
        field("languageLevel", l.level, (v) => { l.level = v; }))),
    entryList("certificates", cv.certificates, emptyCertificate, (c) => [
      field("certName", c.name, (v) => { c.name = v; }),
      el("div", { class: "pair" },
        field("issuer", c.issuer, (v) => { c.issuer = v; }),
        dateField("date", c, "date")),
    ]),
    entryList("projects", cv.projects, emptyProject, (p) => [
      el("div", { class: "pair" },
        field("projectName", p.name, (v) => { p.name = v; }),
        field("projectLink", p.link, (v) => { p.link = v.trim(); }, { ltr: true })),
      bulletsField("bullets", p),
    ]),
  ];
}

function savePanel() {
  const input = el("input", {
    id: "import-file",
    type: "file",
    accept: ".json,application/json",
    class: "visually-hidden",
    tabindex: "-1",
    "aria-hidden": "true",
    onchange: async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      if (state.cvs.length >= LIMITS.cvs) return showNotice("tooManyCvs");
      try {
        const imported = parseImport(file.size > 2 * 1024 * 1024 ? null : await file.text());
        state.cvs.push(imported);
        state.currentId = imported.id;
        cv = imported;
        notice = "imported";
        changed();
      } catch (err) {
        showNotice(err instanceof ImportError ? err.code : "badJson");
      }
    },
  });
  return el("section", { class: "panel" },
    el("h2", {}, L("save")),
    el("p", { class: "hint" }, L("pdfNote")),
    cv.lang === "ar" ? el("p", { class: "hint" }, L("arabicPdfNote")) : null,
    el("div", { class: "toolbar" },
      button("pdf", () => window.print(), "primary"),
      button("docx", () => download(fileName(cv, "docx"), docxBytes(cv), DOCX_TYPE)),
      button("txt", () => download(fileName(cv, "txt"), cvText(cv), "text/plain;charset=utf-8")),
      button("exportJson", () => download(fileName(cv, "json"), `${JSON.stringify(toJsonResume(cv), null, 2)}\n`, "application/json")),
      // A real button, so it can be reached and used with the keyboard; it opens the hidden file input.
      button("importJson", () => input.click()), input),
    el("p", { class: "hint" }, L("txtNote"), " ", L("importNote")));
}

function checksPanel() {
  return el("section", { class: "panel", id: "checks-panel" }, el("h2", {}, L("checks")), el("div", { id: "checks" }));
}

function checksList() {
  const findings = checkCv(cv, thisMonth());
  if (!findings.length) return [el("p", {}, L("noFindings"))];
  return [
    el("p", { class: "hint" }, L("checksNote")),
    el("ul", { class: "findings" },
      findings.map((f) => {
        const key = `check_${f.code}`;
        const text = hasString(key) ? L(key) : f.code;
        // The level is written out, not shown by colour alone.
        return el("li", { class: f.level },
          el("strong", {}, `${L(`level_${f.level}`)}: `),
          el("span", {}, f.where ? `${text}: ` : text),
          f.where ? el("bdi", {}, f.where) : null,
          el("small", {}, L(`basis_${f.basis}`)));
      })),
  ];
}

function jobAdPanel() {
  return el("section", { class: "panel" },
    el("h2", {}, L("jobAd")),
    el("p", { class: "hint" }, L("jobAdNote")),
    el("label", { for: "job-ad", class: "visually-hidden" }, L("jobAdPlaceholder")),
    el("textarea", { id: "job-ad", rows: 6, dir: "auto", placeholder: L("jobAdPlaceholder"), value: jobAd, oninput: (e) => { jobAd = e.target.value; refreshJobAd(); } }),
    el("div", { id: "job-ad-result" }));
}

function jobAdResult() {
  if (!jobAd.trim()) return [];
  const { missing, found } = compareJobAd(jobAd.slice(0, 50000), cv);
  const terms = (list) => (list.length ? el("ul", { class: "terms" }, list.map((x) => el("li", { dir: "auto" }, x.term))) : el("p", {}, L("noneFound")));
  return [el("h3", {}, L("missing")), terms(missing), el("h3", {}, L("found")), terms(found)];
}

function dataPanel() {
  return el("section", { class: "panel" },
    el("h2", {}, L("data")),
    el("p", { class: "hint" }, L("dataNote")),
    button("deleteAll", () => {
      if (!window.confirm(L("confirmDeleteAll"))) return;
      // Nothing is written back afterwards: the store does not save CVs that are all empty
      // while nothing is stored, so the empty CV shown next is saved only once it has content.
      cancelSave();
      store.clear();
      state = { ...state, cvs: [], currentId: "" };
      cv = currentCv(state);
      notice = "deletedAll";
      render();
    }, "danger"));
}

// ---- rendering ----

function refreshPreview() {
  const box = document.getElementById("preview");
  if (!box) return;
  box.replaceChildren(cvPage(document, cv));
  document.getElementById("word-count").textContent = `${wordCount(cv)} ${L("words")}`;
  document.getElementById("checks").replaceChildren(...checksList());
}

function refreshJobAd() {
  document.getElementById("job-ad-result")?.replaceChildren(...jobAdResult());
}

function refresh() {
  persistSoon();
  refreshPreview();
  refreshJobAd();
}

// What had focus before a redraw: a field by its id, a button by its data-focus name.
function focusMark() {
  const a = document.activeElement;
  if (!a || a === document.body) return null;
  return { id: a.id, key: a.getAttribute?.("data-focus"), start: a.selectionStart, end: a.selectionEnd };
}
function restoreFocus(mark) {
  if (!mark) return;
  const target = (mark.key && document.querySelector(`[data-focus="${CSS.escape(mark.key)}"]`)) || (mark.id && document.getElementById(mark.id));
  if (!target) return;
  target.focus({ preventScroll: true });
  if (typeof mark.start === "number" && typeof target.setSelectionRange === "function") {
    try {
      target.setSelectionRange(mark.start, mark.end);
    } catch {}
  }
}

function render() {
  const focus = focusMark();
  fieldCount = 0;
  const lang = state.uiLang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = L("appName");
  document.getElementById("title").textContent = L("appName");
  document.getElementById("nav").replaceChildren(
    button("otherLanguage", () => { state.uiLang = lang === "ar" ? "en" : "ar"; changed(); }));
  document.getElementById("privacy").textContent = L("privacy");
  document.getElementById("footer").replaceChildren(el("p", {}, L("footer")), el("p", {}, L("noPromise")));

  document.getElementById("editor").replaceChildren(
    cvBar(), settingsForm(), personalForm(), regionalForm(), ...sectionsForms(),
    el("p", { id: "date-help", class: "hint" }, L("invalidDate")));
  document.getElementById("side").replaceChildren(
    el("div", { class: "preview-head no-print" }, el("h2", {}, L("preview")), el("span", { id: "word-count" })),
    el("div", { id: "preview" }));
  document.getElementById("tools").replaceChildren(savePanel(), checksPanel(), jobAdPanel(), dataPanel());
  showNotice(notice);
  notice = "";
  refreshPreview();
  refreshJobAd();
  restoreFocus(focus);
}

window.addEventListener("beforeunload", () => {
  if (saveTimer) persist();
});

// Another tab of this app saved or deleted the data. This tab drops its own waiting save and
// shows the saved data, so two tabs do not overwrite each other and "Delete all" stays deleted.
window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  cancelSave();
  const id = cv.id;
  state = store.load();
  if (state.cvs.some((c) => c.id === id)) state.currentId = id;
  cv = currentCv(state);
  notice = "changedElsewhere";
  render();
});

// The PDF file name the browser proposes comes from the page title, also for Ctrl+P.
let pageTitle = "";
window.addEventListener("beforeprint", () => {
  pageTitle = document.title;
  document.title = documentTitle(cv);
});
window.addEventListener("afterprint", () => {
  if (pageTitle) document.title = pageTitle;
});

render();
