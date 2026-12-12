import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const P=ROOT+'/人工智能训练师三级刷题系统-2026广东.html';
let h=fs.readFileSync(P,'utf8');
/* 用「行内首尾字符串」定位，不依赖行尾锚点 */
let lines=h.split('\n');
let step=0, tip=0;
for(let i=0;i<lines.length;i++){
  const L=lines[i];
  if(L.indexOf("basis+='")<0) continue;
  const isStep=/basis\+='(?:<br>)?[①②③④⑤]/.test(L);
  const isTip=/basis\+='(?:<br>)?<b>怎么(背|用)/.test(L);
  if(!isStep && !isTip) continue;
  let s=L;
  /* 去掉开头的 <br> */
  s=s.replace(/basis\+='<br>/, "basis+='");
  if(isStep){
    s=s.replace(/basis\+='([①②③④⑤])/, "basis+='<div class=\"bstep\"><i>$1</i>");
    step++;
  }else{
    s=s.replace(/basis\+='/, "basis+='<div class=\"btip\">");
    tip++;
  }
  const close=s.lastIndexOf("';");
  if(close<0){ console.log('NO CLOSE at line '+(i+1)+' head='+JSON.stringify(L.slice(0,60))); continue; }
  s=s.slice(0,close)+'</div>'+s.slice(close);
  lines[i]=s;
}
h=lines.join('\n');
const css=[
'/* ===== 依据说明：编号步骤块 ===== */',
'.kw-basis{ max-width:84ch }',
'.kw-basis .bstep{ display:flex; gap:10px; align-items:flex-start; padding:11px 0; border-top:1px dashed var(--r-line); font-size:14.8px !important; line-height:1.9 !important; color:var(--r-tx2) !important }',
'.kw-basis .bstep:first-of-type{ border-top:0; padding-top:4px }',
'.kw-basis .bstep i{ flex:0 0 22px; width:22px; height:22px; margin-top:2px; display:inline-flex; align-items:center; justify-content:center; border-radius:50%; background:var(--r-acc-soft); color:var(--r-acc); font-size:12.5px !important; font-weight:700; font-style:normal }',
'.kw-basis .btip{ margin-top:14px; padding:12px 15px; background:var(--r-acc-soft); border-left:3px solid var(--r-acc); border-radius:10px; font-size:14.8px !important; line-height:1.9 !important; color:var(--r-tx) !important }',
'.kw-basis>b{ display:block; font-size:15px !important; color:var(--r-tx) !important; margin-bottom:6px }',
''].join('\n');
if(h.indexOf('.kw-basis .bstep{')<0){
  const k=h.lastIndexOf('</style>');
  h=h.slice(0,k)+css+h.slice(k);
}
fs.writeFileSync(P+'.tmp',h,'utf8');
const chk=fs.readFileSync(P+'.tmp','utf8');
console.log('steps',step,'tips',tip,'bstep count',(chk.match(/class="bstep"/g)||[]).length,'btip',(chk.match(/class="btip"/g)||[]).length);
if((chk.match(/class="bstep"/g)||[]).length<8) throw new Error('too few steps');
fs.renameSync(P+'.tmp',P);
console.log('written ok');
