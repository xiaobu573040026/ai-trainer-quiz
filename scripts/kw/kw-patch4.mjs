import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const P=ROOT+'/人工智能训练师三级刷题系统-2026广东.html';
let h=fs.readFileSync(P,'utf8');
const L0=h.length;
const js=fs.readFileSync(ROOT+'/tools/kw-page.js.txt','utf8');
const defs=JSON.parse(fs.readFileSync(ROOT+'/tools/kw-defs.json','utf8'));

/* 1) 替换 JS 块（head 未变，锚点仍在） */
const START='var KWT=null, KWC=null;';
const s=h.indexOf(START);
if(s<0) throw new Error('js anchor missing');
const e=h.indexOf('\nfunction renderKnow(){', s);
if(e<0) throw new Error('renderKnow missing');
const cmt='/* ================= 关键词页（第 7 页签） =================';
const cIdx=h.lastIndexOf(cmt, s);
const cut=(cIdx>=0 && cIdx<s)? cIdx : s;
h=h.slice(0,cut)+js+h.slice(e);

/* 2) 去掉 kw 练习分支（页面上已无练题入口） */
const scKw=[
"  if(sc==='kw'){",
"    var ww=S.kwWord||'';",
"    if(!ww) return [];",
"    var widx=kwBuild().idx;",
"    return list.filter(function(q){",
"      var hh=widx[q.id];",
"      if(!hh || hh.indexOf(ww)<0) return false;",
"      if(!S.knowOnly) return true;",
"      var rr=wrcRec(q.id);",
"      return !!(rr && rr.n && rr.m!==1);",
"    });",
"  }",
"  if(sc==='know'){"].join('\n');
if(h.indexOf(scKw)>=0){ h=h.replace(scKw,"  if(sc==='know'){"); console.log('scope kw branch removed'); }
else console.log('WARN scope kw branch not found');

const dbKw="function kwDrillBack(){\n  if(S.scope==='kw'){ kwWordBack(); return; }\n  kdStopTimer();";
if(h.indexOf(dbKw)>=0){ h=h.replace(dbKw,"function kwDrillBack(){\n  kdStopTimer();"); console.log('kwDrillBack kw branch removed'); }
else console.log('WARN kwDrillBack branch not found');

/* 3) 注入精讲 JSON */
const tj=JSON.stringify({version:1,defs:defs});
const anchor='<script type="application/json" id="kw-terms">';
if(h.indexOf('id="kw-defs"')<0){
  if(h.indexOf(anchor)<0) throw new Error('kw-terms anchor missing');
  h=h.replace(anchor,'<script type="application/json" id="kw-defs">'+tj+'</script>\n'+anchor);
  console.log('kw-defs injected', tj.length);
}

/* 4) DOM：勾选框文案 + 排序说明 */
const lbOld='<input type="checkbox" id="kwOnly2"> 只列术语（隐藏通用词）</label>';
if(h.indexOf(lbOld)>=0){ h=h.replace(lbOld,'<input type="checkbox" id="kwOnly2"> 只看有精讲的</label>'); console.log('label updated'); }
else console.log('WARN label not found');

/* 5) CSS 追加 */
if(h.indexOf('.kw-oneline{')<0){
  const css=[
    '',
    '.kw-oneline{font-size:13px;line-height:1.75;color:var(--tx2,#3a3a3a);margin:7px 0 2px}',
    '.kw-oneline i{color:var(--tx3,#8a8a8a)}',
    '.kw-sec{margin-top:11px}',
    '.kw-sec>b{display:block;font-size:12.5px;color:var(--tx3,#8a8a8a);font-weight:600;margin-bottom:3px;letter-spacing:.3px}',
    '.kw-sec>div{font-size:13.2px;line-height:1.86;color:var(--tx,#1b1b1b)}',
    '.kw-sec code{font-size:12px;background:var(--chip,rgba(127,127,127,.12));padding:1px 5px;border-radius:5px}',
    '#view-kw .kw-tier i{display:block;font-style:normal;font-size:11.5px;opacity:.68;margin-top:3px}',
    ''
  ].join('\n');
  const k=h.lastIndexOf('</style>');
  if(k<0) throw new Error('style end missing');
  h=h.slice(0,k)+css+h.slice(k);
  console.log('css appended');
}

fs.writeFileSync(P+'.tmp',h,'utf8');
const chk=fs.readFileSync(P+'.tmp','utf8');
if(chk.length<L0) throw new Error('shrunk '+L0+'->'+chk.length);
for(const t of ['id="kw-defs"','function kwDefs(','kw-oneline','只看有精讲的']){
  if(chk.indexOf(t)<0) throw new Error('assert missing '+t);
}
if(chk.indexOf('kwWordDrill')>=0 && chk.indexOf('function kwWordDrill')<0) throw new Error('dangling kwWordDrill reference');
fs.renameSync(P+'.tmp',P);
console.log('PATCH4 OK',L0,'->',chk.length,'(+'+(chk.length-L0)+')');
