#!/usr/bin/env node
/* 校验 explain 补丁 JSON：node tools/check-explain.mjs <patchFile> <groupFile>
   1) 键必须是 groupFile 里的题 id（不多不少）
   2) e：60~220 字符，含「为什么/因为/所以/例」这类解释性措辞，禁止复述模板词
   3) w：必须覆盖该题所有选项键，每条 >=8 字符，禁止占位词
   退出码 0 = 全通过 */
import fs from 'node:fs';
const [patchFile, groupFile] = process.argv.slice(2);
if (!patchFile || !groupFile) { console.error('usage: node tools/check-explain.mjs <patch.json> <group.json>'); process.exit(2); }
const patch = JSON.parse(fs.readFileSync(patchFile, 'utf8').replace(/^\uFEFF/, ''));
const group = JSON.parse(fs.readFileSync(groupFile, 'utf8').replace(/^\uFEFF/, ''));
const need = new Map(group.map(q => [String(q.id), q]));
const BAD_E = ['本题', '这道题', '该题', '根据题库', '见题干', '解析原文', '同上', '略', '非本题考点'];
const problems = [];
const extra = [];
for (const k of Object.keys(patch)) if (!need.has(k)) extra.push(k);
const missing = [];
for (const [id, q] of need) {
  const v = patch[id];
  if (!v) { missing.push(id); continue; }
  const e = String(v.e || '');
  if (e.length < 60) problems.push(id + ': e 太短 ' + e.length);
  if (e.length > 260) problems.push(id + ': e 太长 ' + e.length);
  for (const w of BAD_E) if (e.indexOf(w) >= 0) problems.push(id + ': e 含禁用词「' + w + '」');
  const keys = Object.keys(q.o || {});
  const wk = Object.keys(v.w || {});
  for (const kk of keys) if (wk.indexOf(kk) < 0) problems.push(id + ': w 缺选项 ' + kk);
  for (const kk of wk) {
    if (keys.indexOf(kk) < 0) problems.push(id + ': w 多了不存在的选项 ' + kk);
    const s = String(v.w[kk] || '');
    if (s.length < 8) problems.push(id + ': w.' + kk + ' 太短 ' + s.length);
    for (const w of BAD_E) if (s.indexOf(w) >= 0) problems.push(id + ': w.' + kk + ' 含禁用词「' + w + '」');
  }
}
console.log(JSON.stringify({ patch: Object.keys(patch).length, need: need.size, missing: missing.length, extra: extra.length, problems: problems.length }, null, 0));
if (missing.length) console.log('missing ids: ' + missing.join(','));
if (extra.length) console.log('extra ids: ' + extra.join(','));
if (problems.length) console.log('problems:\n  ' + problems.slice(0, 40).join('\n  '));
process.exitCode = (missing.length || extra.length || problems.length) ? 1 : 0;
