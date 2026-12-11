#!/usr/bin/env node
// 校验知识点讲解 JSON：node tools/check-know.cjs <jsonFile>
const fs = require("fs");
const j = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
let p = 0;
const bad = [];
for (const k in j) {
  const v = j[k] || {};
  if (typeof v.what !== 'string' || (v.what.match(/[\u4e00-\u9fa5]/g) || []).length < 25) { p++; bad.push(k + ': what 缺失或太短'); }
  if (!Array.isArray(v.ex) || v.ex.length < 2 || v.ex.length > 4) { p++; bad.push(k + ": ex 需 2~4 条"); }
  else v.ex.forEach((s, i) => { const n = (String(s).match(/[\u4e00-\u9fa5]/g) || []).length; if (n < 35 || n > 110) bad.push(k + ".ex[" + i + "] 字数 " + n); });
  if (!Array.isArray(v.use) || v.use.length < 2 || v.use.length > 5) { p++; bad.push(k + ": use 需 2~5 条"); }
  else v.use.forEach((s, i) => { const n = (String(s).match(/[\u4e00-\u9fa5]/g) || []).length; if (n < 15 || n > 70) bad.push(k + ".use[" + i + "] 字数 " + n); });
  if (typeof v.trap !== "string" || (v.trap.match(/[\u4e00-\u9fa5]/g) || []).length < 30) { p++; bad.push(k + ": trap 太短或缺失"); }
}
console.log("entries=" + Object.keys(j).length + " problems=" + bad.length);
bad.slice(0, 30).forEach(b => console.log("  " + b));