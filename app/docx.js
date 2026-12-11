// The CV as a Word file (.docx, Office Open XML), made from cvBlocks() in the page.
// Built-in Title, Heading 1, Heading 2 and List Bullet styles; real bullet numbering;
// right-to-left paragraphs and sections for Arabic. No tables, text boxes, headers or footers.

import { cleanCv } from "./model.js";
import { cvBlocks, documentTitle, SEP } from "./layout.js";
import { zipParts } from "./zip.js";

// Characters XML 1.0 does not allow are removed (they are already cleaned out of the CV;
// this keeps the file valid whatever reaches it), then the five special characters are escaped.
const NOT_XML = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
const escape = (s) =>
  String(s)
    .replace(NOT_XML, "")
    .replace(/\p{Noncharacter_Code_Point}/gu, "")
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

const FONT = "Arial"; // has Arabic letters on Windows and macOS; Word substitutes elsewhere

// One run of text. Arabic runs are marked right to left; e-mail, phone and links are not.
function run(text, { rtl, bold = false }) {
  const props = [bold ? "<w:b/><w:bCs/>" : "", rtl ? "<w:rtl/>" : ""].join("");
  // Line breaks inside a summary become <w:br/>.
  const pieces = String(text).split("\n").map((t) => `<w:t xml:space="preserve">${escape(t)}</w:t>`);
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${pieces.join("<w:br/>")}</w:r>`;
}

function paragraph(runs, { style = "", rtl, list = false, keepNext = false, right = false }) {
  const props = [
    style ? `<w:pStyle w:val="${style}"/>` : "",
    keepNext ? "<w:keepNext/>" : "",
    list ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : "",
    rtl ? "<w:bidi/>" : "",
    right ? '<w:jc w:val="right"/>' : "",
  ].join("");
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${runs.join("")}</w:p>`;
}

function partsRuns(parts, sep, rtl) {
  const out = [];
  parts.forEach((p, i) => {
    if (i) out.push(run(sep, { rtl }));
    out.push(run(p.text, { rtl: rtl && !p.ltr }));
  });
  return out;
}

/** word/document.xml for the CV. */
export function documentXml(input) {
  const cv = cleanCv(input);
  const rtl = cv.lang === "ar";
  const sep = SEP[cv.lang].field;
  const body = [];
  for (const block of cvBlocks(cv)) {
    switch (block.type) {
      case "name":
        body.push(paragraph([run(block.text, { rtl })], { style: "Title", rtl }));
        break;
      case "headline":
        body.push(paragraph([run(block.text, { rtl })], { style: "Subtitle", rtl }));
        break;
      case "contact":
      case "details":
        // In an Arabic CV, a line holding only an e-mail address, phone number or link is a
        // left-to-right paragraph aligned right. Then "+962 ..." keeps its order in every
        // reader, not only in those that apply Word's right-to-left rules.
        if (rtl && block.parts.every((p) => p.ltr)) body.push(paragraph(partsRuns(block.parts, sep, false), { right: true }));
        else body.push(paragraph(partsRuns(block.parts, sep, rtl), { rtl }));
        break;
      case "heading":
        body.push(paragraph([run(block.text, { rtl })], { style: "Heading1", rtl, keepNext: true }));
        break;
      case "paragraph":
      case "line":
        body.push(paragraph([run(block.text, { rtl })], { rtl }));
        break;
      case "entry":
        if (block.title) body.push(paragraph([run(block.title, { rtl })], { style: "Heading2", rtl, keepNext: true }));
        if (block.parts.length) body.push(paragraph(partsRuns(block.parts, sep, rtl), { style: "EntryMeta", rtl, keepNext: true }));
        break;
      case "bullet":
        body.push(paragraph([run(block.text, { rtl })], { style: "ListBullet", rtl, list: true }));
        break;
    }
  }
  // A4, 18 mm margins. The section is right to left for Arabic.
  const section =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="567" w:footer="567" w:gutter="0"/>' +
    `${rtl ? "<w:bidi/>" : ""}</w:sectPr>`;
  return `${XML}<w:document ${W} ${R}><w:body>${body.join("")}${section}</w:body></w:document>`;
}

