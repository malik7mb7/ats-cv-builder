// Shared test data and a tiny stand-in for the DOM. All people in the examples are made up.

import { readFileSync } from "node:fs";
import { parseImport } from "../app/jsonresume.js";

export function example(lang) {
  const text = readFileSync(new URL(`../examples/lina-haddad-${lang}.json`, import.meta.url), "utf8");
  return { ...parseImport(text), id: `cv-example-${lang}` };
}

export function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

class Node {
  constructor(tag, text) {
    this.tag = tag;
    this.text = text;
    this.children = [];
    this.attributes = {};
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  addEventListener() {}
  appendChild(child) { this.children.push(child); return child; }
  get textContent() { return this.tag === "#text" ? this.text : this.children.map((c) => c.textContent).join(""); }
  all(tag) { return [...(this.tag === tag ? [this] : []), ...this.children.flatMap((c) => c.all(tag))]; }
}

export const fakeDom = {
  createElement: (tag) => new Node(tag),
  createTextNode: (text) => new Node("#text", text),
};

/** Read a stored (uncompressed) ZIP: [{ name, bytes }]. Checks each file's CRC. */
export function readZip(bytes, crc32) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const files = [];
  let offset = 0;
  const decoder = new TextDecoder();
  while (view.getUint32(offset, true) === 0x04034b50) {
    const method = view.getUint16(offset + 8, true);
    const crc = view.getUint32(offset + 14, true);
    const size = view.getUint32(offset + 18, true);
    const nameLength = view.getUint16(offset + 26, true);
    const extra = view.getUint16(offset + 28, true);
    const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + nameLength));
    const start = offset + 30 + nameLength + extra;
    const data = bytes.subarray(start, start + size);
    if (method !== 0) throw new Error(`compressed entry ${name}`);
    if (crc32(data) !== crc) throw new Error(`bad CRC for ${name}`);
    files.push({ name, bytes: data, text: decoder.decode(data) });
    offset = start + size;
  }
  if (view.getUint32(offset, true) !== 0x02014b50) throw new Error("no central directory");
  return files;
}

/** True when every tag in an XML string is closed in order (no parser in Node.js core). */
export function wellFormed(xml) {
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, "");
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>|<|>/g)) {
    if (m[0] === "<" || m[0] === ">") return false; // a bare bracket outside a tag
    const [, close, name, , selfClose] = m;
    if (selfClose) continue;
    if (close) {
      if (stack.pop() !== name) return false;
    } else stack.push(name);
  }
  return stack.length === 0;
}
