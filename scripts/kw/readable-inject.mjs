import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const css=fs.readFileSync(ROOT+'/tools/readable-v2.css.txt','utf8');
const files=['人工智能训练师三级刷题系统-2026广东.html','人工智能训练师三级实操训练系统-2026广东.html'];
for(const f of files){
  const P=ROOT+'/'+f;
  let h=fs.readFileSync(P,'utf8');
  const L0=h.length;
  if(h.indexOf('/* ================= 可读性 v2')>=0){ console.log(f,'already has layer'); continue; }
  const k=h.lastIndexOf('</style>');
  if(k<0) throw new Error('style end missing in '+f);
  h=h.slice(0,k)+css+h.slice(k);
  fs.writeFileSync(P+'.tmp',h,'utf8');
  const chk=fs.readFileSync(P+'.tmp','utf8');
  if(chk.length<=L0) throw new Error('no growth '+f);
  if(chk.indexOf('--r-read:16px')<0) throw new Error('layer missing '+f);
  fs.renameSync(P+'.tmp',P);
  console.log(f,'injected', L0,'->',chk.length);
}