/** word/styles.xml. Sizes are in half points. */
export function stylesXml() {
  const runFont = `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:eastAsia="${FONT}" w:cs="${FONT}"/>`;
  // outline: the heading level for Word's navigation pane, table of contents and PDF bookmarks.
  const style = (id, name, { size, bold = false, before = 0, after = 60, color = "", basedOn = "Normal", next = "Normal", outline = -1 }) =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="${basedOn}"/><w:next w:val="${next}"/><w:qFormat/>` +
    `<w:pPr><w:spacing w:before="${before}" w:after="${after}"/>${outline >= 0 ? `<w:outlineLvl w:val="${outline}"/>` : ""}</w:pPr>` +
    `<w:rPr>${bold ? "<w:b/><w:bCs/>" : ""}${color ? `<w:color w:val="${color}"/>` : ""}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr></w:style>`;
  return (
    `${XML}<w:styles ${W}>` +
    `<w:docDefaults><w:rPrDefault><w:rPr>${runFont}<w:sz w:val="21"/><w:szCs w:val="23"/>` +
    // Latin text is English, right-to-left text is Arabic; spelling tools follow these.
    '<w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
    '<w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    style("Title", "Title", { size: 36, bold: true, after: 40 }) +
    style("Subtitle", "Subtitle", { size: 24, after: 80, color: "333333" }) +
    style("Heading1", "heading 1", { size: 26, bold: true, before: 240, after: 80, outline: 0 }) +
    style("Heading2", "heading 2", { size: 22, bold: true, before: 120, after: 0, basedOn: "Normal", outline: 1 }) +
    style("EntryMeta", "Entry details", { size: 20, after: 40, color: "333333" }) +
    style("ListBullet", "List Bullet", { size: 21, after: 20 }) +
    "</w:styles>"
  );
}

/** word/numbering.xml: one bullet list. */
export function numberingXml() {
  return (
    `${XML}<w:numbering ${W}>` +
    '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>' +
    '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/>' +
    `<w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/></w:rPr></w:lvl>` +
    '</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'
  );
}

const CONTENT_TYPES =
  `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
  '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
  '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
  '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
  "</Types>";

const ROOT_RELS =
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
  "</Relationships>";

const DOCUMENT_RELS =
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
  '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' +
  "</Relationships>";

// Only the title. No author, company or dates: the file carries nothing the person did not see.
function coreXml(title, lang) {
  return (
    `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ` +
    'xmlns:dc="http://purl.org/dc/elements/1.1/">' +
    `<dc:title>${escape(title)}</dc:title><dc:language>${lang}</dc:language></cp:coreProperties>`
  );
}

/** The files inside the .docx, as text. */
export function docxFiles(input) {
  const cv = cleanCv(input);
  return [
    { name: "[Content_Types].xml", text: CONTENT_TYPES },
    { name: "_rels/.rels", text: ROOT_RELS },
    { name: "word/document.xml", text: documentXml(cv) },
    { name: "word/styles.xml", text: stylesXml() },
    { name: "word/numbering.xml", text: numberingXml() },
    { name: "word/_rels/document.xml.rels", text: DOCUMENT_RELS },
    { name: "docProps/core.xml", text: coreXml(documentTitle(cv), cv.lang) },
  ];
}

/** The .docx file as bytes. A fixed date keeps the file the same for the same CV. */
export function docxBytes(input, date = new Date(2026, 0, 1)) {
  const encoder = new TextEncoder();
  const files = docxFiles(input).map((f) => ({ name: f.name, bytes: encoder.encode(f.text) }));
  const parts = zipParts(files, date);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
