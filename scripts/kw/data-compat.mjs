import fs from 'node:fs';
const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const P=ROOT+'/人工智能训练师三级刷题系统-2026广东.html';
let h=fs.readFileSync(P,'utf8');
const L0=h.length;
function rep(a,b,label){
  const c=h.split(a).length-1;
  if(c!==1) throw new Error(label+' matches='+c);
  h=h.replace(a,b);
}
/* 1) 主数据 */
rep("var DATA = JSON.parse(document.getElementById('app-data').textContent);",
    "var DATA = window.__D_APP || JSON.parse((document.getElementById('app-data')||{}).textContent||'{}');",
    'app-data');
/* 2) explain-v2 */
rep("    var el=document.getElementById('explain-v2');\n    if(!el) return;\n    var o=JSON.parse(el.textContent||'{}');",
    "    var el2=document.getElementById('explain-v2');\n    var o=window.__D_EXPLAIN || (el2? JSON.parse(el2.textContent||'{}') : null);\n    if(!o) return;",
    'explain-v2');
/* 3) know-extra */
rep("    var el=document.getElementById('know-extra');\n    if(!el) return;\n    var o=JSON.parse(el.textContent||'{}');",
    "    var el3=document.getElementById('know-extra');\n    var o=window.__D_KNOW || (el3? JSON.parse(el3.textContent||'{}') : null);\n    if(!o) return;",
    'know-extra');
/* 4) kw-terms */
rep("try{ KWT=(JSON.parse(document.getElementById('kw-terms').textContent).terms)||[]; }catch(e){ KWT=[]; }",
    "try{ var e4=document.getElementById('kw-terms'); KWT=((window.__D_KWTERMS || (e4? JSON.parse(e4.textContent||'{}') : {})).terms)||[]; }catch(e){ KWT=[]; }",
    'kw-terms');
/* 5) kw-defs */
rep("try{ KWD=(JSON.parse(document.getElementById('kw-defs').textContent).defs)||{}; }catch(e){ KWD={}; }",
    "try{ var e5=document.getElementById('kw-defs'); KWD=((window.__D_KWDEFS || (e5? JSON.parse(e5.textContent||'{}') : {})).defs)||{}; }catch(e){ KWD={}; }",
    'kw-defs');

fs.writeFileSync(P+'.tmp',h,'utf8');
const chk=fs.readFileSync(P+'.tmp','utf8');
for(const t of ['window.__D_APP','window.__D_EXPLAIN','window.__D_KNOW','window.__D_KWTERMS','window.__D_KWDEFS']){
  if(chk.indexOf(t)<0) throw new Error('missing '+t);
}
fs.renameSync(P+'.tmp',P);
console.log('compat patch ok', L0,'->',chk.length);
