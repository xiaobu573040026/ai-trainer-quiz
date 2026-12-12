import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const GHP=path.join(ROOT,'repo','.ghp');
const SB=path.join(ROOT,'site-build');

/* 1) 部署模块版到站点根 */
fs.copyFileSync(path.join(SB,'index.html'), path.join(GHP,'index.html'));
fs.mkdirSync(path.join(GHP,'data'),{recursive:true});
for(const f of ['app.js','explain.js','know.js','kwterms.js','kwdefs.js','main.js']){
  fs.copyFileSync(path.join(SB,'data',f), path.join(GHP,'data',f));
  console.log('deploy data/'+f, fs.statSync(path.join(GHP,'data',f)).size);
}
/* 2) 单文件版留作离线下载 */
fs.copyFileSync(path.join(ROOT,'人工智能训练师三级刷题系统-2026广东.html'), path.join(GHP,'single.html'));
console.log('single.html', fs.statSync(path.join(GHP,'single.html')).size);

const idx=fs.readFileSync(path.join(GHP,'index.html'),'utf8');
console.log('index.html', idx.length, 'chars; defer scripts:', (idx.match(/<script defer/g)||[]).length, 'inlined app-data:', idx.indexOf('id="app-data"')>=0);

/* 3) 提交推送 */
function git(a,cwd){ const r=spawnSync('git',a,{cwd,encoding:'utf8'}); if(r.status!==0) console.log('GITFAIL '+a.join(' ')+' :: '+String(r.stderr||'').slice(0,140)); return String(r.stdout||''); }
git(['add','-A'],GHP);
console.log('GHP:', git(['commit','-m','站点改为模块版：HTML 1.66M→243K，数据拆 6 个 defer 文件并行加载可缓存；保留 single.html 离线版'],GHP).split('\n')[0]);
git(['push','origin','gh-pages'],GHP);
