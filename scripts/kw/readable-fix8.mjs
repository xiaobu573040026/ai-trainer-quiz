import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const c=fs.readFileSync(ROOT+'/tools/readable-v2-fix8.css.txt','utf8');
const P=ROOT+'/人工智能训练师三级刷题系统-2026广东.html';
let h=fs.readFileSync(P,'utf8');
if(h.indexOf('修正 8：步骤块内部不改排列')<0){
  const k=h.lastIndexOf('</style>');
  h=h.slice(0,k)+c+h.slice(k);
  fs.writeFileSync(P+'.tmp',h,'utf8');
  fs.renameSync(P+'.tmp',P);
  console.log('fix8 ok');
} else console.log('skip');
