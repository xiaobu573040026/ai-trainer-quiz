import fs from 'node:fs';
import path from 'node:path';

const ROOT='C:/Users/SGY666/Desktop/2026人工智能理论题库';
const P=path.join(ROOT,'人工智能训练师三级刷题系统-2026广东.html');
const cssF=fs.readFileSync(path.join(ROOT,'tools/kw-page.css.txt'),'utf8');
const jsF=fs.readFileSync(path.join(ROOT,'tools/kw-page.js.txt'),'utf8');
const terms=JSON.parse(fs.readFileSync(path.join(ROOT,'tools/kw-terms.json'),'utf8'));

let h=fs.readFileSync(P,'utf8');
const L0=h.length;
function rep(oldS,newS,label){
  const c=h.split(oldS).length-1;
  if(c!==1) throw new Error('['+label+'] matches='+c);
  h=h.replace(oldS,newS);
}

const termsJson=JSON.stringify({version:terms.version,terms:terms.terms.map(t=>({id:t.id,cat:t.cat,name:t.name,alias:t.alias}))});

// 1 nav
rep('<button data-view="know">知识点</button>',
    '<button data-view="know">知识点</button>\n    <button data-view="kw">关键词</button>','nav');

// 2 view dom
const dom=[
'  <!-- 关键词 -->',
'  <div class="view" id="view-kw">',
'    <div class="card">',
'      <h2>关键词分档 <span style="font-size:12px;font-weight:400;color:var(--tx3);margin-left:8px">从全部题干 + 选项里抽出来的术语，按「掌握它能拿多少分」分三档</span></h2>',
'      <div class="kw-tiers" id="kwTiers2"></div>',
'      <div class="kw-kv" id="kwKv2"></div>',
'      <div class="kw-basis" id="kwBasis2"></div>',
'    </div>',
'    <div class="card" style="margin-top:14px">',
'      <h2>知识图谱 <span style="font-size:12px;font-weight:400;color:var(--tx3);margin-left:8px" id="kwGraphSub"></span></h2>',
'      <div class="kg-wrap" id="kwGraph"></div>',
'    </div>',
'    <div class="card" style="margin-top:14px">',
'      <h2>词卡清单 <span style="font-size:12px;font-weight:400;color:var(--tx3);margin-left:8px" id="kwCount2"></span></h2>',
'      <div class="kw-tools">',
'        <input id="kwSearch2" type="search" placeholder="搜词 / 类别 / 知识点编号…" autocomplete="off">',
'        <select id="kwCat2" title="按类别筛选"><option value="">全部类别</option></select>',
'        <select id="kwSort2" title="排序">',
'          <option value="pct">按覆盖分值（档位就是这么切的）</option>',
'          <option value="n">按出现题数</option>',
'          <option value="name">按名称</option>',
'          <option value="focus">按指向集中度（越专越前）</option>',
'        </select>',
'        <label class="kw-only"><input type="checkbox" id="kwOnly2"> 只看考点词（隐藏通用词）</label>',
'        <button class="kw-btn sm" id="kwExpand2" type="button">全部展开</button>',
'      </div>',
'      <div id="kwList2"></div>',
'    </div>',
'  </div>',
''].join('\n');
rep('\n  <!-- 背题 -->', '\n'+dom+'  <!-- 背题 -->','view');

// 3 terms json
rep('<script type="application/json" id="know-extra">',
    '<script type="application/json" id="kw-terms">'+termsJson+'</script>\n<script type="application/json" id="know-extra">','terms');

// 4 js block
rep('function renderKnow(){', jsF+'\nfunction renderKnow(){','js');

// 5 setView render hook
rep("  if(v==='know') renderKnow();", "  if(v==='know') renderKnow();\n  if(v==='kw') renderKw();",'setview-hook');

// 6 setView list
rep("  ['practice','recite','exam','stats','know','wrong'].forEach(function(x){",
    "  ['practice','recite','exam','stats','know','wrong','kw'].forEach(function(x){",'setview-list');

// 7 scopeFilter kw branch
const kwScope=[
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
rep("  if(sc==='know'){", kwScope,'scopefilter');

// 8 kwDrillDone accept kw
rep("  if(S.scope!=='know' || !S.knowDrill) return null;",
    "  if((S.scope!=='know' && S.scope!=='kw') || !S.knowDrill) return null;",'drilldone');

// 9 kwDrillBack dispatch
rep("function kwDrillBack(){\n  kdStopTimer();",
    "function kwDrillBack(){\n  if(S.scope==='kw'){ kwWordBack(); return; }\n  kdStopTimer();",'drillback');

// 10 syncKnowBar
rep("  if(S.scope!=='know'){\n    if(bar && bar.parentNode) bar.parentNode.removeChild(bar);",
    "  if(S.scope!=='know' && S.scope!=='kw'){\n    if(bar && bar.parentNode) bar.parentNode.removeChild(bar);",'knowbar-guard');
rep("  var nm=(ANCHOR.map[S.know]||{}).n || S.know || '知识点';",
    "  var nm=(S.kwWord && (kwBuild().byId[S.kwWord]||{}).name) || (ANCHOR.map[S.know]||{}).n || S.know || '知识点';",'knowbar-nm');
rep("bar.innerHTML='<b>知识点强化</b>",
    "bar.innerHTML='<b>'+(S.scope==='kw'?'关键词强化':'知识点强化')+'</b>",'knowbar-title');

// 11 css
rep('</style>', cssF+'</style>','css');

// 12 S fields
rep("  knowDrill:null, kwJust:null",
    "  knowDrill:null, kwJust:null, kwTier:'60', kwQ:'', kwCat:'', kwSort:'pct', kwOnly:1, kwOpen:{}, kwWord:''",'sfields');

const tmp=P+'.tmp';
fs.writeFileSync(tmp,h,'utf8');
const chk=fs.readFileSync(tmp,'utf8');
if(chk.length<L0) throw new Error('shrunk '+L0+'->'+chk.length);
for(const s of ['id="view-kw"','id="kw-terms"','function renderKw(','data-view="kw"','function kwWordDrill(','kwWordBack','id="kwList2"']){
  if(chk.indexOf(s)<0) throw new Error('assert missing '+s);
}
fs.renameSync(tmp,P);
console.log('OK bytes',L0,'->',chk.length,'(+'+(chk.length-L0)+')');
