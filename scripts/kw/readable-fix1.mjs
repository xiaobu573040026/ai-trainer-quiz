import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const cssFix=fs.readFileSync(ROOT+'/tools/readable-v2-fix1.css.txt','utf8');
const files=['人工智能训练师三级刷题系统-2026广东.html','人工智能训练师三级实操训练系统-2026广东.html'];
for(const f of files){
  const P=ROOT+'/'+f;
  let h=fs.readFileSync(P,'utf8');
  const L0=h.length;
  if(h.indexOf('可读性 v2 · 修正 1')>=0){ console.log(f,'already fixed'); continue; }
  const k=h.lastIndexOf('</style>');
  h=h.slice(0,k)+cssFix+h.slice(k);
  fs.writeFileSync(P+'.tmp',h,'utf8');
  const chk=fs.readFileSync(P+'.tmp','utf8');
  if(chk.length<=L0) throw new Error('no growth');
  fs.renameSync(P+'.tmp',P);
  console.log(f,'fix1', L0,'->',chk.length);
}
