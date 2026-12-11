import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { writeFileAtomic } from './safe_fs.mjs';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const filePath = process.argv[2];
const qs = process.argv[3] || '';
const outPng = process.argv[4];
const W = +(process.argv[5] || 390);
const H = +(process.argv[6] || 844);
const SHOT_H = +(process.argv[7] || 1500);
const jsFile = process.argv[8] || '';
const SCALE = 2;

const ud = fs.mkdtempSync(path.join(os.tmpdir(), 'cdpa_'));
const proc = spawn(CHROME, ['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir=' + ud,'about:blank'], { stdio: ['ignore','pipe','pipe'] });
let buf = '';
const port = await new Promise((res) => {
  proc.stderr.on('data', (d) => {
    buf += d.toString();
    const m = buf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
    if (m && !res.done) { res.done = true; res(+m[1]); }
  });
  setTimeout(() => { if (!res.done) { res.done = true; res(0); } }, 20000);
});
if (!port) { console.log('NO-PORT'); process.exit(1); }
const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: true });
await send('Page.enable');
const isRemote = /^https?:\/\//i.test(filePath);
const targetUrl = (isRemote ? filePath : pathToFileURL(filePath).href) + qs;
await send('Page.navigate', { url: targetUrl });
if (isRemote) {
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 500));
    const st = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true });
    const v = st.result && st.result.result ? st.result.result.value : '';
    if (v === 'complete') break;
  }
  await new Promise((r) => setTimeout(r, 1500));
} else {
  await new Promise((r) => setTimeout(r, 2800));
}

if (jsFile && fs.existsSync(jsFile)) {
  const expr = fs.readFileSync(jsFile, 'utf8');
  const rr = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  const v = rr.result && rr.result.result ? rr.result.result.value : JSON.stringify(rr.result);
  const sv = typeof v === 'string' ? v : JSON.stringify(v);
  try { writeFileAtomic(outPng + '.txt', sv, 'utf8'); } catch (e) {}
  console.log('ACT ' + sv.slice(0, 400).replace(/[^\x00-\x7F]/g, '?'));
  await new Promise((r) => setTimeout(r, 800));
}

const ev = await send('Runtime.evaluate', {
  expression: "(()=>{var WW=document.documentElement.clientWidth;var out=[];function clipped(el){for(var p=el.parentElement;p&&p!==document.body;p=p.parentElement){var cs=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(cs.overflowX))return true;}return false;}document.querySelectorAll('body *').forEach(function(el){if(clipped(el))return;var r=el.getBoundingClientRect();if(r.right>WW+1)out.push((el.className?String(el.className).slice(0,18):el.tagName)+'|w'+Math.round(r.width)+'|r'+Math.round(r.right));});return JSON.stringify({W:WW,SW:document.documentElement.scrollWidth,IH:innerHeight,ovf:out.slice(0,18),title:document.title.slice(0,90)});})()",
  returnByValue: true
});
console.log(ev.result.result.value);
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: SHOT_H, scale: 1 } });
writeFileAtomic(outPng, Buffer.from(shot.result.data, 'base64'));
console.log('WROTE ' + outPng + ' ' + fs.statSync(outPng).size);
ws.close(); proc.kill();
process.exit(0);
