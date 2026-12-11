import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const htmlPath = path.join(root, '人工智能训练师三级刷题系统-2026广东.html');
const src = process.argv[2];
if(!src){ console.error('usage: node tools/merge-explain.mjs <json>'); process.exit(2); }
const add = JSON.parse(fs.readFileSync(src, 'utf8'));
let s = fs.readFileSync(htmlPath, 'utf8');
const open = '<script type="application/json" id="explain-v2">';
const i = s.indexOf(open);
if(i < 0){ console.error('explain-v2 block not found'); process.exit(3); }
const st = i + open.length;
const en = s.indexOf('</script>', st);
let cur = {};
try{ cur = JSON.parse(s.slice(st, en) || '{}'); }catch(e){ cur = {}; }
let added = 0, replaced = 0, dropped = 0;
for(const k of Object.keys(add)){
  const inc = add[k] || {};
  const prev = cur[k] || {};
  if(cur[k]) replaced++; else added++;
  // 字段级合并：只覆盖本次给出的字段，未给出的沿用旧值（早期整体覆盖会把这些题的解析清空）
  const next = { e: (inc.e !== undefined && inc.e !== null && String(inc.e).length) ? inc.e : prev.e };
  const w = (inc.w || prev.w) ? Object.assign({}, prev.w || {}, inc.w || {}) : null;
  if(w && Object.keys(w).length) next.w = w;
  if(!next.e){ dropped++; }
  cur[k] = next;
}
const body = JSON.stringify(cur);
s = s.slice(0, st) + body + s.slice(en);
fs.writeFileSync(htmlPath, s);
console.log('merged: input=' + Object.keys(add).length + ' new=' + added + ' replaced=' + replaced + ' total=' + Object.keys(cur).length + ' jsonBytes=' + body.length);
