// The CV page (for the screen and for "Save as PDF") and the plain text file.
// Both are made from cvBlocks(), in the same order.

import { cleanCv } from "./model.js";
import { cvBlocks, SEP } from "./layout.js";
import { h } from "./dom.js";

const partsText = (parts, sep) => parts.map((p) => p.text).join(sep);

/** Plain text, for pasting into application forms. No direction marks are added. */
export function cvText(input) {
  const cv = cleanCv(input);
  const sep = SEP[cv.lang].field;
  const lines = [];
  for (const block of cvBlocks(cv)) {
    switch (block.type) {
      case "name":
      case "headline":
      case "line":
        lines.push(block.text);
        break;
      case "contact":
      case "details":
        lines.push(partsText(block.parts, sep));
        break;
      case "heading":
        lines.push("", block.text.toLocaleUpperCase(cv.lang), "");
        break;
      case "paragraph":
        lines.push(...block.text.split("\n"));
        break;
      case "entry":
        if (lines.at(-1) !== "") lines.push("");
        if (block.title) lines.push(block.title);
        if (block.parts.length) lines.push(partsText(block.parts, sep));
        break;
      case "bullet":
        lines.push(`- ${block.text}`);
        break;
    }
  }
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

// Parts in one line. Left-to-right parts get dir="ltr", which isolates them (HTML spec),
// so an e-mail address keeps its order inside an Arabic line.
function partsNodes(doc, parts, sep) {
  const out = [];
  parts.forEach((p, i) => {
    if (i) out.push(sep);
    out.push(p.ltr ? h(doc, "span", { dir: "ltr" }, p.text) : p.text);
  });
  return out;
}

/** The CV as one <article>: one column, real headings and lists, no tables or pictures. */
export function cvPage(doc, input) {
  const cv = cleanCv(input);
  const sep = SEP[cv.lang].field;
  const article = h(doc, "article", { class: "cv", lang: cv.lang, dir: cv.lang === "ar" ? "rtl" : "ltr" });
  let section = null;
  let list = null;
  let entry = null;
  const target = () => entry ?? section ?? article;
  for (const block of cvBlocks(cv)) {
    if (block.type !== "bullet") list = null;
    switch (block.type) {
      case "name":
        article.appendChild(h(doc, "h1", {}, block.text));
        break;
      case "headline":
        article.appendChild(h(doc, "p", { class: "headline" }, block.text));
        break;
      case "contact":
      case "details":
        article.appendChild(h(doc, "p", { class: block.type }, partsNodes(doc, block.parts, sep)));
        break;
      case "heading":
        entry = null;
        section = article.appendChild(h(doc, "section", {}, h(doc, "h2", {}, block.text)));
        break;
      case "paragraph":
        target().appendChild(h(doc, "p", { class: "summary" }, block.text));
        break;
      case "line":
        target().appendChild(h(doc, "p", { class: "line" }, block.text));
        break;
      case "entry":
        entry = (section ?? article).appendChild(
          h(doc, "div", { class: "entry" },
            block.title ? h(doc, "h3", {}, block.title) : null,
            block.parts.length ? h(doc, "p", { class: "meta" }, partsNodes(doc, block.parts, sep)) : null),
        );
        break;
      case "bullet":
        list ??= target().appendChild(h(doc, "ul"));
        list.appendChild(h(doc, "li", {}, block.text));
        break;
    }
  }
  return article;
}
