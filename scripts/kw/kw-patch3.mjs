import fs from 'node:fs';
const P='C:/Users/SGY666/Desktop/2026人工智能理论题库/人工智能训练师三级刷题系统-2026广东.html';
const API='C:/Users/SGY666/Desktop/2026人工智能理论题库/tools/kw-page.js.txt';
let h=fs.readFileSync(P,'utf8');
const L0=h.length;
const js=fs.readFileSync(API,'utf8');
const START='var KWT=null, KWC=null;';
const s=h.indexOf(START);
if(s<0) throw new Error('start missing');
const e=h.indexOf('\nfunction renderKnow(){', s);
if(e<0) throw new Error('end missing');
const apiLine="\ntry{ window.__kwApi={ build:kwBuild, terms:kwTerms, tiers:function(){ return kwBuild().tiers; }, list:function(){ return kwBuild().list; }, tier0:function(){ return S.kwTier; }, drill:kwWordDrill, back:kwWordBack, render:renderKw }; }catch(e){}";
/* 用 JS 块自己的注释头 + KWT 声明作边界，避免撞上 CSS 里同名注释 */
const cmtStart='/* ================= 关键词页（第 7 页签） =================';
const cIdx=h.lastIndexOf(cmtStart, s);
const cut=(cIdx>=0 && cIdx<s)? cIdx : s;
h=h.slice(0,cut)+js+apiLine+h.slice(e);

const lbRe=/(<input type="checkbox" id="kwOnly2">)[^<]*(<\/label>)/;
if(lbRe.test(h)){ h=h.replace(lbRe,'$1 只列术语（隐藏通用词）$2'); } else { console.log('WARN label not found, skipped'); }

if(h.indexOf('.kw-genhd{')<0){
  const gen='\n.kw-genhd{font-size:12.5px;line-height:1.75;color:var(--tx3,#8a8a8a);padding:14px 2px 6px;border-top:1px dashed var(--line,#dcdcdc);margin-top:16px}\n';
  const k=h.lastIndexOf('</style>');
  if(k<0) throw new Error('style end missing');
  h=h.slice(0,k)+gen+h.slice(k);
}

fs.writeFileSync(P+'.tmp',h,'utf8');
const chk=fs.readFileSync(P+'.tmp','utf8');
if(chk.length<L0) throw new Error('shrunk '+L0+'->'+chk.length);
for(const t of ['function renderKw(','__kwApi','只列术语','kw-genhd','capScore','术语覆盖上限']){
  if(chk.indexOf(t)<0) throw new Error('assert missing '+t);
}
fs.renameSync(P+'.tmp',P);
console.log('PATCH3 OK',L0,'->',chk.length,'(+'+(chk.length-L0)+')');
