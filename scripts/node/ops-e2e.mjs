// 实操训练系统端到端断言：node tools/ops-e2e.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const NODE = process.execPath && /node\.exe$/i.test(process.execPath) ? process.execPath : 'C:/Program Files/nodejs/node.exe';
const html = path.join(root, '人工智能训练师三级实操训练系统-2026广东.html');
const shot = path.join(root, 'preview', 'ui-ops-e2e.png');
const assert = path.join(here, 'ops-assert.js');

if (!fs.existsSync(html)) { console.log('缺少目标文件：' + html); process.exitCode = 2; }
else {
  fs.mkdirSync(path.dirname(shot), { recursive: true });
  const r = spawnSync(NODE, [path.join(here, 'cdp_act.mjs'), html, '?v=e2e', shot, '1240', '900', '1600', assert], { encoding: 'utf8', timeout: 180000 });
  const txt = shot + '.txt';
  let out = { ok: [], fail: [], err: 'no result' };
  if (fs.existsSync(txt)) { try { out = JSON.parse(fs.readFileSync(txt, 'utf8')); } catch (e) { out.err = 'bad json: ' + e.message; } }
  const ok = out.ok || [], fail = out.fail || [];
  console.log('OK ' + ok.length + ' / FAIL ' + fail.length + (out.stage ? ' · stage=' + out.stage : ''));
  fail.forEach((x) => console.log('  FAIL ' + x));
  if (out.err) console.log('  ERR ' + out.err);
  if (!ok.length && !fail.length) { console.log((r.stdout || '').slice(0, 500)); }
  process.exitCode = fail.length ? 1 : 0;
}
