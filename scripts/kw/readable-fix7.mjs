import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const c=fs.readFileSync(ROOT+'/tools/readable-v2-fix7.css.txt','utf8');
for(const f of ['人工智能训练师三级刷题系统-2026广东.html','人工智能训练师三级实操训练系统-2026广东.html']){
  const P=ROOT+'/'+f; let h=fs.readFileSync(P,'utf8');
  if(h.indexOf('修正 7：徽章不被裁')>=0){ console.log(f,'skip'); continue; }
  const k=h.lastIndexOf('</style>');
  h=h.slice(0,k)+c+h.slice(k);
  fs.writeFileSync(P+'.tmp',h,'utf8');
  if(fs.readFileSync(P+'.tmp','utf8').indexOf('修正 7')<0) throw new Error('not written');
  fs.renameSync(P+'.tmp',P);
  console.log(f,'fix7 ok');
}
