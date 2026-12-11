#!/usr/bin/env node
/* 静态校验：读 html 里的 app-data 与 explain-v2，检查每个题库源的解析覆盖与质量。
   不需要浏览器。用法：node tools/check-explain-bank.mjs [htmlPath] */
import fs from 'node:fs';
import path from 'node:path';

const html = process.argv[2] || '人工智能训练师三级刷题系统-2026广东.html';
const file = path.resolve(html);
const s = fs.readFileSync(file, 'utf8');

function block(id) {
  const i0 = s.indexOf('id="' + id + '"');
  if (i0 < 0) throw new Error('missing block ' + id);
  const i1 = s.indexOf('>', i0) + 1;
  const i2 = s.indexOf('</script>', i1);
  return JSON.parse(s.slice(i1, i2));
}
const DATA = block('app-data');
const EX = block('explain-v2');
const KNOW = block('know-extra');

/* 模板残留 / 复述痕迹：只对这些短语报警，不把「本题」当中文病句（原文优质解析里是正常说法） */
const TEMPLATE = ['解析原文写了这一条', '非本题考点', '机构题库没写理由', '（略）', '解析略', '同上略'];
let bad = 0;

for (const src of ['main', 'org']) {
  const bank = DATA[src].bank;
  const anchors = DATA[src].anchor.map || {};
  let empty = 0, short = 0, tpl = 0, wMiss = 0, patched = 0, missingAnchor = 0;
  const samples = [];
  for (const q of bank) {
    if (EX[q.id] && EX[q.id].e) patched++;
    const e = String((EX[q.id] && EX[q.id].e) || q.e || '');
    if (!e) { empty++; samples.push(q.id + ':empty'); }
    else if (e.length < 60) { short++; samples.push(q.id + ':short=' + e.length); }
    for (const t of TEMPLATE) if (e.indexOf(t) >= 0) { tpl++; samples.push(q.id + ':tpl=' + t); break; }
    if (q.op && Object.keys(q.op).length) {
      const ks = Object.keys(q.op);
      const pw = (EX[q.id] && EX[q.id].w) || {};
      /* 必须叠加 explain-v2 的 w：只读原始 q.op[k].why 会把「已改写但原文是占位」的题误报成缺口 */
      const cov = ks.filter((k) => String(pw[k] || (q.op[k] && q.op[k].why) || '').length >= 8).length;
      if (cov < ks.length) { wMiss++; samples.push(q.id + ':w=' + cov + '/' + ks.length); }
    }
    const aid = q.a_id || q.m || '未归类';
    if (!anchors[aid]) { missingAnchor++; samples.push(q.id + ':noAnchor=' + aid); }
  }
  const anchorN = Object.keys(anchors).length;
  const knowN = Object.keys(anchors).filter((a) => KNOW[a] && KNOW[a].what).length;
  console.log('[' + src + '] 题量=' + bank.length + ' 已改写=' + patched + ' 空解析=' + empty + ' 短解析=' + short +
    ' 模板残留=' + tpl + ' 选项说明缺口=' + wMiss + ' 无锚点=' + missingAnchor +
    ' | 知识点=' + anchorN + ' 讲解=' + knowN);
  if (samples.length) console.log('  样本: ' + samples.slice(0, 6).join(', '));
  /* 选项级说明缺口（w）不算失败：部分题原库只给正确项判据，主体解析 q.e 已全覆盖 */
  if (wMiss) console.log('  提示: ' + wMiss + ' 道题的选项说明不全（主体解析正常，页面对缺说明的选项显示判据占位）');
  bad += empty + short + tpl + missingAnchor;
}
const odd = Object.keys(KNOW).filter((k) => {
  const x = KNOW[k] || {};
  return !x.what || !Array.isArray(x.ex) || x.ex.length < 2 || !Array.isArray(x.use) || x.use.length < 2 || !x.trap;
});
console.log('know-extra 条目=' + Object.keys(KNOW).length + ' 字段不全=' + odd.length + (odd.length ? ' ' + odd.slice(0, 5).join(',') : ''));
console.log(bad === 0 && odd.length === 0 ? 'SUMMARY OK' : 'SUMMARY ISSUES ' + (bad + odd.length));
process.exitCode = bad === 0 && odd.length === 0 ? 0 : 1;
