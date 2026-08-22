#!/usr/bin/env node
/* Inlines src/engine.js into src/page.html so the published artifact is
 * self-contained and ships the exact engine that verify.js exercises. */
const fs = require("fs");
const path = require("path");

const root = __dirname;
const engine = fs.readFileSync(path.join(root, "src/engine.js"), "utf8");
const page = fs.readFileSync(path.join(root, "src/page.html"), "utf8");

const MARK = "/*__ENGINE__*/";
if (!page.includes(MARK)) {
  console.error("build: marker " + MARK + " not found in src/page.html");
  process.exit(1);
}

const out = page.replace(MARK, engine);
if (out.includes(MARK)) {
  console.error("build: marker still present after replace");
  process.exit(1);
}

const dest = path.join(root, "dist/checklist.html");
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(dest, out);

const kb = (Buffer.byteLength(out) / 1024).toFixed(1);
console.log(`build: dist/checklist.html  ${kb} KB  (engine ${(Buffer.byteLength(engine)/1024).toFixed(1)} KB inlined)`);
