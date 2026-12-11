import { test } from "node:test";
import assert from "node:assert/strict";
import { docxBytes, docxFiles, documentXml } from "../app/docx.js";
import { crc32 } from "../app/zip.js";
import { example, readZip, wellFormed } from "./helpers.mjs";

const textOf = (xml) => [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
const paragraphs = (xml) => [...xml.matchAll(/<w:p>(.*?)<\/w:p>/g)].map((m) => m[1]);

test("the .docx is a valid package: every part present, CRCs right, XML well formed", () => {
  const files = readZip(docxBytes(example("en")), crc32);
  assert.deepEqual(files.map((f) => f.name), [
    "[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml",
    "word/numbering.xml", "word/_rels/document.xml.rels", "docProps/core.xml",
  ]);
  for (const f of files) assert.ok(wellFormed(f.text), f.name);
});

test("the same CV gives the same bytes, and a normal CV stays small", () => {
  const a = docxBytes(example("ar"));
  assert.deepEqual(a, docxBytes(example("ar")));
  assert.ok(a.length < 100_000, `${a.length} bytes`);
});

test("Word gets built-in heading styles and real bullet lists", () => {
  const xml = documentXml(example("en"));
  assert.equal((xml.match(/w:pStyle w:val="Title"/g) ?? []).length, 1);
  assert.equal((xml.match(/w:pStyle w:val="Heading1"/g) ?? []).length, 6);
  assert.equal((xml.match(/<w:numId w:val="1"\/>/g) ?? []).length, 6);
  const styles = docxFiles(example("en")).find((f) => f.name === "word/styles.xml").text;
  assert.match(styles, /<w:name w:val="heading 1"\/>/);
  assert.doesNotMatch(xml, /<w:tbl|<w:drawing|<w:pict|<w:txbx|<w:hdr|<w:ftr|w:spacing w:val/);
});

test("Arabic paragraphs and the section are right to left; e-mail and phone runs are not", () => {
  const xml = documentXml(example("ar"));
  const paras = paragraphs(xml);
  // A line holding only an e-mail address, phone number or link is left to right, aligned right,
  // so "+962 ..." keeps its order in readers without Word's right-to-left rules.
  const ltrOnly = (p) => !/\p{Script=Arabic}/u.test(p.replace(/<[^>]+>/g, ""));
  for (const p of paras) {
    if (ltrOnly(p)) {
      assert.doesNotMatch(p, /<w:bidi\/>|<w:rtl\/>/);
      assert.match(p, /<w:jc w:val="right"\/>/);
    } else assert.match(p, /<w:bidi\/>/);
  }
  const phone = paras.find((p) => p.includes("+962"));
  assert.ok(phone && ltrOnly(phone));
  assert.match(xml, /<w:sectPr>.*<w:bidi\/><\/w:sectPr>/);
  const emailRun = xml.match(/<w:r>(?:(?!<\/w:r>).)*lina\.haddad@example\.com(?:(?!<\/w:r>).)*<\/w:r>/)[0];
  assert.doesNotMatch(emailRun, /<w:rtl\/>/);
  const nameRun = xml.match(/<w:r>(?:(?!<\/w:r>).)*لينا حداد(?:(?!<\/w:r>).)*<\/w:r>/)[0];
  assert.match(nameRun, /<w:rtl\/>/);
});

test("English paragraphs carry no right-to-left marks", () => {
  const xml = documentXml(example("en"));
  assert.doesNotMatch(xml, /<w:bidi\/>|<w:rtl\/>/);
});

test("the text in the Word file is the text of the CV, in the same order", () => {
  const xml = documentXml(example("ar"));
  const text = textOf(xml);
  const order = ["لينا حداد", "lina.haddad@example.com", "الملخص المهني", "الخبرات العملية", "شركة المثال التجارية", "دائرة الضريبة", "المؤهلات العلمية", "المهارات", "اللغات"];
  let last = -1;
  for (const piece of order) {
    const at = text.indexOf(piece);
    assert.ok(at > last, piece);
    last = at;
  }
});

test("special characters are escaped; line breaks in the summary become breaks", () => {
  const cv = example("en");
  cv.basics.name = 'R&D <Lead> "Q"';
  cv.basics.summary = "Line one\nLine two";
  const xml = documentXml(cv);
  assert.ok(wellFormed(xml));
  assert.match(xml, /R&amp;D &lt;Lead&gt; &quot;Q&quot;/);
  assert.match(xml, /Line one<\/w:t><w:br\/><w:t xml:space="preserve">Line two/);
});

test("the file's properties hold only the title and language", () => {
  const core = docxFiles(example("en")).find((f) => f.name === "docProps/core.xml").text;
  assert.match(core, /<dc:title>Lina Haddad - CV<\/dc:title>/);
  assert.doesNotMatch(core, /creator|lastModifiedBy|created|modified/);
});

test("noncharacters never reach the Word file", () => {
  const files = docxFiles({ lang: "en", basics: { name: "Omar\uFFFFKarim\uFFFE", email: "o@example.com" }, work: [{ title: "Clerk\uFDD0", org: "Acme" }] });
  for (const f of files.filter((x) => x.name.endsWith(".xml"))) {
    assert.doesNotMatch(f.text, /[\uFFFE\uFFFF\uFDD0-\uFDEF]/u, f.name);
    assert.ok(wellFormed(f.text), f.name);
  }
});

test("heading styles carry outline levels for the navigation pane and PDF bookmarks", () => {
  const styles = docxFiles(example("en")).find((f) => f.name === "word/styles.xml").text;
  assert.match(styles, /w:styleId="Heading1">.*?<w:outlineLvl w:val="0"\/>/);
  assert.match(styles, /w:styleId="Heading2">.*?<w:outlineLvl w:val="1"\/>/);
});
