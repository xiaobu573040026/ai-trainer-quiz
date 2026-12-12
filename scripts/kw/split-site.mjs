import fs from 'node:fs';
import path from 'node:path';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const SRC=path.join(ROOT,'人工智能训练师三级刷题系统-2026广东.html');
const OUT=path.join(ROOT,'site-build');
let h=fs.readFileSync(SRC,'utf8');
const L0=h.length;

/* 1) 抽出 5 段 application/json */
const blocks=[];
const reJ=/<script type="application\/json" id="([^"]+)">([\s\S]*?)<\/script>/g;
let m;
while((m=reJ.exec(h))){ blocks.push({id:m[1], body:m[2], full:m[0]}); }
console.log('json blocks', blocks.map(function(b){ return b.id+':'+b.body.length; }).join(', '));

/* 2) 抽出最后一个内联主脚本（无属性 <script>） */
const iMain=h.lastIndexOf('<script>');
const iMainEnd=h.indexOf('</script>', iMain);
if(iMain<0||iMainEnd<0) throw new Error('main script not found');
const mainJs=h.slice(iMain+8, iMainEnd);
console.log('main js chars', mainJs.length);

/* 3) 写 data/*.js */
fs.mkdirSync(path.join(OUT,'data'),{recursive:true});
const VAR={ 'app-data':'__D_APP','explain-v2':'__D_EXPLAIN','know-extra':'__D_KNOW','kw-terms':'__D_KWTERMS','kw-defs':'__D_KWDEFS' };
const FILE={ 'app-data':'app.js','explain-v2':'explain.js','know-extra':'know.js','kw-terms':'kwterms.js','kw-defs':'kwdefs.js' };
const order=[];
for(const b of blocks){
  const v=VAR[b.id], f=FILE[b.id];
  if(!v) { console.log('skip unknown block', b.id); continue; }
  fs.writeFileSync(path.join(OUT,'data',f), 'window.'+v+'='+b.body+';\n', 'utf8');
  order.push(f);
  console.log('wrote data/'+f, b.body.length);
}
fs.writeFileSync(path.join(OUT,'data','main.js'), mainJs, 'utf8');
console.log('wrote data/main.js', mainJs.length);

/* 4) 生成模块版 index.html */
let nh=h;
for(const b of blocks){ nh=nh.replace(b.full, ''); }
const tags=order.map(function(f){ return '<script defer src="data/'+f+'"></script>'; }).join('\n')+'\n<script defer src="data/main.js"></script>';
nh=nh.slice(0,iMain)+tags+nh.slice(iMainEnd+9);
fs.writeFileSync(path.join(OUT,'index.html'), nh, 'utf8');
console.log('index.html', L0,'->',nh.length,' chars');

/* 5) 自检 */
const ck=fs.readFileSync(path.join(OUT,'index.html'),'utf8');
if(ck.indexOf('id="app-data"')>=0) throw new Error('app-data still inlined');
if((ck.match(/<script defer/g)||[]).length!==6) throw new Error('defer count wrong');
if(ck.indexOf('</html>')<0) throw new Error('html broken');
console.log('SPLIT OK  html='+ck.length+' chars, data total='+(order.reduce(function(a,f){ return a+fs.statSync(path.join(OUT,'data',f)).size; },0)/1024/1024).toFixed(2)+'MB');
