// Saved CVs in this browser's localStorage. Nothing is sent anywhere.
// What is read back goes through cleanCv(); a damaged entry is kept aside, not lost.

import { cleanCv, defaultCv, isEmptyCv, LIMITS } from "./model.js";

export const STORAGE_KEY = "ats-cv-builder";
const BROKEN_KEY = `${STORAGE_KEY}-unreadable`;

export function emptyState(uiLang = "en") {
  return { version: 1, uiLang: uiLang === "ar" ? "ar" : "en", currentId: "", cvs: [] };
}

/** A clean state from any value. */
export function cleanState(value) {
  const v = typeof value === "object" && value !== null ? value : {};
  const state = emptyState(v.uiLang);
  const seen = new Set();
  for (const item of (Array.isArray(v.cvs) ? v.cvs : []).slice(0, LIMITS.cvs)) {
    const cv = cleanCv(item);
    if (seen.has(cv.id)) continue;
    seen.add(cv.id);
    state.cvs.push(cv);
  }
  state.currentId = state.cvs.some((c) => c.id === v.currentId) ? v.currentId : state.cvs[0]?.id ?? "";
  return state;
}

export function createStore(storage, uiLang = "en") {
  let unreadable = false;
  function load() {
    let raw = null;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      return emptyState(uiLang);
    }
    if (raw === null) return emptyState(uiLang);
    try {
      return cleanState(JSON.parse(raw));
    } catch {
      // Keep the unreadable text so it can still be recovered by hand, then start fresh.
      unreadable = true;
      try {
        storage.setItem(BROKEN_KEY, raw);
      } catch {}
      return emptyState(uiLang);
    }
  }
  return {
    load,
    get hadUnreadable() {
      return unreadable;
    },
    /** Returns false when the browser refused (storage full or blocked). */
    save(state) {
      try {
        const clean = cleanState(state);
        // Nothing is stored (first visit, or after "Delete all") and every CV is still empty:
        // there is nothing to keep, so nothing is written.
        if (clean.cvs.every(isEmptyCv) && storage.getItem(STORAGE_KEY) === null) return true;
        storage.setItem(STORAGE_KEY, JSON.stringify(clean));
        return true;
      } catch {
        return false;
      }
    },
    /** Removes everything this app stored in this browser. */
    clear() {
      try {
        storage.removeItem(STORAGE_KEY);
        storage.removeItem(BROKEN_KEY);
      } catch {}
    },
  };
}

/** The CV being edited, creating a first one when there is none. */
export function currentCv(state) {
  let cv = state.cvs.find((c) => c.id === state.currentId);
  if (!cv) {
    cv = defaultCv(state.uiLang);
    state.cvs.push(cv);
    state.currentId = cv.id;
  }
  return cv;
}
