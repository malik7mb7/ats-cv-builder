import { test } from "node:test";
import assert from "node:assert/strict";
import { toJsonResume, fromJsonResume, parseImport, ImportError, EXTENSION, MAX_IMPORT_BYTES } from "../app/jsonresume.js";
import { createStore, cleanState, currentCv, STORAGE_KEY } from "../app/store.js";
import { example, memoryStorage } from "./helpers.mjs";

test("export then import gives back the same CV", () => {
  for (const lang of ["en", "ar"]) {
    const cv = example(lang);
    const back = fromJsonResume(JSON.parse(JSON.stringify(toJsonResume(cv))), cv.id);
    assert.deepEqual(back, cv, lang);
  }
});

test("the export follows JSON Resume field names", () => {
  const data = toJsonResume(example("en"));
  assert.equal(data.basics.label, "Senior Accountant");
  assert.equal(data.work[0].position, "Senior Accountant");
  assert.equal(data.work[0].name, "Example Trading Co.");
  assert.equal(data.work[0].startDate, "2021-03");
  assert.equal("endDate" in data.work[0], false);
  assert.deepEqual(data.skills[1].keywords, ["Excel", "SAP Business One", "Power BI"]);
  assert.equal(data[EXTENSION].lang, "en");
});

test("a JSON Resume file from another tool imports; a job without an end date is current", () => {
  const cv = fromJsonResume({
    basics: { name: "Sami Example", location: { city: "Dubai", countryCode: "AE" }, profiles: [{ network: "GitHub", url: "github.com/example" }] },
    work: [{ name: "Example LLC", position: "Engineer", startDate: "2022-02-15", summary: "Built things." }],
    education: [{ institution: "Example College", studyType: "BSc", area: "Computer Science", endDate: "2021", score: "3.6", courses: ["Databases"] }],
    skills: [{ name: "Python" }, { name: "Cloud", keywords: ["AWS", "Azure"] }],
    awards: [{ title: "ignored" }],
  });
  assert.equal(cv.lang, "en");
  assert.equal(cv.basics.location, "Dubai, AE");
  assert.deepEqual(cv.basics.links, ["github.com/example"]);
  assert.equal(cv.work[0].start, "2022-02");
  assert.equal(cv.work[0].current, true);
  assert.deepEqual(cv.work[0].bullets, ["Built things."]);
  assert.equal(cv.education[0].degree, "BSc, Computer Science");
  assert.equal(cv.education[0].current, false);
  assert.deepEqual(cv.education[0].bullets, ["3.6", "Databases"]);
  assert.deepEqual(cv.skills, [{ group: "", items: "Python" }, { group: "Cloud", items: "AWS, Azure" }]);
});

test("bad files are refused with a reason", () => {
  const code = (fn) => {
    try {
      fn();
    } catch (e) {
      assert.ok(e instanceof ImportError);
      return e.code;
    }
    return "no error";
  };
  assert.equal(code(() => parseImport("{nope")), "badJson");
  assert.equal(code(() => parseImport('{"hello": 1}')), "notResume");
  assert.equal(code(() => parseImport("[]")), "notResume");
  assert.equal(code(() => parseImport(null)), "tooLarge");
  assert.equal(code(() => parseImport(`{"basics":{"summary":"${"x".repeat(MAX_IMPORT_BYTES)}"}}`)), "tooLarge");
  assert.equal(parseImport('\uFEFF{"basics":{"name":"BOM Example"}}').basics.name, "BOM Example");
});

test("the store saves, loads and clears only its own keys", () => {
  const storage = memoryStorage({ other: "keep" });
  const store = createStore(storage, "ar");
  const state = store.load();
  assert.equal(state.uiLang, "ar");
  const cv = currentCv(state);
  cv.basics.name = "Lina Haddad";
  assert.equal(store.save(state), true);
  const again = createStore(storage).load();
  assert.equal(again.cvs[0].basics.name, "Lina Haddad");
  assert.equal(again.currentId, cv.id);
  store.clear();
  assert.deepEqual([...storage.data.keys()], ["other"]);
});

test("after Delete all, an empty CV is not written back until it has content", () => {
  const storage = memoryStorage();
  const store = createStore(storage, "en");
  const state = store.load();
  const cv = currentCv(state);
  cv.basics.name = "Lina Haddad";
  store.save(state);
  store.clear();
  const fresh = store.load();
  currentCv(fresh);
  fresh.uiLang = "ar"; // the language button, New CV, Add and the check boxes all save
  assert.equal(store.save(fresh), true);
  assert.equal(storage.getItem(STORAGE_KEY), null);
  currentCv(fresh).basics.name = "Omar Karim";
  assert.equal(store.save(fresh), true);
  assert.equal(createStore(storage).load().cvs[0].basics.name, "Omar Karim");
  // Saved data that the person empties by hand is still written, so the old text does not come back.
  currentCv(fresh).basics.name = "";
  store.save(fresh);
  assert.equal(createStore(storage).load().cvs[0].basics.name, "");
});

test("unreadable saved data is set aside, not thrown away", () => {
  const storage = memoryStorage({ [STORAGE_KEY]: "{broken" });
  const store = createStore(storage);
  assert.deepEqual(store.load().cvs, []);
  assert.equal(store.hadUnreadable, true);
  assert.equal(storage.getItem(`${STORAGE_KEY}-unreadable`), "{broken");
});

test("a full or blocked storage reports failure instead of throwing", () => {
  const storage = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("full"); }, removeItem: () => {} };
  const store = createStore(storage);
  const state = store.load();
  assert.equal(store.save(state), false);
});

test("stored state is cleaned: duplicate ids dropped, unknown current id replaced", () => {
  const state = cleanState({ uiLang: "xx", currentId: "nope", cvs: [{ id: "a" }, { id: "a" }, { id: "b" }] });
  assert.equal(state.uiLang, "en");
  assert.deepEqual(state.cvs.map((c) => c.id), ["a", "b"]);
  assert.equal(state.currentId, "a");
});

test("the export drops links that are not web, mail or phone addresses", () => {
  const imported = parseImport(JSON.stringify({
    basics: { name: "Sami", url: "javascript:alert(1)", profiles: [{ url: "data:text/html,x" }, { url: "github.com/example" }] },
    projects: [{ name: "P", url: "javascript:alert(2)" }],
  }));
  const out = JSON.stringify(toJsonResume(imported));
  assert.doesNotMatch(out, /javascript:|data:/);
  assert.match(out, /github\.com\/example/);
});
