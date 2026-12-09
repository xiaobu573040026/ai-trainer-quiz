(function(){
'use strict';

var BANK = JSON.parse(document.getElementById('bank-data').textContent);
var ANCHOR = JSON.parse(document.getElementById('anchor-data').textContent);
var CFG = JSON.parse(document.getElementById('app-config').textContent);
var LS_KEY = CFG.storageKey || 'quiz_app_v1';
var TYPES = ['判断题','单选题','多选题'];
var MODS = ['基本要求','业务分析','智能训练','智能系统设计','培训与指导'];
var DIFFS = ['基础','进阶','挑战'];
var TYPE_CLS = {'判断题':'b-judge','单选题':'b-single','多选题':'b-multi'};
var DIFF_CLS = {'基础':'b-base','进阶':'b-mid','挑战':'b-hard'};

var S = {
  theme:'light', view:'practice', ver:'all', scope:'all', idx:0, shuffle:false, query:'',
  types:{}, diffs:{}, mods:{},
  answers:{}, marks:{}, favs:{},
  log:[], srs:{}, recFilter:'must30', recIdx:0, recShow:false,
  settings:{autoNext:false, showExp:true, font:15},
  exam:null
};
TYPES.forEach(function(t){ S.types[t]=1; });
DIFFS.forEach(function(d){ S.diffs[d]=1; });
MODS.forEach(function(m){ S.mods[m]=1; });

function $(s){ return document.querySelector(s); }
function $$(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
function esc(s){
  return String(s==null?'':s).replace(/[&<>"]/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
  });
}
function fmtStem(s){
  return esc(s).replace(/[（(][\s\u3000]*[)）]/g, '<span class="ph">（　　）</span>');
}
function pad(n){ return (n<10?'0':'')+n; }
function fmtTime(sec){
  if(sec<0) sec=0;
  var h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  return (h>0? pad(h)+':' : '') + pad(m)+':'+pad(s);
}
function todayKey(){ var d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }

/* ---------- storage ---------- */
function save(){
  try{
    localStorage.setItem(LS_KEY, JSON.stringify({
      theme:S.theme, ver:S.ver, scope:S.scope, shuffle:S.shuffle,
      types:S.types, diffs:S.diffs, mods:S.mods,
      answers:S.answers, marks:S.marks, favs:S.favs, settings:S.settings,
      log:S.log.slice(-3000), srs:S.srs, recFilter:S.recFilter
    }));
  }catch(e){}
}
function load(){
  var raw=null;
  try{ raw=localStorage.getItem(LS_KEY); }catch(e){ return; }
  if(!raw) return;
  try{
    var o=JSON.parse(raw);
    if(o.theme) S.theme=o.theme;
    if(o.ver) S.ver=o.ver;
    if(o.scope) S.scope=o.scope;
    if(typeof o.shuffle==='boolean') S.shuffle=o.shuffle;
    ['types','diffs','mods'].forEach(function(k){
      if(o[k] && typeof o[k]==='object'){ S[k]=o[k]; }
    });
    if(o.answers && typeof o.answers==='object') S.answers=o.answers;
    if(o.marks) S.marks=o.marks;
    if(o.favs) S.favs=o.favs;
    if(o.settings){ for(var k in o.settings){ S.settings[k]=o.settings[k]; } }
    if(o.log && o.log.length) S.log=o.log;
    if(o.srs && typeof o.srs==='object') S.srs=o.srs;
    if(o.recFilter) S.recFilter=o.recFilter;
  }catch(e){}
}

/* ---------- 品牌占位填充（换题库时由 data/config.json 提供） ---------- */
function hydrateBrand(){
  var h=document.querySelector('.brand h1'), p=document.querySelector('.brand p');
  if(h && CFG.title) h.textContent=CFG.title;
  if(p && CFG.subtitle) p.textContent=CFG.subtitle;
  if(CFG.docTitle) document.title=CFG.docTitle;
  var core=0, hard=0;
  BANK.forEach(function(q){ if(q.d!=='基础') core++; if(q.d==='挑战') hard++; });
  var cnt={all:BANK.length, core:core, hard:hard};
  var cards=document.querySelectorAll('.ver-card');
  for(var i=0;i<cards.length;i++){
    var n=cards[i].querySelector('.pill-n');
    var v=cards[i].getAttribute('data-ver');
    if(n && cnt[v]!==undefined) n.textContent=cnt[v];
  }
}

/* ---------- toast / modal ---------- */
var toastTimer=null;
function toast(msg){
  var t=$('#toast'); t.firstChild.textContent=msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer=setTimeout(function(){ t.classList.remove('on'); }, 1900);
}
function modal(html){
  $('#modalBox').innerHTML=html;
  $('#modalBg').classList.add('on');
}
function closeModal(){ $('#modalBg').classList.remove('on'); }

/* ---------- filtering ---------- */
var rndMap={};
function rndFor(id){ if(rndMap[id]===undefined) rndMap[id]=Math.random(); return rndMap[id]; }
function basePool(){
  return BANK.filter(function(q){
    if(S.ver==='core' && q.d==='基础') return false;
    if(S.ver==='hard' && q.d!=='挑战') return false;
    if(!S.types[q.t]) return false;
    if(!S.diffs[q.d]) return false;
    if(!S.mods[q.m]) return false;
    return true;
  });
}
function scopeFilter(list){
  var sc=S.scope;
  if(sc==='undone') return list.filter(function(q){ return !S.answers[q.id]; });
  if(sc==='done') return list.filter(function(q){ return !!S.answers[q.id]; });
  if(sc==='wrong') return list.filter(function(q){ var a=S.answers[q.id]; return a && !a.ok; });
  if(sc==='fav') return list.filter(function(q){ return !!S.favs[q.id]; });
  if(sc==='marked') return list.filter(function(q){ return !!S.marks[q.id]; });
  return list;
}
function currentPool(){
  var list=scopeFilter(basePool());
  if(S.query){
    var qq=S.query.toLowerCase();
    list=list.filter(function(q){ return (q.q+' '+q.e).toLowerCase().indexOf(qq)>=0; });
  }
  if(S.shuffle){
    list=list.slice().sort(function(a,b){ return rndFor(a.id)-rndFor(b.id); });
  }
  return list;
}
var POOL=[];
function refreshPool(keepIdx){
  POOL=currentPool();
  if(!keepIdx) S.idx=0;
  if(S.idx>=POOL.length) S.idx=Math.max(0,POOL.length-1);
}

/* ---------- judging ---------- */
function normMulti(s){ return String(s||'').split('').sort().join(''); }
function judge(q,u){
  if(!u) return false;
  if(q.t==='多选题') return normMulti(u)===normMulti(q.a);
  return u===q.a;
}
function answerOf(q){ return S.answers[q.id]; }

/* ---------- render: chips ---------- */
function chipHtml(label,on,cls,n){
  return '<button class="chip '+(cls||'')+(on?' on':'')+'" data-label="'+esc(label)+'">'+esc(label)+(n!=null?'<span class="n">'+n+'</span>':'')+'</button>';
}
function countBy(field,val,list){
  var c=0; for(var i=0;i<list.length;i++){ if(list[i][field]===val) c++; } return c;
}
function renderChips(){
  var all=BANK;
  var th='', dh='', mh='';
  TYPES.forEach(function(t){ th+=chipHtml(t,!!S.types[t],'',countBy('t',t,all)); });
  DIFFS.forEach(function(d){ dh+=chipHtml(d,!!S.diffs[d], d==='基础'?'d-base':d==='进阶'?'d-mid':'d-hard', countBy('d',d,all)); });
  MODS.forEach(function(m){ mh+=chipHtml(m,!!S.mods[m],'',countBy('m',m,all)); });
  $('#typeChips').innerHTML=th;
  $('#diffChips').innerHTML=dh;
  $('#modChips').innerHTML=mh;
  var scopes=[['all','全部'],['undone','未做'],['done','已做'],['wrong','错题'],['fav','收藏'],['marked','标记']];
  var sh='';
  scopes.forEach(function(p){ sh+=chipHtml(p[1],S.scope===p[0],'', p[0]==='wrong'?Object.keys(S.answers).filter(function(k){return !S.answers[k].ok;}).length:null); });
  $('#scopeChips').innerHTML=sh;
  $$('#typeChips .chip').forEach(function(b){ b.onclick=function(){ toggle('types',b.dataset.label); }; });
  $$('#diffChips .chip').forEach(function(b){ b.onclick=function(){ toggle('diffs',b.dataset.label); }; });
  $$('#modChips .chip').forEach(function(b){ b.onclick=function(){ toggle('mods',b.dataset.label); }; });
  $$('#scopeChips .chip').forEach(function(b){ b.onclick=function(){ S.scope=b.dataset.label; S.idx=0; save(); renderChips(); refreshPool(); renderQ(); }; });
  $$('.ver-card').forEach(function(b){
    b.classList.toggle('on', S.ver===b.dataset.ver);
    b.onclick=function(){ S.ver=b.dataset.ver; S.idx=0; save(); renderChips(); refreshPool(); renderQ(); };
  });
  renderChipsRec();
}
function toggle(group,key){
  var g=S[group];
  g[key]=g[key]?0:1;
  var any=false; for(var k in g){ if(g[k]) any=true; }
  if(!any){ g[key]=1; toast('至少保留一项'); return; }
  S.idx=0; save(); renderChips(); refreshPool(); renderQ();
}

/* ---------- render: stats panel ---------- */
function poolStats(){
  var done=0, ok=0;
  for(var i=0;i<POOL.length;i++){
    var a=S.answers[POOL[i].id];
    if(a){ done++; if(a.ok) ok++; }
  }
  return {done:done, ok:ok, total:POOL.length};
}
function renderSideStats(){
  var ps=poolStats();
  $('#stDone').textContent=ps.done+' / '+ps.total;
  $('#stBar').style.width=(ps.total? ps.done/ps.total*100:0)+'%';
  $('#stAcc').textContent=ps.done? Math.round(ps.ok/ps.done*100)+'%' : '—';
  var allDone=Object.keys(S.answers).length;
  var allOk=0, wrong=0;
  for(var k in S.answers){ if(S.answers[k].ok) allOk++; else wrong++; }
  $('#stTotal').textContent=allDone;
  $('#stWrong').textContent=wrong+' / '+Object.keys(S.favs).length;
  $('#poolCnt').textContent=POOL.length+' 题';
  $('#typeCnt').textContent='';
  $('#diffCnt').textContent='';
  $('#modCnt').textContent='';
  updateSideExtra();
}
