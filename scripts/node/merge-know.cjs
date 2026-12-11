#!/usr/bin/env node
// 把知识点讲解 JSON 合并进 html 的 know-extra 数据块：node tools/merge-know.cjs <jsonFile>
const fs = require("fs");
const path = require("path");
const FILE = path.join(__dirname, "..", "人工智能训练师三级刷题系统-2026广东.html");
const input = process.argv[2];
if (!input) { console.error("用法: node tools/merge-know.cjs <jsonFile>"); process.exit(1); }
const add = JSON.parse(fs.readFileSync(input, "utf8"));
let html = fs.readFileSync(FILE, "utf8");
const RE = /(<script type="application\/json" id="know-extra">)([\s\S]*?)(<\/script>)/;
const m = RE.exec(html);
if (!m) { console.error("找不到 know-extra 数据块"); process.exit(1); }
let cur = {};
try { cur = JSON.parse(m[2]) || {}; } catch (e) { console.error("现有 know-extra 解析失败:", e.message); process.exit(1); }
let added = 0, replaced = 0;
for (const k of Object.keys(add)) {
  if (Object.prototype.hasOwnProperty.call(cur, k)) replaced++; else added++;
  cur[k] = add[k];
}
const body = JSON.stringify(cur);
html = html.replace(RE, (all, a, b, c) => a + body + c);
fs.writeFileSync(FILE, html, "utf8");
console.log("merged: input=" + Object.keys(add).length + " new=" + added + " replaced=" + replaced + " total=" + Object.keys(cur).length + " jsonBytes=" + body.length);