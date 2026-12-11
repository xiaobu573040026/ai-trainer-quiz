#!/usr/bin/env node
// 把 ops-build/ 的分片合并成单文件实操系统；数据来自 src-evidence-ops/{ops-bank,ops-mock,learn}.json
// 用法：node scripts/node/build-ops.mjs（在仓库根或用绝对路径调用均可，产物写在仓库根）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const B = (f) => fs.readFileSync(path.join(root, 'ops-build', f), 'utf8');
const strip = (s) => s.replace(/^\s*<script>\s*/, '').replace(/\s*<\/script>\s*$/, '');

const head = B('1-head.html');
const body = B('2-body.html');
let js = [ '3-app-a.js.html', '4-app-b.js.html', '5-app-c.js.html' ].map((f) => strip(B(f))).join('\n');

// strict mode 下未声明赋值会抛 ReferenceError
js = js.replace('var rub = {}; s = 0;', 'var rub = {}, s = 0;');
// 启动异常不要白屏
js = js.replace("(function(){", "(function(){").replace("'use strict';", "'use strict';\ntry{");
js = js.replace(/\}\)\(\);\s*$/, "}catch(e){window.__bootErr=String((e&&e.stack)||e);document.documentElement.setAttribute('data-boot-error','1');}\n})();");

const bank = JSON.parse(fs.readFileSync(path.join(root, 'src-evidence-ops/ops-bank.json'), 'utf8'));
const mock = JSON.parse(fs.readFileSync(path.join(root, 'src-evidence-ops/ops-mock.json'), 'utf8'));
const learn = JSON.parse(fs.readFileSync(path.join(root, 'src-evidence-ops/learn.json'), 'utf8'));
const data = JSON.stringify({ bank: bank, mock: { items: mock } });
const learnData = JSON.stringify(learn);

const out = [head, body,
  '<script type="application/json" id="ops-data">' + data + '</script>',
  '<script type="application/json" id="learn-data">' + learnData + '</script>',
  '<script>', js, '</script>', '</body>', '</html>', ''].join('\n');

// 合并类脚本必须断言产物含已知标志串（曾因漏调 B() 把主脚本写成文件名列表而无人察觉）
const must = ['var MODS', 'window.__opsApi', 'function hlCode', 'id="learn-data"', 'id="view-learn"'];
const missing = must.filter((m) => !out.includes(m));
if (missing.length) { console.error('BUILD FAILED, missing:', missing.join(', ')); process.exit(1); }

const target = path.join(root, '人工智能训练师三级实操训练系统-2026广东.html');
fs.writeFileSync(target, out, 'utf8');
console.log('built', target);
console.log('bytes', fs.statSync(target).size, 'chars', out.length, 'js', js.length, 'data', data.length, 'learn', learnData.length);
