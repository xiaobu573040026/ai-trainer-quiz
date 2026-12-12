
(function(){
'use strict';

var DATA = window.__D_APP || JSON.parse((document.getElementById('app-data')||{}).textContent||'{}');
var SRCS = { main: { label: DATA.main.label, n: DATA.main.count }, org: { label: DATA.org.label, n: DATA.org.count } };
var BANK = DATA.main.bank, ANCHOR = DATA.main.anchor, SRC = 'main';
function useSrc(sid){
  SRC = (sid === 'org') ? 'org' : 'main';
  BANK = DATA[SRC].bank;
  ANCHOR = DATA[SRC].anchor;
  if (typeof S !== 'undefined' && S) {
    S.src = SRC;
    var mm = {};
    for (var i = 0; i < BANK.length; i++) { mm[BANK[i].m] = 1; }
    S.mods = mm;
  }
  if (typeof rebuildQmap === 'function') rebuildQmap();
  /* 切源后要重新把 explain-v2 的解析合并进新 BANK：QMAP 已重建，但 q.e 是原始数据，
     mergeExplainV2 只在 init 尾部跑过一次，切源不重跑就会看到「解析消失」（幂等，重复调用安全） */
  if (typeof mergeExplainV2 === 'function') mergeExplainV2();
}
function updateVerCounts(){
  var nAll = BANK.length, nCore = 0, nHard = 0, nBase = 0, tc = {};
  for (var i = 0; i < BANK.length; i++) {
    var q = BANK[i], d = q.d || '基础';
    if (d === '基础') nBase++; else nCore++;
    if (d === '挑战') nHard++;
    tc[q.t] = (tc[q.t] || 0) + 1;
  }
  function setT(id, v) { var x = $(id); if (x) x.textContent = v; }
  setT('#vtAll', nAll); setT('#vtCore', nCore); setT('#vtHard', nHard);
  var sub = [];
  ['判断题', '单选题', '多选题'].forEach(function (t) { if (tc[t]) sub.push(t.replace('题', '') + ' ' + tc[t]); });
  setT('#vtSub', sub.join(' · '));
  setT('#vtCoreSub', '去掉 ' + nBase + ' 道基础题，剩需要辨析的 ' + nCore + ' 道');
  setT('#vtHardSub', '每类题型最难的 25%，共 ' + nHard + ' 道');
  var isOrg = SRC === 'org';
  setT('#anchorSub', ANCHOR.order.length + (isOrg ? ' 个模块卡按掌握度排序，点一行跳到背题卡' : ' 个知识锚点按掌握度排序，点一行跳到背题卡'));
  setT('#recGridSub', '共 ' + ANCHOR.order.length + (isOrg ? ' 个模块卡，黄色=今日待复习，绿色=已排期' : ' 个知识锚点，黄色=今日待复习，绿色=已排期'));
  setT('#srcCnt', nAll + ' 题');
  setT('#stDueLbl', isOrg ? '待复习卡片' : '待复习锚点');
  setT('#anchorH', isOrg ? '模块掌握度' : '锚点掌握度');
  setT('#recGridH', isOrg ? '模块清单' : '锚点清单');
  setT('#examSub', isOrg
    ? '按机构机考卷面结构组卷，限时作答，交卷后逐题回顾。机构题库只有单选题与多选题，卷型已按此调整。'
    : '按真实卷面结构组卷，限时作答，交卷后逐题回顾。卷型可切换，题型配比参考官方样卷与机构机考。');
  var kvEl = $('#useKv');
  if (kvEl) {
    var tips = isOrg ? [
      ['题型与真实机考一致', '机构题库只有单选题 450 道、多选题 160 道，这正是机构机考的两种题型，判断题在机构卷里不出现。'],
      ['卷型怎么选', '机构机考卷（100 题 / 90 分钟）最接近真实；省样卷去判断版（140 题）用来练多选题密集度；全库抽样卷适合考前一次性过一遍。'],
      ['和 900 题库配合着用', '这套 610 题与 900 题库零重复，两套都刷等于覆盖 1510 道题。解析是逐选项讲的，优先看它。']
    ] : [
      ['先按顺序刷一遍', '练习模式按考点过一遍 900 题，错题自动进错题本；再去背题模式按 126 个考点串起来记。'],
      ['卷型怎么选', '省样卷练速度（200 题 / 120 分钟），机构机考卷练真实配比（100 题 / 90 分钟），国标卷练全国口径，快速自测用碎片时间。'],
      ['及格线与补考', '理论和技能都是百分制、60 分及格；理论 90 分钟闭卷机考，两科可分别补考。']
    ];
    var rowH = [];
    for (var j = 0; j < tips.length; j++) {
      rowH.push('<div><div class="v" style="font-size:15px">' + esc(tips[j][0]) + '</div><div class="l">' + esc(tips[j][1]) + '</div></div>');
    }
    kvEl.innerHTML = rowH.join('');
  }
}
function modsOf(){
  var seen = {}, out = [];
  for (var i = 0; i < BANK.length; i++) {
    var m = BANK[i].m;
    if (m && !seen[m]) { seen[m] = 1; out.push(m); }
  }
  return out;
}
var LS_KEY = 'ai3trainer_v1';
var TYPES = ['判断题','单选题','多选题'];
var MODS = ['基本要求','业务分析','智能训练','智能系统设计','培训与指导'];
var DIFFS = ['基础','进阶','挑战'];
var TYPE_CLS = {'判断题':'b-judge','单选题':'b-single','多选题':'b-multi'};
var DIFF_CLS = {'基础':'b-base','进阶':'b-mid','挑战':'b-hard'};

var S = {
  theme:'light', view:'practice', ver:'all', scope:'all', src:'main', idx:0, shuffle:false, query:'',
  types:{}, diffs:{}, mods:{},
  answers:{}, marks:{}, favs:{},
  log:[], srs:{}, recFilter:'must30', recIdx:0, recShow:false, ovr:{},
  wrc:{}, wrcV:0, wrongSort:'n', wrongOnly:1, wrongQ:'', wrongType:'', wrongMode:'page', wrongIdx:0, wrongPer:10, wrongPage:0,
  know:'', knowTier:'60', knowQ:'', knowMod:'', knowSort:'pct', knowOnly:0, knowOpen:{},
  settings:{autoNext:false, showExp:true, showAns:false, showWhy:true, showGl:true, showRc:true, showKw:true, showTrap:true, font:15},
  exam:null,
  /* 知识点练习会话：从知识点页进入时记录来源位置，练完自动回原位 */
  knowDrill:null, kwJust:null, sprintDone:{}, sprintFilter:'5', sprintIdx:0, kwTier:'60', kwQ:'', kwCat:'', kwSort:'pct', kwOnly:1, kwOpen:{}, kwWord:''
};
TYPES.forEach(function(t){ S.types[t]=1; });
DIFFS.forEach(function(d){ S.diffs[d]=1; });
modsOf().forEach(function(m){ S.mods[m]=1; });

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
      theme:S.theme, ver:S.ver, scope:S.scope, src:S.src, shuffle:S.shuffle,
      types:S.types, diffs:S.diffs, mods:S.mods,
      answers:S.answers, marks:S.marks, favs:S.favs, settings:S.settings,
      log:S.log.slice(-3000), srs:S.srs, recFilter:S.recFilter, ovr:S.ovr,
      wrc:S.wrc, wrcV:S.wrcV, wrongSort:S.wrongSort, wrongOnly:S.wrongOnly, wrongMode:S.wrongMode, wrongPer:S.wrongPer, wrongPage:S.wrongPage,
      know:S.know, knowTier:S.knowTier, knowQ:S.knowQ, knowMod:S.knowMod, knowSort:S.knowSort,
      knowDrill:S.knowDrill, kwJust:S.kwJust
    }));
  }catch(e){
    /* 配额满 / 隐私模式会让写入静默失败，用户以为存上了（P36）：至少提示一次 */
    if(!SAVE_WARNED){
      SAVE_WARNED = true;
      try{ toast('本机存储写入失败（配额满或隐私模式），这次的进度没有保存'); }catch(e2){}
    }
  }
}
var SAVE_WARNED = false;
var SCOPE_LABELS=[["all","全部"],["undone","未做"],["done","已做"],["wrong","错题"],["fav","收藏"],["marked","标记"]];
function scopeKey(v){
  for(var i=0;i<SCOPE_LABELS.length;i++){ if(SCOPE_LABELS[i][0]===v||SCOPE_LABELS[i][1]===v) return SCOPE_LABELS[i][0]; }
  return v;
}
function load(){
  var raw=null;
  try{ raw=localStorage.getItem(LS_KEY); }catch(e){ return; }
  if(!raw) return;
  try{
    var o=JSON.parse(raw);
    if(o.theme) S.theme=o.theme;
    if(o.ver) S.ver=o.ver;
    if(o.scope) S.scope=scopeKey(o.scope);
    if(o.src==='main'||o.src==='org') S.src=o.src;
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
    if(o.recFilter && recFilters().some(function(p){ return p[0]===o.recFilter; })) S.recFilter=o.recFilter;
    if(o.ovr && typeof o.ovr==='object') S.ovr=o.ovr;
    if(o.wrc && typeof o.wrc==='object') S.wrc=o.wrc;
    if(typeof o.wrcV==='number') S.wrcV=o.wrcV;
    if(o.wrongSort) S.wrongSort=o.wrongSort;
    if(typeof o.wrongOnly==='number') S.wrongOnly=o.wrongOnly;
    if(o.wrongMode==='list'||o.wrongMode==='card'||o.wrongMode==='page') S.wrongMode=o.wrongMode;
    if(typeof o.wrongPer==='number' && (o.wrongPer===5||o.wrongPer===10||o.wrongPer===20)) S.wrongPer=o.wrongPer;
    if(typeof o.wrongPage==='number' && o.wrongPage>=0) S.wrongPage=o.wrongPage;
    if(typeof o.know==='string') S.know=o.know;
    if(o.knowTier==='60'||o.knowTier==='80'||o.knowTier==='full') S.knowTier=o.knowTier;
    if(typeof o.knowQ==='string') S.knowQ=o.knowQ;
    if(typeof o.knowMod==='string') S.knowMod=o.knowMod;
    if(o.knowSort) S.knowSort=o.knowSort;
    if(typeof o.knowOnly==='number') S.knowOnly=o.knowOnly;
    if(o.knowDrill && typeof o.knowDrill==='object' && typeof o.knowDrill.aid==='string') S.knowDrill=o.knowDrill;
    if(o.kwJust && typeof o.kwJust==='object' && typeof o.kwJust.aid==='string') S.kwJust=o.kwJust;
  }catch(e){}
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
/* 元筛选：题型 / 难度 / 模块 / 题库版本。练习与背题共用同一套，见设计方案第四节 */
function metaFilter(q){
  if(S.ver==='core' && q.d==='基础') return false;
  if(S.ver==='hard' && q.d!=='挑战') return false;
  if(!S.types[q.t]) return false;
  if(!S.diffs[q.d]) return false;
  if(!S.mods[q.m]) return false;
  return true;
}
function basePool(){ return BANK.filter(metaFilter); }

/* ---------- 单题覆盖（三态：null=跟随全局 / 1=强制开 / 0=强制关） ----------
   默认全部 null，页面初始渲染与未加该功能时逐项等价。
   改全局只影响 null 的题；被覆盖的题保持自身值并显示「已自定义」。 */
var OVR_KEYS=['ans','exp','why','gl','rc','kw','trap'];
var OVR_LABEL={ans:'显示答案',exp:'显示解析原文',why:'显示选项判据',gl:'显示术语互证',rc:'显示「怎么选」',kw:'题干题眼高亮',trap:'坑题标签'};
function gDef(key){
  var s=S.settings||{};
  if(key==='ans') return s.showAns!==false?1:0;
  if(key==='exp') return s.showExp!==false?1:0;
  if(key==='why') return s.showWhy!==false?1:0;
  if(key==='gl')  return s.showGl!==false?1:0;
  if(key==='rc')  return s.showRc!==false?1:0;
  if(key==='kw')  return s.showKw!==false?1:0;
  if(key==='trap')return s.showTrap!==false?1:0;
  return 1;
}
function ovGet(qid,key){
  var o=S.ovr&&S.ovr[qid];
  if(o && o[key]!==undefined && o[key]!==null) return o[key]?1:0;
  return null;
}
function ovSet(qid,key,val){
  if(!S.ovr) S.ovr={};
  var o=S.ovr[qid]||(S.ovr[qid]={});
  if(val===null||val===undefined) delete o[key]; else o[key]=val?1:0;
  if(!Object.keys(o).length) delete S.ovr[qid];
  save();
}
function ovClear(qid){ if(S.ovr&&S.ovr[qid]){ delete S.ovr[qid]; save(); } }
function ovClearAll(){ S.ovr={}; save(); }
function ovCount(qid){ var o=S.ovr&&S.ovr[qid]; return o?Object.keys(o).length:0; }
function ovTotal(){ return S.ovr?Object.keys(S.ovr).length:0; }
/* 生效值：覆盖优先，否则全局默认；force=true 强制显示（答错场景用） */
function eff(qid,key,force){
  if(force) return 1;
  var v=ovGet(qid,key);
  return v===null? gDef(key) : v;
}
function gSet(key,val){
  if(key==='showAns') S.settings.showAns=val?true:false;
  else if(key==='showExp') S.settings.showExp=val?true:false;
  else if(key==='showWhy') S.settings.showWhy=val?true:false;
  else if(key==='showGl') S.settings.showGl=val?true:false;
  else if(key==='showRc') S.settings.showRc=val?true:false;
  else if(key==='showKw') S.settings.showKw=val?true:false;
  else if(key==='showTrap') S.settings.showTrap=val?true:false;
  save();
}
function scopeFilter(list){
  var sc=S.scope;
  if(sc==='undone') return list.filter(function(q){ return !S.answers[q.id]; });
  if(sc==='done') return list.filter(function(q){ return !!S.answers[q.id]; });
  if(sc==='wrong'){ return list.filter(function(q){ var r=wrcRec(q.id); if(!r || !r.n) return false; return S.wrongOnly? r.m!==1 : true; }); }
  if(sc==='fav') return list.filter(function(q){ return !!S.favs[q.id]; });
  if(sc==='marked') return list.filter(function(q){ return !!S.marks[q.id]; });
  if(sc==='know'){
    var kaid=S.know||'';
    if(!kaid) return [];
    return list.filter(function(q){
      if(kwAid(q)!==kaid) return false;
      if(!S.knowOnly) return true;
      var r=wrcRec(q.id);
      return !!(r && r.n && r.m!==1);
    });
  }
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
function chipHtml(label,on,cls,n,val){
  /* data-label 是给人看的文本，data-v 是给代码用的枚举值 —— 以前只写 label，
     背题范围片把中文写进 S.recFilter，筛选全落空（P9） */
  return '<button class="chip '+(cls||'')+(on?' on':'')+'" data-label="'+esc(label)+'"'+(val!=null?' data-v="'+esc(String(val))+'"':'')+'>'+esc(label)+(n!=null?'<span class="n">'+n+'</span>':'')+'</button>';
}
function countBy(field,val,list){
  var c=0; for(var i=0;i<list.length;i++){ if(list[i][field]===val) c++; } return c;
}
function renderChips(){
  var all=BANK;
  var th='', dh='', mh='';
  TYPES.forEach(function(t){ if(!countBy('t',t,all)) return; th+=chipHtml(t,!!S.types[t],'',countBy('t',t,all)); });
  DIFFS.forEach(function(d){ dh+=chipHtml(d,!!S.diffs[d], d==='基础'?'d-base':d==='进阶'?'d-mid':'d-hard', countBy('d',d,all)); });
  var modList = (SRC === 'org') ? ANCHOR.order : modsOf();
  modList.forEach(function(m){ mh+=chipHtml(m,!!S.mods[m],'',countBy('m',m,all)); });
  $('#typeChips').innerHTML=th;
  $('#diffChips').innerHTML=dh;
  $('#modChips').innerHTML=mh;
  var sh='';
  SCOPE_LABELS.forEach(function(p){
    sh+='<button class="chip'+(S.scope===p[0]?' on':'')+'" data-k="'+p[0]+'" data-label="'+esc(p[1])+'">'+esc(p[1])+(p[0]==='wrong'? '<span class="n">'+wrcOpenN()+'</span>':'')+'</button>';
  });
  if(S.scope==='know' && S.know){
    var kin=ANCHOR.map[S.know]||{n:S.know};
    sh+='<button class="chip on" data-k="know" data-label="知识点">'+esc('知识点：'+kin.n)+'</button>';
  }
  $('#scopeChips').innerHTML=sh;
  var sch='';
  sch+='<button class="chip'+(SRC==='main'?' on':'')+'" data-sid="main">'+esc(DATA.main.label)+'<span class="n">'+DATA.main.count+'</span></button>';
  sch+='<button class="chip'+(SRC==='org'?' on':'')+'" data-sid="org">'+esc(DATA.org.label)+'<span class="n">'+DATA.org.count+'</span></button>';
  var sc=$('#srcChips'); if(sc){ sc.innerHTML=sch;
    $$('#srcChips .chip').forEach(function(b){ b.onclick=function(){ setSrc(b.dataset.sid); }; });
  }
  var srcc=$('#srcCnt'); if(srcc) srcc.textContent=BANK.length+' 题';
  $$('#typeChips .chip').forEach(function(b){ b.onclick=function(){ toggle('types',b.dataset.label); }; });
  $$('#diffChips .chip').forEach(function(b){ b.onclick=function(){ toggle('diffs',b.dataset.label); }; });
  $$('#modChips .chip').forEach(function(b){ b.onclick=function(){ toggle('mods',b.dataset.label); }; });
  $$('#scopeChips .chip').forEach(function(b){ b.onclick=function(){ S.scope=scopeKey(b.dataset.k||b.dataset.label); S.idx=0; save(); renderChips(); refreshPool(); renderQ(); }; });
  $$('.ver-card').forEach(function(b){
    b.classList.toggle('on', S.ver===b.dataset.ver);
    b.onclick=function(){ S.ver=b.dataset.ver; S.idx=0; save(); renderChips(); refreshPool(); renderQ(); };
  });
  updateVerCounts();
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


/* ---------- render: question ---------- */
var SVG_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
var SVG_NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
var SVG_LEFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m15 18-6-6 6-6"/></svg>';
var SVG_RIGHT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m9 18 6-6-6-6"/></svg>';
var SVG_STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/></svg>';
var SVG_FLAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/></svg>';

function emptyHtml(){
  return '<div style="text-align:center;padding:60px 20px;color:var(--tx3)">'+
    '<div style="font-size:44px;margin-bottom:12px;opacity:.5">∅</div>'+
    '<div style="font-size:15px;font-weight:600;color:var(--tx2);margin-bottom:6px">当前筛选下没有题目</div>'+
    '<div style="font-size:13px">试试放宽题型、难度或模块，或者清空搜索词</div>'+
    '<div style="margin-top:18px"><button class="btn btn-gh" id="resetFilter">重置全部筛选</button></div>'+
  '</div>';
}

function optsHtml(q, rec, pending){
  if(q.t==='判断题'){
    var u = rec? rec.u : '';
    var cls1='jbtn'+(rec?' locked':'')+(rec? (q.a==='√'?' right':' wrong') : '');
    var cls2='jbtn'+(rec?' locked':'')+(rec? (q.a==='×'?' right':' wrong') : '');
    return '<div class="judge-row">'+
      '<button class="'+cls1+'" data-act="judge" data-k="√">'+SVG_OK+'<span>正确</span></button>'+
      '<button class="'+cls2+'" data-act="judge" data-k="×">'+SVG_NO+'<span>错误</span></button>'+
    '</div>';
  }
  var h='<div class="opts">';
  var keys=Object.keys(q.o);
  keys.forEach(function(k){
    var cls='opt';
    var mark='';
    if(rec){
      cls+=' locked';
      if(q.a.indexOf(k)>=0){ cls+=' right'; mark='<span class="mark" style="color:var(--ok)">正确答案</span>'; }
      if(rec.u.indexOf(k)>=0 && q.a.indexOf(k)<0){ cls+=' wrong'; mark='<span class="mark" style="color:var(--bad)">你选的</span>'; }
      if(rec.u.indexOf(k)>=0 && q.a.indexOf(k)>=0){ mark='<span class="mark" style="color:var(--ok)">你选的 ✓</span>'; }
    } else if(pending && pending[k]){ cls+=' sel'; }
    h+='<button class="'+cls+'" data-act="opt" data-k="'+k+'"><span class="k">'+k+'</span><span class="t">'+esc(q.o[k])+'</span>'+mark+'</button>';
  });
  h+='</div>';
  if(q.t==='多选题' && !rec){
    var n=pending?Object.keys(pending).length:0;
    h+='<div class="act-row"><button class="btn btn-pri" id="confirmBtn" data-act="confirm" '+(n?'':'disabled')+'>确认答案（已选 '+n+' 项）</button>'+
       '<span style="font-size:12px;color:var(--tx3)">多选题需选全才得分</span></div>';
  }
  return h;
}

function fbHtml(q, rec){
  if(!rec) return '';
  var ok=rec.ok;
  var shown = q.t==='判断题'? (q.a==='√'?'正确':'错误') : q.a;
  var yours = q.t==='判断题'? (rec.u==='√'?'正确':'错误') : rec.u;
  var h='<div class="fb '+(ok?'ok':'no')+'">';
  h+='<div class="fb-h">'+(ok?SVG_OK:SVG_NO)+(ok?'回答正确':'回答错误')+'</div>';
  h+='<div class="fb-ans">正确答案：<b class="a">'+esc(shown)+'</b>'+(ok?'':'　你的答案：<b class="u">'+esc(yours)+'</b>')+'</div>';
  /* 解析开关要跟题卡用同一口径（eff 支持本题/全局覆盖），否则同一道题两处显示不一致（P4） */
  if(eff(q.id, 'exp', !rec.ok) && q.e){ h+='<div class="fb-exp">'+esc(q.e)+'</div>'; }
  if(q.s){ h+='<div class="fb-src">答案来源：'+esc(q.s)+'</div>'; }
  h+='</div>';
  return h;
}

function renderQ(){
  /* 先算池子再渲染提示条：两个 sync 都要读 POOL.length，顺序反了会慢一帧 */
  refreshPool(true);
  syncKnowBar();
  syncWrongBar();
  var card=$('#qCard');
  $('#curNo').textContent = POOL.length? (S.idx+1) : 0;
  $('#poolTotal').textContent = POOL.length;
  $('#progBar').style.width = POOL.length? ((S.idx+1)/POOL.length*100)+'%' : '0%';
  renderSideStats();
  renderGrid();
  var q=POOL[S.idx];
  if(!q){ card.innerHTML=emptyHtml(); var rf=$('#resetFilter'); if(rf) rf.onclick=resetFilters; return; }
  var rec=answerOf(q);
  var pend=S.pending? S.pending[q.id] : null;
  var h='<div class="q-meta">';
  h+='<span class="badge '+TYPE_CLS[q.t]+'">'+q.t+'</span>';
  h+='<span class="badge '+DIFF_CLS[q.d]+'">'+q.d+'</span>';
  h+='<span class="badge b-mod">'+q.m+'</span>';
  h+='<span class="b-no">第 '+q.no+' 题 · 题库序号 '+q.id+'</span>';
  h+='</div>';
  h+='<div class="q-stem">'+fmtStem(q.q)+'</div>';
  h+=optsHtml(q, rec, pend);
  h+='<div class="act-row">';
  h+='<button class="btn btn-gh btn-sm'+(S.favs[q.id]?' on':'')+'" data-act="fav">'+SVG_STAR+'收藏</button>';
  h+='<button class="btn btn-gh btn-sm'+(S.marks[q.id]?' on':'')+'" data-act="mark">'+SVG_FLAG+'标记</button>';
  if(rec) h+='<button class="btn btn-gh btn-sm" data-act="redo">重做本题</button>';
  h+='<div class="spacer"></div>';
  h+='<span style="font-size:12px;color:var(--tx3)">难度值 '+q.sc+'</span>';
  h+='</div>';
  h+=fbHtml(q, rec);
  h+='<div class="nav-row">';
  h+='<button class="btn btn-gh" data-act="prev">'+SVG_LEFT+'上一题</button>';
  h+='<button class="btn btn-pri" data-act="next">下一题'+SVG_RIGHT+'</button>';
  h+='</div>';
  card.innerHTML=h;
  /* 知识点练习：池子练完就弹返回提示（必须在题卡渲染之后插入，否则插位找不到） */
  syncKnowDone();
}

function renderGrid(){
  var h='';
  for(var i=0;i<POOL.length;i++){
    var q=POOL[i], a=S.answers[q.id], cls='gn';
    if(i===S.idx) cls+=' cur';
    if(a) cls+= a.ok?' ok':' no';
    if(S.marks[q.id]) cls+=' mk';
    h+='<button class="'+cls+'" data-i="'+i+'">'+(i+1)+'</button>';
  }
  $('#gridN').innerHTML=h;
}

/* ---------- actions ---------- */
function commit(q,u){
  var ok=judge(q,u);
  S.answers[q.id]={u:u, ok:ok, t:Date.now()};
  if(S.pending) delete S.pending[q.id];
  logAnswer(q, ok);
  save(); renderQ();
  if(S.settings.autoNext && ok){
    /* 480ms 内用户可能已经手动翻走或切了视图，别把他拽回去（P26） */
    var atIdx=S.idx;
    setTimeout(function(){ if(S.view==='practice' && S.idx===atIdx) nextQ(); }, 480);
  }
}
function nextQ(){
  if(S.idx<POOL.length-1){ S.idx++; renderQ(); scrollTop(); }
  else toast('已经是最后一题');
}
function prevQ(){
  if(S.idx>0){ S.idx--; renderQ(); scrollTop(); }
  else toast('已经是第一题');
}
function scrollTop(){ var m=$('#main'); if(m.scrollTop>120) m.scrollTo({top:0,behavior:'smooth'}); }

function resetFilters(){
  S.ver='all'; S.scope='all'; S.query=''; S.idx=0;
  TYPES.forEach(function(t){ S.types[t]=1; });
  DIFFS.forEach(function(d){ S.diffs[d]=1; });
  modsOf().forEach(function(m){ S.mods[m]=1; });
  $('#searchInput').value='';
  save(); renderChips(); refreshPool(); renderQ();
}

function bindCard(){
  $('#qCard').addEventListener('click', function(e){
    var b=e.target.closest('[data-act]'); if(!b) return;
    var act=b.dataset.act, q=POOL[S.idx];
    if(!q) return;
    if(act==='opt'){
      var rec=answerOf(q);
      if(rec) return;
      if(q.t==='多选题'){
        if(!S.pending) S.pending={};
        var p=S.pending[q.id]||(S.pending[q.id]={});
        var k=b.dataset.k;
        if(p[k]) delete p[k]; else p[k]=1;
        $$('#qCard .opt').forEach(function(x){ x.classList.toggle('sel', !!p[x.dataset.k]); });
        var cb=$('#confirmBtn'); if(cb){ var n=Object.keys(p).length; cb.disabled=!n; cb.textContent='确认答案（已选 '+n+' 项）'; }
      } else {
        commit(q, b.dataset.k);
      }
    } else if(act==='confirm'){
      var pp=S.pending[q.id]||{};
      var keys=Object.keys(pp).sort().join('');
      if(!keys){ toast('先选选项'); return; }
      commit(q, keys);
    } else if(act==='judge'){
      if(answerOf(q)) return;
      commit(q, b.dataset.k);
    } else if(act==='fav'){
      if(S.favs[q.id]) delete S.favs[q.id]; else S.favs[q.id]=1;
      save(); renderQ(); renderChips();
    } else if(act==='mark'){
      if(S.marks[q.id]) delete S.marks[q.id]; else S.marks[q.id]=1;
      save(); renderQ();
    } else if(act==='redo'){
      delete S.answers[q.id]; save(); renderQ();
    } else if(act==='next'){ nextQ(); }
    else if(act==='prev'){ prevQ(); }
  });
  $('#gridN').addEventListener('click', function(e){
    var b=e.target.closest('[data-i]'); if(!b) return;
    S.idx=parseInt(b.dataset.i,10); renderQ(); scrollTop();
  });
}


/* ---------- exam ---------- */
var PRESETS_MAIN=[
  {id:'gd', name:'广东省题库样卷', desc:'单选 100 + 多选 40 + 判断 60，共 200 题，120 分钟。广东省题库公开样题的结构。', time:120, cfg:{'单选题':100,'多选题':40,'判断题':60}},
  {id:'org', name:'机构机考卷', desc:'单选 80 + 多选 10 + 判断 10，共 100 题，90 分钟。广东多数培训机构执行的配比。', time:90, cfg:{'单选题':80,'多选题':10,'判断题':10}},
  {id:'nat', name:'国标模拟卷', desc:'判断 40 + 单选 140 + 多选 10，共 190 题，90 分钟。国家认定资料包自带模拟卷的结构。', time:90, cfg:{'判断题':40,'单选题':140,'多选题':10}},
  {id:'quick', name:'快速自测', desc:'判断 10 + 单选 15 + 多选 5，共 30 题，20 分钟。碎片时间用。', time:20, cfg:{'判断题':10,'单选题':15,'多选题':5}}
];
var PRESETS_ORG=[
  {id:'org', name:'机构机考卷', desc:'单选 80 + 多选 20，共 100 题，90 分钟。机构题库只有这两种题型，按实际配比出卷。', time:90, cfg:{'单选题':80,'多选题':20}},
  {id:'gd', name:'省样卷（去判断版）', desc:'单选 100 + 多选 40，共 140 题，120 分钟。广东省样卷去掉判断题后的结构。', time:120, cfg:{'单选题':100,'多选题':40}},
  {id:'full', name:'全库抽样卷', desc:'单选 60 + 多选 40，共 100 题，90 分钟。从 610 题里随机抽。', time:90, cfg:{'单选题':60,'多选题':40}},
  {id:'quick', name:'快速自测', desc:'单选 15 + 多选 5，共 20 题，20 分钟。碎片时间用。', time:20, cfg:{'单选题':15,'多选题':5}}
];
function presetsFor(src){ return src==='org' ? PRESETS_ORG : PRESETS_MAIN; }
var examPreset='gd', examPresetOrg='org', examUsePool=false, examShuffle=true;
function curPresets(){
  var ps=presetsFor(SRC);
  var want = SRC==='org' ? examPresetOrg : examPreset;
  for(var i=0;i<ps.length;i++){ if(ps[i].id===want) return ps; }
  return ps;
}
function setPreset(id){
  if(SRC==='org') examPresetOrg=id; else examPreset=id;
}

function shuffleArr(a){
  for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
function renderExamSetup(){
  var h='';
  var ps=curPresets();
  ps.forEach(function(p){
    var total=0; for(var k in p.cfg) total+=p.cfg[k];
    var curId = SRC==='org' ? examPresetOrg : examPreset;
    /* 高亮只看 curId 一处：以前内联 style 又看 examPreset，机构题库下会出现两张卡同时高亮（P2） */
    h+='<button class="setup-card'+(curId===p.id?' on':'')+'" data-preset="'+p.id+'">';
    h+='<h4>'+p.name+'</h4>';
    h+='<p>'+p.desc+'</p>';
    h+='<div class="cfg">'+total+' 题 · '+p.time+' 分钟</div>';
    h+='</button>';
  });
  $('#setupGrid').innerHTML=h;
  $$('#setupGrid .setup-card').forEach(function(b){
    b.onclick=function(){ setPreset(b.dataset.preset); renderExamSetup(); };
  });
}

function buildPaper(preset, source){
  var paper=[];
  Object.keys(preset.cfg).forEach(function(t){
    var want=preset.cfg[t];
    var list=source.filter(function(q){ return q.t===t; });
    shuffleArr(list);
    paper=paper.concat(list.slice(0, Math.min(want, list.length)));
  });
  if(examShuffle) shuffleArr(paper);
  return paper;
}

function startExam(){
  var p=null, ps=curPresets();
  var curId = SRC==='org' ? examPresetOrg : examPreset;
  for(var i=0;i<ps.length;i++){ if(ps[i].id===curId) p=ps[i]; }
  if(!p) p=ps[0];
  if(!p) return;
  var src=examUsePool? POOL.slice() : BANK.slice();
  if(!src.length){ toast('当前筛选池为空'); return; }
  var paper=buildPaper(p, src);
  if(!paper.length){ toast('题源不足'); return; }
  S.exam={ preset:p, paper:paper, ans:{}, idx:0, left:p.time*60, usePool:examUsePool };
  $('#examSetup').classList.add('hidden');
  $('#examResult').classList.add('hidden');
  $('#examRun').classList.remove('hidden');
  $('#examMeta').innerHTML='<b>'+p.name+'</b> · '+paper.length+' 题 · 满分 100 分';
  renderExamQ(); renderExamGrid();
  clearInterval(S.exam.timer);
  S.exam.timer=setInterval(tickExam, 1000);
  updateExamTimer();
  scrollTop();
}
function tickExam(){
  if(!S.exam) return;
  S.exam.left--;
  updateExamTimer();
  if(S.exam.left<=0){ toast('时间到，自动交卷'); submitExam(true); }
}
function updateExamTimer(){
  var t=$('#examTimer'); if(!t||!S.exam) return;
  t.textContent=fmtTime(S.exam.left);
  t.classList.toggle('warn', S.exam.left<=300);
}
function renderExamQ(){
  var ex=S.exam; if(!ex) return;
  var q=ex.paper[ex.idx];
  var card=$('#examCard');
  var u=ex.ans[q.id]||'';
  var h='<div class="q-meta">';
  h+='<span class="badge '+TYPE_CLS[q.t]+'">'+q.t+'</span>';
  h+='<span class="b-no">第 '+(ex.idx+1)+' / '+ex.paper.length+' 题</span>';
  h+='</div>';
  h+='<div class="q-stem">'+fmtStem(q.q)+'</div>';
  if(q.t==='判断题'){
    h+='<div class="judge-row">';
    h+='<button class="jbtn'+(u==='√'?' sel':'')+'" data-act="j" data-k="√" style="'+(u==='√'?'border-color:var(--pri);background:var(--pri-soft);color:var(--pri)':'')+'">'+SVG_OK+'<span>正确</span></button>';
    h+='<button class="jbtn'+(u==='×'?' sel':'')+'" data-act="j" data-k="×" style="'+(u==='×'?'border-color:var(--pri);background:var(--pri-soft);color:var(--pri)':'')+'">'+SVG_NO+'<span>错误</span></button>';
    h+='</div>';
  } else {
    h+='<div class="opts">';
    Object.keys(q.o).forEach(function(k){
      var sel=u.indexOf(k)>=0;
      h+='<button class="opt'+(sel?' sel':'')+'" data-act="o" data-k="'+k+'"><span class="k">'+k+'</span><span class="t">'+esc(q.o[k])+'</span></button>';
    });
    h+='</div>';
    if(q.t==='多选题'){ h+='<div style="margin-top:11px;font-size:12.5px;color:var(--tx3)">多选题：可多选，交卷后统一判分</div>'; }
  }
  h+='<div class="nav-row">';
  h+='<button class="btn btn-gh" data-act="p">'+SVG_LEFT+'上一题</button>';
  h+='<button class="btn btn-gh" data-act="n">下一题'+SVG_RIGHT+'</button>';
  h+='</div>';
  card.innerHTML=h;
  var a=Object.keys(ex.ans).length;
  $('#examAnswered').textContent='已答 '+a+' / '+ex.paper.length;
}
function renderExamGrid(){
  var ex=S.exam; if(!ex) return;
  var h='';
  for(var i=0;i<ex.paper.length;i++){
    var q=ex.paper[i], cls='gn';
    if(i===ex.idx) cls+=' cur';
    /* 考试中还没判分，「已答」不能用答对的绿色（P12） */
    if(ex.ans[q.id]) cls+=' done';
    h+='<button class="'+cls+'" data-i="'+i+'">'+(i+1)+'</button>';
  }
  $('#examGrid').innerHTML=h;
}
function bindExam(){
  $('#examCard').addEventListener('click', function(e){
    var b=e.target.closest('[data-act]'); if(!b||!S.exam) return;
    var act=b.dataset.act, ex=S.exam, q=ex.paper[ex.idx];
    if(act==='o'){
      var u=ex.ans[q.id]||'';
      var k=b.dataset.k;
      if(q.t==='多选题'){
        if(u.indexOf(k)>=0){ u=u.replace(k,''); } else { u+=k; }
        u=u.split('').sort().join('');
        if(u) ex.ans[q.id]=u; else delete ex.ans[q.id];
      } else {
        ex.ans[q.id]=k;
      }
      renderExamQ(); renderExamGrid();
      /* 150ms 内用户可能自己点了答题卡换题，只在还停在原题时才自动跳（P3） */
      if(q.t!=='多选题' && ex.idx<ex.paper.length-1){ var f3=ex.idx; setTimeout(function(){ if(S.exam && S.exam.idx===f3){ S.exam.idx++; renderExamQ(); renderExamGrid(); } }, 150); }
    } else if(act==='j'){
      ex.ans[q.id]=b.dataset.k;
      renderExamQ(); renderExamGrid();
      if(ex.idx<ex.paper.length-1){ var f4=ex.idx; setTimeout(function(){ if(S.exam && S.exam.idx===f4){ S.exam.idx++; renderExamQ(); renderExamGrid(); } }, 150); }
    } else if(act==='n'){ if(ex.idx<ex.paper.length-1){ ex.idx++; renderExamQ(); renderExamGrid(); } }
    else if(act==='p'){ if(ex.idx>0){ ex.idx--; renderExamQ(); renderExamGrid(); } }
  });
  $('#examGrid').addEventListener('click', function(e){
    var b=e.target.closest('[data-i]'); if(!b||!S.exam) return;
    S.exam.idx=parseInt(b.dataset.i,10); renderExamQ(); renderExamGrid();
  });
  $('#startExam').onclick=startExam;
  $('#examOptShuffle').onclick=function(){ examShuffle=!examShuffle; this.textContent='题目乱序：'+(examShuffle?'开':'关'); };
  $('#examOptPool').onclick=function(){ examUsePool=!examUsePool; this.textContent='题源：'+(examUsePool?'当前筛选池':'全库'); };
  $('#examSubmit').onclick=function(){
    if(!S.exam) return;
    var a=Object.keys(S.exam.ans).length, t=S.exam.paper.length;
    if(a<t && !confirm('还有 '+(t-a)+' 题未作答，确定交卷？')) return;
    submitExam(false);
  };
  $('#examQuit').onclick=function(){
    if(!S.exam) return;
    if(!confirm('退出后本次作答不保存，确定？')) return;
    clearInterval(S.exam.timer); S.exam=null;
    $('#examRun').classList.add('hidden'); $('#examSetup').classList.remove('hidden');
  };
}
function submitExam(auto){
  var ex=S.exam; if(!ex) return;
  clearInterval(ex.timer);
  var right=0, byType={}, wrong=[];
  ex.paper.forEach(function(q){
    var u=ex.ans[q.id]||'';
    var ok=judge(q,u);
    if(ok) right++;
    var bt=byType[q.t]||(byType[q.t]={n:0,ok:0});
    bt.n++; if(ok) bt.ok++;
    if(!ok) wrong.push({q:q, u:u});
    /* 只在真正作答时落记录：未作答的题只在本卷计错，不改练习记录、不进错题本、不清已掌握 */
    if(u){
      S.answers[q.id]={u:u, ok:ok, t:Date.now()};
      logAnswer(q, ok);
    }
  });
  save();
  var total=ex.paper.length;
  /* 按题型权重折算（判断题 0.5 / 单选 1 / 多选 1.5），和知识点页的分值口径一致；
     直接按题数折算会让 40 道判断题的权重虚高（P13） */
  var wSum=0, wOk=0;
  ex.paper.forEach(function(q){
    var w=KW_W[q.t]||1; wSum+=w;
    if(judge(q, ex.ans[q.id]||'')) wOk+=w;
  });
  var score = wSum? Math.round(wOk/wSum*1000)/10 : 0;
  var used=ex.preset.time*60-ex.left;
  var pass=score>=60;
  var circ=2*Math.PI*56;
  var off=circ*(1-score/100);
  var h='<div class="result-hero">';
  h+='<div class="score-ring"><svg width="132" height="132">';
  h+='<circle cx="66" cy="66" r="56" fill="none" stroke="var(--line)" stroke-width="11"/>';
  h+='<circle cx="66" cy="66" r="56" fill="none" stroke="'+(pass?'var(--ok)':'var(--bad)')+'" stroke-width="11" stroke-linecap="round" stroke-dasharray="'+circ.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'"/>';
  h+='</svg><div class="val" style="color:'+(pass?'var(--ok)':'var(--bad)')+'">'+score+'</div></div>';
  h+='<h2>'+(pass?'合格':'未达合格线')+'</h2>';
  h+='<p>'+ex.preset.name+' · 用时 '+fmtTime(used)+(auto?' · 时间到自动交卷':'')+'</p>';
  h+='<p style="font-size:12px;color:var(--tx3)">分数按题型权重折算：判断题 0.5 分/题、单选题 1 分/题、多选题 1.5 分/题</p>';
  h+='<div class="res-grid">';
  h+='<div class="res-item"><div class="v" style="color:var(--ok)">'+right+'</div><div class="l">答对</div></div>';
  h+='<div class="res-item"><div class="v" style="color:var(--bad)">'+(total-right)+'</div><div class="l">答错/未答</div></div>';
  h+='<div class="res-item"><div class="v">'+Math.round(right/total*100)+'%</div><div class="l">正确率</div></div>';
  h+='<div class="res-item"><div class="v">'+total+'</div><div class="l">总题数</div></div>';
  h+='</div></div>';
  h+='<div class="card"><h2>分题型</h2><div class="sub">看清楚哪一类丢分</div>';
  Object.keys(byType).forEach(function(t){
    var b=byType[t], pc=Math.round(b.ok/b.n*100);
    h+='<div class="mod-row"><div class="nm">'+t+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':'var(--bad)')+'"></i></div><div class="pc">'+b.ok+'/'+b.n+'</div></div>';
  });
  h+='</div>';
  h+='<div class="card"><h2>错题回顾（'+wrong.length+'）</h2><div class="sub">答错的题已进错题本；未作答的只在本卷计错，不计入错题本</div>';
  if(!wrong.length){ h+='<div style="color:var(--tx3);font-size:13px;padding:8px 0">全对，没有错题。</div>'; }
  wrong.slice(0,60).forEach(function(w){
    var q=w.q;
    var shown=q.t==='判断题'? (q.a==='√'?'正确':'错误') : q.a;
    h+='<div style="padding:11px 0;border-bottom:1px solid var(--line)">';
    h+='<div style="font-size:13.5px;line-height:1.6;margin-bottom:5px"><span class="badge '+TYPE_CLS[q.t]+'" style="margin-right:6px">'+q.t+'</span>'+esc(q.q)+'</div>';
    h+='<div style="font-size:12.5px;color:var(--tx3)">正确答案 <b style="color:var(--ok)">'+esc(shown)+'</b>'+(w.u?'　你的答案 <b style="color:var(--bad)">'+esc(w.u)+'</b>':'　未作答')+'</div>';
    if(q.e) h+='<div style="font-size:12.5px;color:var(--tx2);margin-top:4px;line-height:1.6">'+esc(q.e)+'</div>';
    h+='</div>';
  });
  h+='</div>';
  h+='<div style="display:flex;gap:9px;flex-wrap:wrap"><button class="btn btn-pri" id="examAgain">再考一次</button><button class="btn btn-gh" id="examBack">返回选卷</button></div>';
  $('#examResult').innerHTML=h;
  $('#examResult').classList.remove('hidden');
  $('#examRun').classList.add('hidden');
  $('#examAgain').onclick=function(){ startExam(); };
  $('#examBack').onclick=function(){
    S.exam=null;
    $('#examResult').classList.add('hidden'); $('#examSetup').classList.remove('hidden');
    renderExamSetup();
  };
  S.exam=null;
  renderSideStats(); renderStats();
}

/* ---------- stats ---------- */
function renderStats(){
  var all=BANK.length, done=0, ok=0, wrong=0, fav=0;
  /* 两个题库题号会重号，跨库混算会让「已作答 / 覆盖进度」超过 100%（P6） */
  var curIds={}; BANK.forEach(function(q){ curIds[String(q.id)]=1; });
  for(var k in S.answers){ if(!curIds[String(k)]) continue; done++; if(S.answers[k].ok) ok++; else wrong++; }
  fav=0; BANK.forEach(function(q){ if(S.favs[q.id]) fav++; });
  var today=todayKey(), todayN=0;
  for(var k2 in S.answers){
    if(!curIds[String(k2)]) continue;
    var d=new Date(S.answers[k2].t||0);
    if(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())===today) todayN++;
  }
  var h='';
  h+='<div><div class="v">'+done+'<span style="font-size:13px;color:var(--tx3);font-weight:500"> / '+all+'</span></div><div class="l">已作答</div></div>';
  h+='<div><div class="v" style="color:var(--ok)">'+(done?Math.round(ok/done*100):0)+'%</div><div class="l">总正确率</div></div>';
  h+='<div><div class="v" style="color:var(--bad)">'+wrcOpenN()+'</div><div class="l">未掌握错题</div></div>';
  h+='<div><div class="v" style="color:var(--warn)">'+fav+'</div><div class="l">收藏</div></div>';
  h+='<div><div class="v">'+todayN+'</div><div class="l">今日作答</div></div>';
  h+='<div><div class="v">'+(all? Math.min(100, Math.round(done/all*100)) : 0)+'%</div><div class="l">覆盖进度</div></div>';
  $('#statsKv').innerHTML=h;

  var mh='';
  modsOf().forEach(function(m){
    var n=0, o=0;
    BANK.forEach(function(q){ if(q.m===m){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    mh+='<div class="mod-row"><div class="nm">'+m+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  $('#statsMod').innerHTML=mh;

  var th='';
  [['判断题','t'],['单选题','t'],['多选题','t']].forEach(function(pair){});
  TYPES.forEach(function(t){
    var n=0,o=0;
    BANK.forEach(function(q){ if(q.t===t){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    th+='<div class="mod-row"><div class="nm">'+t+'</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  DIFFS.forEach(function(d){
    var n=0,o=0;
    BANK.forEach(function(q){ if(q.d===d){ var a=S.answers[q.id]; if(a){ n++; if(a.ok) o++; } } });
    var pc=n?Math.round(o/n*100):0;
    th+='<div class="mod-row"><div class="nm">'+d+'题</div><div class="bar"><i style="width:'+pc+'%;background:'+(pc>=80?'var(--ok)':pc>=60?'var(--warn)':n?'var(--bad)':'var(--line2)')+'"></i></div><div class="pc">'+(n?o+'/'+n+' · '+pc+'%':'未作答')+'</div></div>';
  });
  $('#statsType').innerHTML=th;

  var wl=wrcOpenIds();
  wl.sort(function(a,b){ var ra=wrcRec(a)||{}, rb=wrcRec(b)||{}; return (rb.l||0)-(ra.l||0); });
  var wh='';
  if(!wl.length){ wh='<div style="color:var(--tx3);font-size:13px;padding:6px 0">还没有错题。答错的题会自动进这里。</div>'; }
  wl.slice(0,40).forEach(function(id){
    var q=null; for(var i=0;i<BANK.length;i++){ if(String(BANK[i].id)===String(id)){ q=BANK[i]; break; } }
    if(!q) return;
    wh+='<div style="padding:10px 0;border-bottom:1px solid var(--line);display:flex;gap:10px;align-items:flex-start">';
    wh+='<button class="btn btn-gh btn-sm" data-jump="'+q.id+'" style="flex:none">跳转</button>';
    wh+='<div style="min-width:0"><div style="font-size:13.5px;line-height:1.6">'+esc(q.q.slice(0,90))+(q.q.length>90?'…':'')+'</div>';
    var _r=wrcRec(q.id)||{};
    wh+='<div style="font-size:12px;color:var(--tx3);margin-top:3px">'+q.t+' · '+q.m+' · '+q.d+'　错 <b style="color:var(--bad)">'+(_r.n||0)+'</b> 次　正确答案 <b style="color:var(--ok)">'+esc(q.a)+'</b></div></div>';
    wh+='</div>';
  });
  $('#statsWrong').innerHTML=wh;
  renderHeat(); renderAnchorStats(); renderLog();
  $$('#statsWrong [data-jump]').forEach(function(b){
    b.onclick=function(){
      /* 题号可能是字符串（机构题库），parseInt 会把 id 改坏、严格比较也永远不相等（P20） */
      var idStr=String(b.dataset.jump);
      S.view='practice'; setView('practice');
      S.ver='all'; S.scope='all'; S.query='';
      TYPES.forEach(function(t){ S.types[t]=1; });
      DIFFS.forEach(function(d){ S.diffs[d]=1; });
      modsOf().forEach(function(m){ S.mods[m]=1; });
      $('#searchInput').value='';
      renderChips(); refreshPool();
      var hit=-1;
      for(var i=0;i<POOL.length;i++){ if(String(POOL[i].id)===idStr){ hit=i; break; } }
      if(hit<0){ toast('这道题不在当前题库源里（可能属于另一套题库，先切换题库源）'); return; }
      S.idx=hit;
      renderQ(); scrollTop();
    };
  });
}

/* ---------- settings ---------- */
function openSettings(){
  var h='<h3>设置</h3><p>所有数据只存在本机浏览器，不上传任何服务器。</p>';
  h+='<div class="set-item"><span>显示解析</span><div class="switch'+(S.settings.showExp?' on':'')+'" data-set="showExp"></div></div>';
  h+='<div class="set-item"><span>答对后自动跳下一题</span><div class="switch'+(S.settings.autoNext?' on':'')+'" data-set="autoNext"></div></div>';
  h+='<div class="set-item"><span>题目乱序</span><div class="switch'+(S.shuffle?' on':'')+'" data-set="shuffle"></div></div>';
  h+='<div style="display:flex;gap:9px;margin-top:18px;flex-wrap:wrap">';
  h+='<button class="btn btn-gh btn-sm" id="expBtn">导出进度</button>';
  h+='<button class="btn btn-gh btn-sm" id="impBtn">导入进度</button>';
  h+='<button class="btn btn-gh btn-sm" id="clrBtn" style="color:var(--bad)">清空进度</button>';
  h+='</div>';
  h+='<div class="row" style="margin-top:18px"><button class="btn btn-pri" id="modalClose">完成</button></div>';
  h+='<input type="file" id="impFile" accept=".json" style="display:none">';
  modal(h);
  $$('#modalBox .switch').forEach(function(sw){
    sw.onclick=function(){
      var k=sw.dataset.set;
      /* 换序后仍停在旧题号会指着另一道题（P35）：归零重排 */
      if(k==='shuffle'){ S.shuffle=!S.shuffle; sw.classList.toggle('on',S.shuffle); S.idx=0; refreshPool(false); renderQ(); }
      else { S.settings[k]=!S.settings[k]; sw.classList.toggle('on',!!S.settings[k]); renderQ(); }
      save();
    };
  });
  $('#modalClose').onclick=closeModal;
  $('#expBtn').onclick=function(){
    /* 导出要能还原「当前状态」，不只是作答记录：以前漏了题库源、筛选、偏好、错题本与知识点视图状态（P17） */
    var data={
      v:3, exportAt:new Date().toISOString(), src:S.src,
      theme:S.theme, ver:S.ver, scope:S.scope, shuffle:S.shuffle,
      types:S.types, diffs:S.diffs, mods:S.mods, recFilter:S.recFilter,
      answers:S.answers, marks:S.marks, favs:S.favs, settings:S.settings,
      log:S.log, srs:S.srs, ovr:S.ovr,
      wrc:S.wrc, wrcV:S.wrcV,
      wrongSort:S.wrongSort, wrongOnly:S.wrongOnly, wrongMode:S.wrongMode, wrongPer:S.wrongPer, wrongPage:S.wrongPage,
      know:S.know, knowTier:S.knowTier, knowSort:S.knowSort
    };
    var blob=new Blob([JSON.stringify(data)], {type:'application/json'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='刷题进度-'+todayKey()+'.json';
    a.click();
    toast('已导出');
  };
  $('#impBtn').onclick=function(){ $('#impFile').click(); };
  $('#impFile').onchange=function(e){
    var f=e.target.files[0]; if(!f) return;
    var r=new FileReader();
    r.onload=function(){
      try{
        var o=JSON.parse(r.result);
        /* 导入是「合并」不是「覆盖」：别把本机已有的流水冲掉（P18）。
           同题作答取时间更新的那份，标记/收藏取并集，流水去重后按时间合并。 */
        if(o.answers && typeof o.answers==='object'){
          for(var ak in o.answers){
            var ina=o.answers[ak], cur=S.answers[ak];
            if(!ina) continue;
            if(!cur || (ina.t||0) >= (cur.t||0)) S.answers[ak]=ina;
          }
        }
        if(o.marks) for(var mk in o.marks){ if(o.marks[mk]) S.marks[mk]=1; }
        if(o.favs) for(var fk in o.favs){ if(o.favs[fk]) S.favs[fk]=1; }
        if(o.settings) for(var k in o.settings) S.settings[k]=o.settings[k];
        if(o.log && o.log.length){
          var seenLog={}, mergedLog=[];
          (S.log||[]).concat(o.log).forEach(function(e){
            if(!e || e.id===undefined) return;
            var lk=(e.t||0)+'|'+e.id+'|'+(e.ok?1:0);
            if(seenLog[lk]) return; seenLog[lk]=1; mergedLog.push(e);
          });
          mergedLog.sort(function(a,b){ return (a.t||0)-(b.t||0); });
          S.log = mergedLog.slice(-3000);
        }
        if(o.srs && typeof o.srs==='object'){
          for(var sk in o.srs){
            var ins=o.srs[sk], cs=S.srs[sk];
            if(!cs || (ins && (ins.due||0) > (cs.due||0))) S.srs[sk]=ins;
          }
        }
        if(o.theme==='light'||o.theme==='dark') S.theme=o.theme;
        if(o.src==='main'||o.src==='org') S.src=o.src;
        if(o.scope) S.scope=scopeKey(o.scope);
        if(typeof o.shuffle==='boolean') S.shuffle=o.shuffle;
        ['types','diffs','mods'].forEach(function(fk2){ if(o[fk2] && typeof o[fk2]==='object') S[fk2]=o[fk2]; });
        if(o.ovr && typeof o.ovr==='object') S.ovr=Object.assign({}, S.ovr||{}, o.ovr);
        if(o.wrongMode==='list'||o.wrongMode==='card'||o.wrongMode==='page') S.wrongMode=o.wrongMode;
        if(typeof o.wrongPer==='number' && [5,10,20].indexOf(o.wrongPer)>=0) S.wrongPer=o.wrongPer;
        if(typeof o.knowTier==='string') S.knowTier=o.knowTier;
        if(o.wrc && typeof o.wrc==='object'){ for(var wk in o.wrc){ var wr=o.wrc[wk]; if(!wr||!(wr.n>0)) continue; var wc=wrcRec(wk,true); wc.n=Math.max(wc.n||0,wr.n||0); wc.c=Math.max(wc.c||0,wr.c||0); wc.s=wr.s||0; wc.l=Math.max(wc.l||0,wr.l||0); wc.f=wc.f||wr.f||0; if(wr.m===1) wc.m=1; } S.wrcV=2; }
        save(); renderChips(); refreshPool(); renderQ(); renderStats(); closeModal(); toast('导入成功');
      }catch(err){ toast('文件格式不对'); }
    };
    r.readAsText(f);
  };
  $('#clrBtn').onclick=function(){
    if(!confirm('清空全部作答记录、学习流水、错题本、复习排期、收藏与标记？不可恢复。')) return;
    /* 以前只清四样，学习流水与复习排期留着，统计页的数字和状态会对不上（P19） */
    S.answers={}; S.marks={}; S.favs={}; S.wrc={}; S.wrcV=2;
    S.log=[]; S.srs={}; S.ovr={};
    if(S.pending) S.pending={};
    if(S.rpending) S.rpending={};
    if(S.wpending) S.wpending={};
    save();
    renderChips(); refreshPool(); renderQ(); renderStats(); closeModal(); toast('已清空');
  };
}

/* ---------- theme / view ---------- */
function applyTheme(){
  document.documentElement.setAttribute('data-theme', S.theme);
}
function setView(v){
  S.view=v;
  $$('#modeSeg button').forEach(function(b){ b.classList.toggle('on', b.dataset.view===v); });
  ['practice','recite','exam','stats','know','wrong','kw','sprint'].forEach(function(x){
    var el=$('#view-'+x); if(el) el.classList.toggle('on', x===v);
  });
  if(v==='stats') renderStats();
  if(v==='recite') renderRecite();
  if(v==='exam') renderExamSetup();
  if(v==='know') renderKnow();
  if(v==='kw') renderKw();
  if(v==='sprint') renderSprint();
  else if(typeof spPlayStop==='function') spPlayStop();
  if(v==='wrong') renderWrong();
  $('#main').scrollTop=0;
}
function bindHeader(){
  $$('#modeSeg button').forEach(function(b){ b.onclick=function(){ setView(b.dataset.view); }; });
  $('#themeBtn').onclick=function(){
    S.theme = S.theme==='dark'?'light':'dark';
    applyTheme(); save();
  };
  $('#setBtn').onclick=openSettings;
  $('#modalBg').onclick=function(e){ if(e.target.id==='modalBg') closeModal(); };
  $('#menuBtn').onclick=function(){ $('#sidebar').classList.toggle('on'); };
  $('#main').addEventListener('click', function(e){
    if(window.innerWidth<=980 && $('#sidebar').classList.contains('on') && !e.target.closest('#sidebar')){
      $('#sidebar').classList.remove('on');
    }
  });
}
function bindSearch(){
  var t=null;
  $('#searchInput').addEventListener('input', function(e){
    clearTimeout(t);
    var v=e.target.value.trim();
    t=setTimeout(function(){ S.query=v; S.idx=0; refreshPool(); renderQ(); }, 220);
  });
}
function bindKeyboard(){
  document.addEventListener('keydown', function(e){
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    if(S.view==='wrong' && (S.wrongMode||'card')!=='list'){
      var kw=e.key;
      if((S.wrongMode||'card')==='page'){
        /* 分页模式是「一屏多题」，方向键只翻页；键盘作答没有唯一目标题，直接忽略（P10） */
        if(kw==='ArrowRight'){ e.preventDefault(); wrcPageGo(1); return; }
        if(kw==='ArrowLeft'){ e.preventDefault(); wrcPageGo(-1); return; }
        return;
      }
      var ids=wrcFiltered();
      var qw=ids[S.wrongIdx]? findQ(ids[S.wrongIdx]) : null;
      if(kw==='ArrowRight'||kw==='Enter'){ e.preventDefault(); wrcOpen((S.wrongIdx||0)+1); return; }
      if(kw==='ArrowLeft'){ e.preventDefault(); wrcOpen((S.wrongIdx||0)-1); return; }
      if(!qw || S.answers[qw.id]) return;
      if(qw.t==='判断题'){ if(kw==='1') wrcCommit(qw,'√'); else if(kw==='2') wrcCommit(qw,'×'); return; }
      var ks0=Object.keys(qw.o||{}), ix=-1;
      if(/^[1-9]$/.test(kw)) ix=parseInt(kw,10)-1;
      else if(/^[a-eA-E]$/.test(kw)) ix=kw.toUpperCase().charCodeAt(0)-65;
      if(ix<0||ix>=ks0.length) return;
      var kk0=ks0[ix];
      if(qw.t==='多选题'){
        if(!S.rpending) S.rpending={};
        var pp0=S.rpending[qw.id]||(S.rpending[qw.id]={});
        if(pp0[kk0]) delete pp0[kk0]; else pp0[kk0]=1;
        renderWrong();
      } else wrcCommit(qw, kk0);
      return;
    }
    if(S.view!=='practice') return;
    var q=POOL[S.idx]; if(!q) return;
    var k=e.key;
    if(k==='ArrowRight'||k==='Enter'){ e.preventDefault(); nextQ(); return; }
    if(k==='ArrowLeft'){ e.preventDefault(); prevQ(); return; }
    if(k==='s'||k==='S'){ if(S.favs[q.id]) delete S.favs[q.id]; else S.favs[q.id]=1; save(); renderQ(); return; }
    if(k==='m'||k==='M'){ if(S.marks[q.id]) delete S.marks[q.id]; else S.marks[q.id]=1; save(); renderQ(); return; }
    if(answerOf(q)) return;
    if(q.t==='判断题'){
      if(k==='1'){ commit(q,'√'); }
      else if(k==='2'){ commit(q,'×'); }
      return;
    }
    var keys=Object.keys(q.o);
    var idx=-1;
    if(/^[1-9]$/.test(k)) idx=parseInt(k,10)-1;
    else if(/^[a-eA-E]$/.test(k)) idx=k.toUpperCase().charCodeAt(0)-65;
    if(idx<0||idx>=keys.length) return;
    var kk=keys[idx];
    if(q.t==='多选题'){
      if(!S.pending) S.pending={};
      var p=S.pending[q.id]||(S.pending[q.id]={});
      if(p[kk]) delete p[kk]; else p[kk]=1;
      $$('#qCard .opt').forEach(function(x){ x.classList.toggle('sel', !!p[x.dataset.k]); });
      var cb=$('#confirmBtn'); if(cb){ var n=Object.keys(p).length; cb.disabled=!n; cb.textContent='确认答案（已选 '+n+' 项）'; }
    } else { commit(q, kk); }
  });
}

/* ---------- selftest ---------- */
window.__selftest=function(){
  var items=[], fail=0;
  function t(name, cond, extra){ items.push((cond?'PASS':'FAIL')+' '+name+(extra?' :: '+extra:'')); if(!cond) fail++; }
  var nJudge=BANK.filter(function(q){return q.t==='判断题';}).length;
  var nSingle=BANK.filter(function(q){return q.t==='单选题';}).length;
  var nMulti=BANK.filter(function(q){return q.t==='多选题';}).length;
  var nBase=0, nHard=0;
  BANK.forEach(function(q){ var d=q.d||'基础'; if(d==='基础') nBase++; if(d==='挑战') nHard++; });
  t('题库总数 > 0', BANK.length>0, 'got '+BANK.length+' src='+SRC);
  t('题型合计 = 总数', nJudge+nSingle+nMulti===BANK.length, nJudge+'+'+nSingle+'+'+nMulti+' vs '+BANK.length);
  t('题型只有三种', BANK.every(function(q){ return q.t==='判断题'||q.t==='单选题'||q.t==='多选题'; }));
  t('难度三档齐全', DIFFS.every(function(d){ return BANK.filter(function(q){return (q.d||'基础')===d;}).length>0; }), DIFFS.join('/'));
  var modKeys=Object.keys(S.mods||{});
  t('模块列表非空且都有题', modKeys.length>0 && modKeys.every(function(m){ return BANK.filter(function(q){return q.m===m;}).length>0; }), 'mods='+modKeys.length);
  var badAns=0;
  BANK.forEach(function(q){
    if(!q.a||!q.q) badAns++;
    if(q.t==='判断题'&&q.a!=='√'&&q.a!=='×') badAns++;
    if(q.t!=='判断题'&&(!q.o||!q.o[q.a.charAt(0)])) badAns++;
  });
  t('答案字段全部合法', badAns===0, 'bad='+badAns);
  var jq=BANK.filter(function(q){return q.t==='判断题';})[0];
  if(jq) t('判断题判分正确', judge(jq,jq.a)===true && judge(jq, jq.a==='√'?'×':'√')===false);
  else t('判断题判分（本来源无判断题，跳过）', true);
  var sq=BANK.filter(function(q){return q.t==='单选题';})[0];
  if(sq) t('单选题判分正确', judge(sq,sq.a)===true && judge(sq,'Z')===false);
  else t('单选题判分（本来源无单选题）', false, 'missing');
  var mq=BANK.filter(function(q){return q.t==='多选题';})[0];
  if(mq){
    var rev=mq.a.split('').reverse().join('');
    t('多选题乱序仍判对', judge(mq,rev)===true, mq.a+' vs '+rev);
    t('多选题缺项判错', judge(mq, mq.a.slice(0,1))===false || mq.a.length===1);
  } else { t('多选题判分（本来源无多选题）', false, 'missing'); t('多选题缺项判错（跳过）', true); }
  var savedVer=S.ver, savedTypes=JSON.parse(JSON.stringify(S.types)), savedScope=S.scope, savedQ=S.query;
  S.ver='all'; S.scope='all'; S.query='';
  TYPES.forEach(function(x){ S.types[x]=1; });
  t('全部题库池 = 总题数', currentPool().length===BANK.length, 'got '+currentPool().length+' expect '+BANK.length);
  S.ver='core';
  t('核心精练 = 非基础题', currentPool().length===BANK.length-nBase, 'got '+currentPool().length+' expect '+(BANK.length-nBase));
  S.ver='hard';
  t('极限挑战 = 挑战题', currentPool().length===nHard, 'got '+currentPool().length+' expect '+nHard);
  S.ver='all'; S.types['判断题']=0;
  t('剔除判断后 = 非判断题', currentPool().length===BANK.length-nJudge, 'got '+currentPool().length+' expect '+(BANK.length-nJudge));
  S.types['判断题']=1; S.scope='wrong';
  t('错题池只含错题', currentPool().every(function(q){ var a=S.answers[q.id]; return a&&!a.ok; }));
  S.scope=savedScope; S.ver=savedVer; S.types=savedTypes; S.query=savedQ;
  function expLen(cfg){ var s=0; for(var k in cfg){ var av=BANK.filter(function(q){return q.t===k;}).length; s+=Math.min(cfg[k],av); } return s; }
  var ps0=curPresets();
  var quickP=ps0.filter(function(x){return x.id==='quick';})[0]||ps0[ps0.length-1];
  var p=buildPaper(quickP, BANK);
  t('快速卷题量符合配比', p.length===expLen(quickP.cfg), 'got '+p.length+' expect '+expLen(quickP.cfg));
  t('快速卷无重复且题型合法', (function(){ var s={},ok=true; p.forEach(function(q){ if(s[q.id]) ok=false; s[q.id]=1; if(!quickP.cfg[q.t]) ok=false; }); return ok; })());
  var paperOk=true, paperMsg=[];
  ps0.forEach(function(pp){ var v=buildPaper(pp, BANK); if(v.length!==expLen(pp.cfg)){ paperOk=false; paperMsg.push(pp.id+':'+v.length+'/'+expLen(pp.cfg)); } });
  t('全部卷型题量符合配比', paperOk, paperMsg.join(' '));
  var idSet={}; var dup=0;
  BANK.forEach(function(q){ if(idSet[q.id]) dup++; idSet[q.id]=1; });
  t('题目 id 无重复', dup===0, 'dup='+dup);
  t('每题有解析或判据', BANK.filter(function(q){ return SRC==='main' ? !q.e : (!q.e && !(q.op && Object.keys(q.op).length)); }).length===0, SRC==='org' ? '机构题库 155 题无解析，需有选项判据兜底' : '');
  /* ---- 知识锚点 / 背题 / SM-2 / 学习记录 ---- */
  t('锚点非空', ANCHOR.order.length>0, 'got '+ANCHOR.order.length);
  var noQ=ANCHOR.order.filter(function(a){ return !(ANCHOR.map[a] && ANCHOR.map[a].c>0); });
  t('每个锚点都有题', noQ.length===0, 'empty='+noQ.join(','));
  var badA=BANK.filter(function(q){ return !q.a_id || !ANCHOR.map[q.a_id]; });
  t('每题都有有效锚点', badA.length===0, 'bad='+badA.length);
  var sumC=0; ANCHOR.order.forEach(function(a){ sumC += (ANCHOR.map[a]||{}).c || 0; });
  t('锚点题量合计 = 总题数', sumC===BANK.length, 'sum='+sumC+' vs '+BANK.length);
  var bakF=S.recFilter;
  S.recFilter='all';
  var nAll=recitePool().length;
  var filterOk=true;
  recFilters().forEach(function(f){ S.recFilter=f[0]; try{ recitePool(); }catch(e){ filterOk=false; } });
  S.recFilter=bakF;
  t('全部背题池 = 锚点数', nAll===ANCHOR.order.length, 'got '+nAll+' expect '+ANCHOR.order.length);
  t('背题筛选器全可用', filterOk);
  var bakSrs=JSON.parse(JSON.stringify(S.srs));
  S.srs={};
  var aid0=ANCHOR.order[0];
  gradeAnchor(aid0,2);
  var r0=srsOf(aid0);
  t('SM-2 记住后排期在未来', r0.iv>=4 && r0.due>dayKey(), 'iv='+r0.iv+' due='+r0.due);
  gradeAnchor(aid0,0);
  t('SM-2 忘记后间隔归 1 天', srsOf(aid0).iv===1, 'iv='+srsOf(aid0).iv);
  S.srs=bakSrs;
  var nLog=S.log.length;
  logAnswer(BANK[0], true);
  var logged=(S.log.length===nLog+1 && S.log[S.log.length-1].id===BANK[0].id);
  S.log.pop();
  t('答题日志会记录', logged);
  renderHeat();
  var hc=document.querySelectorAll('#statsHeat b').length;
  t('热力图 84 格', hc===84, 'got '+hc);
  /* ---- 单题三态覆盖 ---- */
  var _bkOvr=JSON.parse(JSON.stringify(S.ovr||{})), _bkSet=JSON.parse(JSON.stringify(S.settings));
  S.ovr={};
  var _q1=BANK[0], _q2=BANK[1];
  t('覆盖默认全为跟随全局', ovGet(_q1.id,'exp')===null && ovCount(_q1.id)===0);
  S.settings.showExp=true;
  t('未覆盖时跟随全局（开）', eff(_q1.id,'exp',false)===1);
  S.settings.showExp=false;
  t('改全局后未覆盖题跟随（关）', eff(_q1.id,'exp',false)===0);
  ovSet(_q1.id,'exp',1);
  t('单题覆盖后取覆盖值', eff(_q1.id,'exp',false)===1 && eff(_q2.id,'exp',false)===0);
  S.settings.showExp=true;
  t('改全局不影响被覆盖题', eff(_q1.id,'exp',false)===1 && eff(_q2.id,'exp',false)===1);
  ovSet(_q1.id,'exp',0);
  t('答错强制展开（即使覆盖为关）', eff(_q1.id,'exp',true)===1);
  t('未答错时恢复遵循覆盖', eff(_q1.id,'exp',false)===0);
  t('覆盖后卡面出现自定义徽标', qCard(_q1).indexOf('qc-ovb')>=0);
  ovClear(_q1.id);
  t('清除覆盖后回到跟随全局', ovGet(_q1.id,'exp')===null && eff(_q1.id,'exp',false)===1);
  t('清除后卡面无自定义徽标', qCard(_q1).indexOf('qc-ovb')<0);
  S.ovr=_bkOvr; S.settings=_bkSet;
  /* ---- 背题池接入组合筛选 ---- */
  var _bkTypes=JSON.parse(JSON.stringify(S.types)), _bkDiff=JSON.parse(JSON.stringify(S.diffs)), _bkMods=JSON.parse(JSON.stringify(S.mods)), _bkScope=S.scope, _bkFilter=S.recFilter;
  S.scope='all'; S.recFilter='all';
  TYPES.forEach(function(x){ S.types[x]=1; });
  DIFFS.forEach(function(x){ S.diffs[x]=1; });
  (function(){ var ms=modsOf(); for(var i=0;i<ms.length;i++) S.mods[ms[i]]=1; })();
  var _poolAll=recitePool().length;
  var _onlyJudge=ANCHOR.order.filter(function(a){
    var qs=[]; for(var i=0;i<BANK.length;i++){ if(BANK[i].a_id===a) qs.push(BANK[i]); }
    return qs.length>0 && qs.every(function(q){ return q.t==='判断题'; });
  });
  S.types['判断题']=0;
  var _poolNoJudge=recitePool();
  t('背题池受题型筛选（只含判断题的锚点消失）', _onlyJudge.every(function(a){ return _poolNoJudge.indexOf(a)<0; }), 'onlyJudge='+_onlyJudge.length+' pool '+_poolAll+'→'+_poolNoJudge.length);
  S.types['判断题']=1;
  var _m0=null, _ms=modsOf();
  for(var _i=0;_i<_ms.length;_i++){ if(BANK.some(function(q){ return q.m===_ms[_i]; })){ _m0=_ms[_i]; break; } }
  if(_m0){
    for(var _j=0;_j<_ms.length;_j++) S.mods[_ms[_j]]=(_ms[_j]===_m0)?1:0;
    var _imp=anchorItemsMap(), _badMod=recitePool().filter(function(a){
      var im=_imp[a]||[];
      for(var z=0;z<im.length;z++){ if(im[z].m!==_m0) return true; }
      return false;
    });
    t('背题池受模块筛选', _badMod.length===0, 'mod='+_m0+' bad='+_badMod.length);
  } else t('背题池受模块筛选（无模块数据，跳过）', true);
  S.types=_bkTypes; S.diffs=_bkDiff; S.mods=_bkMods; S.scope=_bkScope;
  S.recFilter='all';
  var _poolRestore=recitePool().length;
  S.recFilter=_bkFilter;
  t('恢复筛选后背题池复原', _poolRestore===_poolAll, 'restore='+_poolRestore+' all='+_poolAll);
  /* ---- 答题交互与回顶 ---- */
  var _h0=qCard(_q2);
  t('背题卡选项可点作答', _h0.indexOf('data-act="ropt"')>=0 || _q2.t==='判断题');
  t('背题卡有本题设置入口', _h0.indexOf('data-act="qset"')>=0);
  t('本题设置浮层含三态', ovPopHtml(_q2).indexOf('跟随全局')>=0 && ovPopHtml(_q2).indexOf('data-v="0"')>=0);
  t('切卡回顶函数存在', typeof recScrollTop==='function');
  var _mn=document.getElementById('main');
  if(_mn){ _mn.scrollTop=120; recScrollTop(); t('切卡后滚回顶部', _mn.scrollTop===0, 'got '+_mn.scrollTop); }
  else t('切卡回顶（无 main 容器，跳过）', true);
  /* ---- 错题库 ---- */
  (function(){
    var _wbk=S.wrc, _wo=S.wrongOnly, _wt=S.types, _wd=S.diffs, _wm=S.mods, _wq=S.query, _ws=S.scope;
    S.types={}; S.diffs={}; S.mods={}; S.query=''; S.scope='wrong';
    var _qa={id:'__st1', t:'判断题', m:'基本要求', d:'基础', q:'自检占位1', a:'√'};
    var _qb={id:'__st2', t:'单选题', m:'基本要求', d:'基础', q:'自检占位2', a:'A'};
    var _qc={id:'__st3', t:'单选题', m:'基本要求', d:'基础', q:'自检占位3', a:'B'};
    S.wrc={};
    wrcTally(_qa, false);
    var _r1=wrcRec('__st1');
    t('错题库：答错即入库且未掌握', !!_r1 && _r1.n===1 && _r1.m===0, 'n='+(_r1&&_r1.n)+' m='+(_r1&&_r1.m));
    wrcTally(_qa, true);
    var _r2=wrcRec('__st1');
    t('错题库：答对累计并记连对', !!_r2 && _r2.c===1 && _r2.s===1, 'c='+(_r2&&_r2.c)+' s='+(_r2&&_r2.s));
    wrcTally(_qa, true);
    t('错题库：连对两次自动标记掌握', wrcRec('__st1').m===1);
    t('错题库：掌握后移出未掌握集合', wrcOpenIds().indexOf('__st1')<0 && wrcAllIds().indexOf('__st1')>=0);
    wrcTally(_qb, true);
    t('错题库：没错过的题不入库', wrcRec('__st2')===null);
    wrcTally(_qc, false);
    S.wrongOnly=1;
    t('错题库：只看未掌握时池子只含未掌握', scopeFilter([_qa,_qb,_qc]).map(function(x){return x.id;}).join(',')==='__st3');
    S.wrongOnly=0;
    t('错题库：刷全部错题时含已掌握', scopeFilter([_qa,_qb,_qc]).map(function(x){return x.id;}).join(',')==='__st1,__st3');
    t('错题库：统计口径自洽', (function(){ var s=wrcStats(); return s.open+s.mastered===s.total && s.total===2; })(), JSON.stringify(wrcStats()));
    t('错题库：视图与渲染函数就位', !!document.getElementById('view-wrong') && typeof renderWrong==='function');
    t('错题库：顶部入口带角标', document.getElementById('wrongBadge')!==null);
    t('错题库：已迁移标记为 2', S.wrcV===2, 'v='+S.wrcV);
    t('错题库：导出与导入函数就位', typeof wrcExportJson==='function' && typeof wrcExportCsv==='function' && typeof wrcImportFile==='function');
    S.wrc=_wbk; S.wrongOnly=_wo; S.types=_wt; S.diffs=_wd; S.mods=_wm; S.query=_wq; S.scope=_ws;
    t('错题库：侧栏筛选片带英文 key（点「错题」后 S.scope===wrong）', (function(){
      renderChips();
      var c=document.querySelector('#scopeChips .chip[data-k="wrong"]');
      if(!c) return false;
      var bak=S.scope; c.click();
      var okk=(S.scope==='wrong');
      S.scope=bak; renderChips(); refreshPool();
      return okk;
    })(), String(S.scope));
    t('错题库：错题本内嵌题卡（card 模式可当场作答）', typeof renderWrongCard==='function' && !!document.getElementById('wrcDrillCard'));
  })();
  (function(){
    t('知识点：视图与页签就位', !!document.getElementById('view-know') && !!document.querySelector('#modeSeg [data-view="know"]'));
    var st=kwStat(), T=kwTiers(st), b=T.bands;
    t('知识点：126 条 / 全库 900 分', st.rows.length===126 && Math.round(st.tot)===900, st.rows.length+' 条 / '+Math.round(st.tot)+' 分');
    t('知识点：三档累加刚好越过 60 / 80 / 100', b['60'].pct>=60 && b['60'].pct<80 && b['80'].pct>=80 && b['80'].pct<100 && b['full'].pct>=99.99, [b['60'].pct.toFixed(2),b['80'].pct.toFixed(2),b['full'].pct.toFixed(2)].join(' / '));
    t('知识点：档位包含关系 60 含于 80 含于 full', (function(){
      var s80={}, sf={};
      b['80'].ids.forEach(function(a){ s80[a]=1; });
      b['full'].ids.forEach(function(a){ sf[a]=1; });
      return b['60'].ids.every(function(a){ return s80[a]===1; }) && b['80'].ids.every(function(a){ return sf[a]===1; }) && b['full'].ids.length===126;
    })());
    t('知识点：分值降序（档位按分值贪心选点，点数最少）', (function(){
      for(var i=1;i<T.sorted.length;i++){ if(T.sorted[i].pct>T.sorted[i-1].pct+1e-9) return false; }
      return true;
    })());
    t('知识点：档内都是分值最高那批（档内最小分 ≥ 档外最大分）', (function(){
      var s60={}; b['60'].ids.forEach(function(a){ s60[a]=1; });
      var inMin=Infinity, outMax=-Infinity;
      T.sorted.forEach(function(r){ if(s60[r.aid]){ if(r.pct<inMin) inMin=r.pct; } else { if(r.pct>outMax) outMax=r.pct; } });
      return inMin >= outMax - 1e-9;
    })());
    t('知识点：列表渲染出档内知识点', (function(){
      S.knowTier='60'; renderKnow();
      return document.querySelectorAll('#kwList .kw-row').length>0;
    })(), String(document.querySelectorAll('#kwList .kw-row').length));
    t('知识点：讲解库 KNOW_EX 已挂载', typeof KNOW_EX==='object' && KNOW_EX!==null, String(Object.keys(KNOW_EX).length)+' 条');
    t('知识点：按知识点训练把题池收窄到该点', (function(){
      var bak={scope:S.scope,know:S.know,types:S.types,diffs:S.diffs,mods:S.mods,query:S.query,only:S.knowOnly,idx:S.idx};
      var aid=T.sorted[0].aid; kwDrill(aid,false);
      var okk=(S.scope==='know' && S.know===aid && POOL.length>0 && POOL.every(function(q){ return kwAid(q)===aid; }));
      S.scope=bak.scope; S.know=bak.know; S.types=bak.types; S.diffs=bak.diffs; S.mods=bak.mods; S.query=bak.query; S.knowOnly=bak.only; S.idx=bak.idx;
      setView('practice'); refreshPool(true); renderQ(); renderKnow();
      return okk;
    })());
  })();

  /* ---- 审查修复的回归断言（P6 / P7 / P9 / P13 / P16） ---- */
  (function(){
    var bak = { a:S.answers, w:S.wrc, sc:S.scope, ty:S.types, df:S.diffs, md:S.mods, q:S.query, wm:S.wrongMode };
    var pk = String(BANK[0].id);
    S.answers = {}; S.query=''; S.scope='all';
    S.types = {}; S.diffs = {}; S.mods = {};
    /* P6：另一套题库的作答不能算进当前库的覆盖进度 */
    var fakeId = '__x_' + Date.now();
    S.answers[fakeId] = { u:'A', ok:true, t:Date.now() };
    renderStats();
    var kvTxt = ($('#statsKv') || {}).textContent || '';
    t('P6 覆盖进度不超 100%', !/(?:^|[^0-9])(1[0-9][0-9]|2[0-9][0-9])%/.test(kvTxt), kvTxt.slice(0, 34));
    delete S.answers[fakeId];
    /* P16：已学数只数当前题库的锚点 */
    t('P16 已学数不超过锚点总数', learnedN() <= ANCHOR.order.length, learnedN() + '/' + ANCHOR.order.length);
    /* P9：背题范围必须是枚举值，不能是中文标签 */
    t('P9 背题范围是枚举', typeof S.recFilter === 'string' && !/[\u4e00-\u9fa5]/.test(S.recFilter), String(S.recFilter));
    /* P13：分数按题型权重折算 */
    t('P13 题型权重口径', KW_W['判断题']===0.5 && KW_W['单选题']===1 && KW_W['多选题']===1.5, JSON.stringify(KW_W));
    /* P7：浏览（翻页 / 跳题）不删练习作答 */
    var hadW = !!S.wrc[pk], bakW = S.wrc[pk];
    S.wrc[pk] = { n:1, c:0, s:0, f:Date.now(), l:Date.now(), m:0 };
    S.answers[pk] = { u:'X', ok:false, t:Date.now() };
    S.wrongMode = 'card';
    wrcOpen(0);
    t('P7 浏览不清练习作答', !!S.answers[pk], S.answers[pk] ? 'kept' : 'deleted');
    if (hadW) S.wrc[pk] = bakW; else delete S.wrc[pk];
    delete S.answers[pk];
    S.wrc = bak.w; S.answers = bak.a; S.scope = bak.sc; S.types = bak.ty;
    S.diffs = bak.df; S.mods = bak.md; S.query = bak.q; S.wrongMode = bak.wm;
    renderStats(); refreshPool(true); renderQ(); renderWrong();
  })();


  /* ---- 知识点练习：练完判定 + 返回原位 ---- */
  (function(){
    var bak = { view:S.view, scope:S.scope, know:S.know, kd:S.knowDrill, just:S.kwJust, a:S.answers,
                tier:S.knowTier, q:S.knowQ, sort:S.knowSort, open:S.knowOpen, only:S.knowOnly, idx:S.idx };
    var threw = null;
    try{
      var aid0 = (kwStat().rows[0]||{}).aid;
      S.answers = {}; S.scope='all'; S.knowDrill=null; S.kwJust=null;
      S.query=''; S.types={}; S.diffs={}; S.mods={};
      TYPES.forEach(function(x){ S.types[x]=1; });
      DIFFS.forEach(function(x){ S.diffs[x]=1; });
      modsOf().forEach(function(x){ S.mods[x]=1; });
      t('知识点练完：非知识点范围不判定', kwDrillDone()===null, 'null');
      S.knowDrill = { aid:aid0, tier:'80', q:'zzz', mod:'', sort:'n', open:[aid0], scroll:7, t:Date.now() };
      S.scope='know'; S.know=aid0; S.knowOnly=0;
      refreshPool(true);
      var poolN = POOL.length;
      t('知识点练完：没答完不判定', kwDrillDone()===null, 'pool='+poolN);
      for(var i=0;i<POOL.length;i++) S.answers[POOL[i].id] = { u:POOL[i].a, ok:true, t:i+1 };
      var d = kwDrillDone();
      t('知识点练完：全答完判定', !!d && d.n===poolN && d.ok===poolN, d? d.ok+'/'+d.n : 'null');
      kwDrillBack();
      t('知识点练完：返回还原档位与位置', S.view==='know' && !S.knowDrill && S.knowTier==='80' && S.knowQ==='zzz' && S.knowSort==='n' && !!S.knowOpen[aid0] && S.scope==='all', S.view+'/'+(S.knowDrill?'session':'cleared'));
    }catch(e){ threw = String((e&&e.message)||e); }
    t('知识点练完：返回流程不抛错', !threw, threw||'ok');
    S.view=bak.view; S.answers=bak.a; S.know=bak.know; S.knowDrill=bak.kd; S.kwJust=bak.just;
    S.knowTier=bak.tier; S.knowQ=bak.q; S.knowSort=bak.sort; S.knowOpen=bak.open; S.knowOnly=bak.only; S.idx=bak.idx;
    S.scope=bak.scope;
    setView(bak.view||'practice'); refreshPool(true); renderQ(); renderKnow();
  })();

  save();
  var box=document.getElementById('selftest');
  box.textContent=JSON.stringify({total:items.length, fail:fail, items:items});
  document.title=(fail?'FAIL '+fail:'PASS')+' | 自检 '+items.length;
  return {total:items.length, fail:fail, items:items};
};

/* ---------- 来源切换 ---------- */
function setSrc(sid){
  if(S.src===sid) return;
  useSrc(sid);
  S.idx=0; S.recIdx=0; S.recFilter='all'; S.query='';
  var qi=$('#searchInput'); if(qi) qi.value='';
  POOL=[];
  save();
  renderChips();
  refreshPool();
  renderQ();
  renderChipsRec();
  renderRecite();
  renderStats();
  toast('已切到 '+DATA[sid].label+' · '+DATA[sid].count+' 题');
}

/* ---------- init ---------- */
function init(){
  load();
  wrcMigrate();
  var _qsrc=/[?&]src=(org|main)/.exec(location.search||'');
  if(_qsrc) S.src=_qsrc[1];
  useSrc(S.src);
  applyTheme();
  renderChips();
  refreshPool();
  renderQ();
  bindCard();
  bindExam();
  bindRecite();
  bindWrong();
  bindKnow();
  bindKnowDone();
  loadKnowExtra();
  mergeExplainV2();
  bindHeader();
  bindSearch();
  bindKeyboard();
  renderExamSetup();
  renderStats();
  var hv=(location.hash||'').replace(/^#/,'');
  var hp=hv.split('/');
  var vn=hp[0], va=hp[1], vd=hp[2];
  try{ va=decodeURIComponent(va||''); }catch(e){}
  var qs=(location.search||'').replace(/^\?/,'');
  var qd='';
  qs.split('&').forEach(function(kv){ var a=kv.split('='); if(a[0]==='d') qd=a[1]||''; });
  if(!qd && (vd==='lean'||vd==='min'||vd==='full')) qd=vd;
  if(qd==='lean'||qd==='min'||qd==='full'){ S.settings.detail=qd; }
  setView((['practice','recite','exam','stats','know','wrong'].indexOf(vn)>=0)? vn : 'practice');
  if(va && ANCHOR.map[va]){
    S.recFilter='all'; S.recIdx=0;
    var all0=recPoolNow(), k0=all0.indexOf(va);
    S.recIdx = k0>=0? k0 : 0;
    save(); renderChipsRec(); renderRecite();
  }
  if(!localStorage.getItem(LS_KEY)) save();
  if(/[?&]selftest=1/.test(location.search||'')){
    try{ window.__selftest(); }
    catch(e){ document.title='FAIL selftest ' + (e && e.message ? e.message : e); }
  }
}

/* ================== 错题库 ================== */
function wrcKey(id){ return String(id); }
function wrcRec(id, create){
  var k=wrcKey(id);
  if(!S.wrc || typeof S.wrc!=='object') S.wrc={};
  if(!S.wrc[k] && create) S.wrc[k]={n:0,c:0,s:0,f:Date.now(),l:0,m:0};
  return S.wrc[k]||null;
}
function wrcAllIds(){
  if(!S.wrc || typeof S.wrc!=='object') return [];
  var out=[];
  for(var k in S.wrc){ var r=S.wrc[k]; if(r && r.n>0) out.push(k); }
  return out;
}
function wrcOpenIds(){
  var ids=wrcAllIds(), out=[];
  for(var i=0;i<ids.length;i++){ if(S.wrc[ids[i]].m!==1) out.push(ids[i]); }
  return out;
}
function wrcOpenN(){ return wrcOpenIds().length; }
function wrcStats(){
  var ids=wrcAllIds(), open=0, mastered=0, err=0, today=0, tk=todayKey();
  for(var i=0;i<ids.length;i++){
    var r=S.wrc[ids[i]];
    err+=(r.n||0);
    if(r.m===1) mastered++; else open++;
    if(r.f && dayKey(r.f)===tk) today++;
  }
  return {total:ids.length, open:open, mastered:mastered, err:err, today:today};
}
function wrcBadge(){
  var b=$('#wrongBadge');
  if(b){ var n=wrcOpenN(); b.textContent = n>99? '99+' : String(n); }
}
function wrcTally(q, ok){
  if(!q) return;
  var r=wrcRec(q.id, false);
  var now=Date.now();
  if(!ok){
    if(!r) r=wrcRec(q.id, true);
    r.n=(r.n||0)+1; r.s=0; r.m=0; r.l=now; if(!r.f) r.f=now;
  }else{
    if(!r) return;
    r.c=(r.c||0)+1; r.s=(r.s||0)+1; r.l=now;
    if(r.s>=2) r.m=1;
  }
  wrcBadge();
  if(typeof renderChips==='function') renderChips();
}
function wrcMigrate(){
  if(S.wrcV>=2) return;
  if(!S.wrc || typeof S.wrc!=='object') S.wrc={};
  var logs=(S.log||[]);
  for(var i=0;i<logs.length;i++){
    var e=logs[i]; if(!e || e.id==null) continue;
    var k=wrcKey(e.id);
    var r=S.wrc[k]||{n:0,c:0,s:0,f:e.t||0,l:0,m:0};
    if(!e.ok){
      r.n=(r.n||0)+1; r.s=0; r.m=0; r.l=e.t||r.l; if(!r.f) r.f=e.t||0;
    }else if(r.n){
      r.c=(r.c||0)+1; r.s=(r.s||0)+1; r.l=e.t||r.l;
      if(r.s>=2) r.m=1;
    }
    S.wrc[k]=r;
  }
  for(var id in S.answers){
    var a=S.answers[id]; if(!a || a.ok) continue;
    var k2=wrcKey(id);
    if(!S.wrc[k2]) S.wrc[k2]={n:1,c:0,s:0,f:a.t||0,l:a.t||0,m:0};
    else if(!S.wrc[k2].n) S.wrc[k2].n=1;
  }
  S.wrcV=2;
  save();
}
function findQ(id){
  var k=wrcKey(id);
  if(QMAP && QMAP[k]) return QMAP[k];
  if(QMAP && QMAP[id]) return QMAP[id];
  var banks=[(typeof DATA!=='undefined'&&DATA.main)? DATA.main.bank : null, (typeof DATA!=='undefined'&&DATA.org)? DATA.org.bank : null];
  for(var b=0;b<banks.length;b++){
    var arr=banks[b]; if(!arr) continue;
    for(var i=0;i<arr.length;i++){ if(String(arr[i].id)===k) return arr[i]; }
  }
  return null;
}
function bankHas(id){
  for(var i=0;i<BANK.length;i++){ if(String(BANK[i].id)===String(id)) return true; }
  return false;
}
function hmDate(ts){
  if(!ts) return '—';
  var d=new Date(ts), now=new Date();
  var sameDay = d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate();
  if(sameDay) return pad(d.getHours())+':'+pad(d.getMinutes());
  if(d.getFullYear()===now.getFullYear()) return pad(d.getMonth()+1)+'-'+pad(d.getDate());
  return String(d.getFullYear()).slice(2)+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function wrcFiltered(){
  var ids=wrcAllIds();
  if(S.wrongOnly) ids=ids.filter(function(k){ return S.wrc[k].m!==1; });
  if(S.wrongType) ids=ids.filter(function(k){ var q=findQ(k); return q && q.t===S.wrongType; });
  var qq=String(S.wrongQ||'').trim().toLowerCase();
  if(qq) ids=ids.filter(function(k){ var q=findQ(k); return q && ((q.q||'')+' '+(q.e||'')).toLowerCase().indexOf(qq)>=0; });
  var mode=S.wrongSort||'n';
  ids.sort(function(a,b){
    var ra=S.wrc[a]||{}, rb=S.wrc[b]||{};
    if(mode==='l') return (rb.l||0)-(ra.l||0);
    if(mode==='m'){
      var qa=findQ(a)||{}, qb=findQ(b)||{};
      var c=String(qa.m||'zz').localeCompare(String(qb.m||'zz'));
      return c!==0? c : (rb.n||0)-(ra.n||0);
    }
    return (rb.n||0)-(ra.n||0) || (rb.l||0)-(ra.l||0);
  });
  return ids;
}
function bindWrongExtra(){
  var v=$('#view-wrong'); if(!v || v.__x) return; v.__x=1;
  v.addEventListener('click', function(e){
    var t=e.target; if(!t||!t.closest) return;
    var a=t.closest('[data-xact]'); if(!a) return;
    var k=a.getAttribute('data-xact');
    if(k==='go-practice'){ setView('practice'); refreshPool(); renderQ(); return; }
    if(k==='go-sprint'){ setView('sprint'); return; }
  });
}
function renderWrong(){
  try{ bindWrongExtra(); }catch(e){}
  var kv=$('#wrcKv'); if(!kv) return;
  var st=wrcStats();
  var h='';
  h+='<div><div class="v">'+st.total+'</div><div class="l">错题总数</div></div>';
  h+='<div><div class="v" style="color:var(--bad)">'+st.open+'</div><div class="l">未掌握</div></div>';
  h+='<div><div class="v" style="color:var(--ok)">'+st.mastered+'</div><div class="l">已掌握</div></div>';
  h+='<div><div class="v">'+(st.total? (st.err/st.total).toFixed(1) : '0')+'</div><div class="l">平均错次</div></div>';
  h+='<div><div class="v" style="color:var(--warn)">'+st.today+'</div><div class="l">今日新增</div></div>';
  h+='<div><div class="v">'+(st.total? Math.round(st.open/st.total*100) : 0)+'%</div><div class="l">待巩固占比</div></div>';
  kv.innerHTML=h;
  var hd=$('#wrcHead'); if(hd) hd.textContent = st.total? (st.total+' 题 · 未掌握 '+st.open) : '';
  wrcBadge();
  var tc=$('#wrcTypeChips');
  if(tc){
    var counts={}, all=wrcAllIds();
    for(var i=0;i<all.length;i++){ var q=findQ(all[i]); if(q) counts[q.t]=(counts[q.t]||0)+1; }
    var th=chipHtml('全部', S.wrongType==='', '', all.length);
    TYPES.forEach(function(t){ th+=chipHtml(t, S.wrongType===t, TYPE_CLS[t]||'', counts[t]||0); });
    tc.innerHTML=th;
  }
  var only=$('#wrcOnly');
  if(only){
    only.textContent='只看未掌握';
    only.classList.toggle('btn-pri', !!S.wrongOnly);
    only.classList.toggle('btn-gh', !S.wrongOnly);
  }
  [['#wrcSortN','n'],['#wrcSortL','l'],['#wrcSortM','m']].forEach(function(p){
    var b=$(p[0]); if(!b) return;
    var on=(S.wrongSort||'n')===p[1];
    b.classList.toggle('btn-pri', on);
    b.classList.toggle('btn-gh', !on);
  });
  var si=$('#wrcSearch'); if(si && si.value!==(S.wrongQ||'')) si.value=S.wrongQ||'';
  renderWrongList();
  renderWrongCard();
  renderWrongPages();
  bindWrong();
}
function renderWrongList(){
  var box=$('#wrcList'); if(!box) return;
  var ids=wrcFiltered();
  var allN=wrcAllIds().length;
  if(!ids.length){
    box.innerHTML='<div class="wrc-empty">'+(allN? '当前筛选下没有错题。<br>试试关掉「只看未掌握」或清空搜索。' : '还没有错题。<br>练习和模拟考里答错的题会自动出现在这里。')+'</div>';
    return;
  }
  var h='';
  for(var i=0;i<ids.length;i++){
    var k=ids[i], r=S.wrc[k]||{}, q=findQ(k), master=(r.m===1);
    var stem=q? (q.q||'') : ('（题号 '+k+' 不在当前题库源）');
    if(stem.length>112) stem=stem.slice(0,112)+'…';
    h+='<div class="row">';
    h+='<div class="wrc-q"><div class="t">'+esc(stem)+'</div><div class="m">';
    if(q) h+='<span>'+esc(q.t)+'</span><span>'+esc(q.m||'')+'</span><span>'+esc(q.d||'')+'</span>';
    else h+='<span>缺题</span>';
    h+='<span class="wrc-cnt">错 <b class="e">'+(r.n||0)+'</b> 对 <b class="r">'+(r.c||0)+'</b> 连对 <b class="s">'+(r.s||0)+'</b></span>';
    if(q) h+='<span>正确 <b style="color:var(--ok)">'+esc(q.t==='判断题'? (q.a==='√'? '正确':'错误') : q.a)+'</b></span>';
    h+='<span>最近 '+hmDate(r.l)+'</span>';
    if(master) h+='<span style="color:var(--ok)">已掌握</span>';
    h+='</div></div>';
    h+='<div class="wrc-ops">';
    h+='<button class="btn btn-gh btn-sm" data-wgo="'+esc(k)+'">刷这题</button>';
    h+='<button class="btn btn-gh btn-sm" data-wgm="'+esc(k)+'">'+(master?'取消掌握':'标记掌握')+'</button>';
    h+='<button class="btn btn-gh btn-sm" data-wgx="'+esc(k)+'" title="从错题库移出">移出</button>';
    h+='</div></div>';
  }
  box.innerHTML=h;
}
function syncWrongBar(){
  var wrap=$('#view-practice'); if(!wrap) return;
  var bar=wrap.querySelector('.wrc-note');
  if(S.scope!=='wrong'){ if(bar && bar.parentNode) bar.parentNode.removeChild(bar); return; }
  if(!bar){
    bar=document.createElement('div');
    bar.className='wrc-note';
    var head=wrap.querySelector('.p-head');
    if(head && head.nextSibling) wrap.insertBefore(bar, head.nextSibling);
    else wrap.appendChild(bar);
  }
  bar.innerHTML='<b>错题强化</b><span>'+(S.wrongOnly?'只刷未掌握':'全部错题')+' · 当前池 '+POOL.length+' 题</span><span class="sp"></span>'
    +'<button class="btn btn-gh btn-sm" id="wrcBarToggle">'+(S.wrongOnly?'改为全部错题':'只看未掌握')+'</button>'
    +'<button class="btn btn-gh btn-sm" id="wrcBarExit">退出错题模式</button>';
  var t=bar.querySelector('#wrcBarToggle');
  if(t) t.onclick=function(){
    S.wrongOnly = S.wrongOnly? 0 : 1;
    save(); renderChips(); refreshPool(); renderQ(); renderWrong();
  };
  var e=bar.querySelector('#wrcBarExit');
  if(e) e.onclick=function(){
    S.scope='all'; S.wrongOnly=1;
    save(); renderChips(); refreshPool(); renderQ(); toast('已退出错题模式');
  };
}
function startDrill(all){
  var ids=wrcAllIds();
  if(!all) ids=ids.filter(function(k){ return (S.wrc[k]||{}).m!==1; });
  if(!ids.length){ toast(all? '错题库还是空的' : '没有未掌握的错题'); return; }
  /* 用户点了「刷未掌握 / 刷全部」，这是显式的重练动作：把这批题的作答一次性重置，回到可作答态。
     浏览（翻页/跳题）不重置，见 wrcOpen */
  var resetN=0;
  ids.forEach(function(k){
    if(S.answers[k]){ delete S.answers[k]; resetN++; }
    if(S.rpending) delete S.rpending[k];
    if(S.wpending) delete S.wpending[k];
  });
  S.wrongOnly = all? 0 : 1;
  S.wrongType=''; S.wrongQ='';
  var si=$('#wrcSearch'); if(si) si.value='';
  S.wrongMode='page'; S.wrongPage=0; S.wrongIdx=0;
  if(S.wrcShow) S.wrcShow={};
  save();
  setView('wrong');
  renderWrong();
  wrcScrollTop();
  toast('错题强化 · '+wrcFiltered().length+' 题'+(S.wrongOnly?'（只未掌握）':'')+(resetN?' · 已重置 '+resetN+' 题的作答':'')+' · 多题同页，点选项作答或点「显示答案」');
}
function wrcGoQ(k){
  if(!findQ(k)){ toast('该题不在当前题库源'); return; }
  S.wrongMode='card'; S.wrongOnly=1; S.wrongType=''; S.wrongQ='';
  var si=$('#wrcSearch'); if(si) si.value='';
  var ids=wrcFiltered();
  var idx=ids.indexOf(String(k));
  if(idx<0){ S.wrongOnly=0; ids=wrcFiltered(); idx=ids.indexOf(String(k)); }
  if(idx<0){ toast('这道题当前不在错题池里'); return; }
  /* 「刷这题」是显式重练：只重置这一题的作答（浏览/翻页不重置，见 wrcOpen） */
  if(S.answers[String(k)]) delete S.answers[String(k)];
  if(S.rpending) delete S.rpending[String(k)];
  if(S.wpending) delete S.wpending[String(k)];
  save();
  wrcOpen(idx);
  toast('已定位，点选项即可重答');
}
/* ---- 错题本内直接刷题：与背题模式同构（qCard 可作答、可翻页、可重做） ---- */
function wrcCurId(){
  var ids=wrcFiltered();
  if(!ids.length) return '';
  if(S.wrongIdx>=ids.length) S.wrongIdx=ids.length-1;
  if(S.wrongIdx<0) S.wrongIdx=0;
  return ids[S.wrongIdx];
}
function wrcOpen(i){
  var ids=wrcFiltered();
  if(!ids.length){ renderWrong(); return; }
  if(i===undefined||i===null) i=S.wrongIdx||0;
  if(i>=ids.length) i=ids.length-1;
  if(i<0) i=0;
  S.wrongIdx=i;
  var k=ids[i];
  if(k){
    /* 只清「半选」状态。练习作答记录不在这里删：翻页浏览不该丢掉历史，
       要重答请点「重做本题」（单题）或「刷未掌握 / 刷全部」（批量，见 startDrill） */
    if(S.rpending) delete S.rpending[k];
    if(S.wpending) delete S.wpending[k];
  }
  save();
  renderWrong();
}
function wrcCommit(q, u){
  var mTop=$('#main'); var keepTop=mTop? mTop.scrollTop : 0;
  var ok=judge(q, u);
  S.answers[q.id]={u:u, ok:ok, t:Date.now()};
  if(S.rpending) delete S.rpending[q.id];
  if(S.wpending) delete S.wpending[q.id];
  logAnswer(q, ok);
  save();
  renderWrong();
  if(mTop) mTop.scrollTop=keepTop;
  if(S.view==='practice') renderQ();
  var r=S.wrc[q.id]||{};
  if(r.m===1) toast('答对了 · 已掌握，这道题离开错题池');
  else if(ok) toast('答对了 · 再连对 '+(2-(r.s||0))+' 次自动掌握');
  else toast('答错了 · 答案与解析已展开，可点「重做本题」再答');
}
/* ---- 错题本·背题式：多题同页 / 每题独立显隐答案 / 翻页回顶 ---- */
function wrcShowSet(k, on){
  if(!S.wrcShow) S.wrcShow={};
  if(on) S.wrcShow[k]=1; else delete S.wrcShow[k];
  renderWrong();
}
function wrcShowN(){ return S.wrcShow? Object.keys(S.wrcShow).length : 0; }
function wrcScrollTop(){
  var m=$('#main'); if(m) m.scrollTop=0;
  try{ window.scrollTo(0,0); }catch(e){}
}
function wrcPageGo(delta){
  var ids=wrcFiltered();
  var per=S.wrongPer||10;
  var pages=Math.max(1, Math.ceil(ids.length/per));
  var t=(S.wrongPage||0)+delta;
  if(t<0){ toast('已经是第一页'); return; }
  if(t>=pages){ toast('已经是最后一页'); return; }
  S.wrongPage=t;
  if(S.wrcShow) S.wrcShow={};
  save(); renderWrong();
  wrcScrollTop();
}
function renderWrongPages(){
  var box=$('#wrcPages'); if(!box) return;
  var mode=S.wrongMode||'page';
  var pageMode=(mode==='page');
  box.classList.toggle('on', pageMode);
  if(!pageMode){ box.innerHTML=''; return; }
  var ids=wrcFiltered();
  var per=S.wrongPer||10;
  var prog=$('#wrcProgTxt');
  if(!ids.length){
    if(prog) prog.textContent='';
    box.innerHTML='<div class="wrc-empty">'+(wrcAllIds().length? '当前筛选下没有错题。<br>试试关掉「只看未掌握」或清空搜索。' : '错题库是空的。<div class="wrc-empty-act"><button class="btn btn-gh" type="button" data-xact="go-practice">去练习 10 题</button><button class="btn btn-gh" type="button" data-xact="go-sprint">先去冲刺页看口诀</button></div><br>练习和模拟考里答错的题会自动进来，打开这一页就能直接背。')+'</div>';
    return;
  }
  var pages=Math.max(1, Math.ceil(ids.length/per));
  if((S.wrongPage||0)>=pages) S.wrongPage=pages-1;
  if((S.wrongPage||0)<0) S.wrongPage=0;
  var from=S.wrongPage*per, slice=ids.slice(from, from+per);
  if(prog) prog.textContent='第 '+(S.wrongPage+1)+' / '+pages+' 页 · 本页 '+slice.length+' 题 · 共 '+ids.length+' 题';
  var h='';
  for(var i=0;i<slice.length;i++){
    var k=slice[i], q=findQ(k), r=S.wrc[k]||{};
    var shown=!!(S.wrcShow && S.wrcShow[k]);
    h+='<div class="wrc-pcard" data-wk="'+esc(k)+'">';
    h+='<div class="wrc-phead">';
    h+='<span class="pn">'+(from+i+1)+' / '+ids.length+'</span>';
    if(q) h+='<span>'+esc(q.t)+'</span><span>'+esc(q.m||'')+'</span><span>'+esc(q.d||'')+'</span>';
    h+='<span class="wrc-cnt">错 <b class="e">'+(r.n||0)+'</b> 对 <b class="r">'+(r.c||0)+'</b> 连对 <b class="s">'+(r.s||0)+'</b></span>';
    if(r.m===1) h+='<span style="color:var(--ok)">已掌握</span>';
    h+='<span class="sp"></span>';
    h+='<button class="btn '+(shown? 'btn-pri' : 'btn-gh')+' btn-sm" data-wsh="'+esc(k)+'">'+(shown? '隐藏答案' : '显示答案')+'</button>';
    h+='<button class="btn btn-gh btn-sm" data-wgm="'+esc(k)+'">'+(r.m===1? '取消掌握' : '标记掌握')+'</button>';
    h+='<button class="btn btn-gh btn-sm" data-wgx="'+esc(k)+'" title="从错题库移出">移出</button>';
    h+='</div>';
    if(!q){
      h+='<div class="wrc-empty" style="padding:18px 0">题号 '+esc(k)+' 不在当前题库源<br><button class="btn btn-gh btn-sm" data-wgx="'+esc(k)+'">移出错题库</button></div>';
    } else {
      h+=qCard(q, false, {hideAns:true, shown:shown});
    }
    h+='</div>';
  }
  h+='<div class="wrc-pfoot">';
  h+='<button class="btn btn-gh btn-sm" data-wpg="prev" '+((S.wrongPage||0)<=0? 'disabled' : '')+'>上一页</button>';
  h+='<span class="pg">第 '+((S.wrongPage||0)+1)+' / '+pages+' 页</span>';
  h+='<button class="btn '+((S.wrongPage||0)<pages-1? 'btn-pri' : 'btn-gh')+' btn-sm" data-wpg="next" '+((S.wrongPage||0)>=pages-1? 'disabled':'')+'>下一页</button>';
  h+='<span class="sp"></span>';
  h+='<button class="btn btn-gh btn-sm" data-wpg="top">回顶部</button>';
  h+='</div>';
  box.innerHTML=h;
}
function wrcAct(e){
  var b=e.target.closest? e.target.closest('[data-wact],[data-act],[data-wpg],[data-wsh],[data-wgm],[data-wgx]') : null;
  if(!b) return;
  var hostP=b.closest('.wrc-pcard');
  var kp=hostP? hostP.getAttribute('data-wk') : '';
  var wpg=b.getAttribute('data-wpg');
  if(wpg==='prev'){ wrcPageGo(-1); return; }
  if(wpg==='next'){ wrcPageGo(1); return; }
  if(wpg==='top'){ wrcScrollTop(); return; }
  var wsh=b.getAttribute('data-wsh');
  if(wsh){ wrcShowSet(wsh, !(S.wrcShow && S.wrcShow[wsh])); return; }
  var wgm=b.getAttribute('data-wgm');
  if(wgm){ wrcSetMaster(wgm, !((S.wrc[wgm]||{}).m===1)); return; }
  var wgx=b.getAttribute('data-wgx');
  if(wgx){ wrcRemove(wgx); return; }
  var wact=b.getAttribute('data-wact');
  var k0=kp || wrcCurId();
  if(wact==='prev'){
    if(kp){ var ids1=wrcFiltered(), i1=ids1.indexOf(kp); if(i1>0) wrcOpen(i1-1); else toast('已经是第一题'); return; }
    wrcOpen((S.wrongIdx||0)-1); return;
  }
  if(wact==='next'){
    if(kp){ var ids2=wrcFiltered(), i2=ids2.indexOf(kp); if(i2>=0 && i2<ids2.length-1) wrcOpen(i2+1); else toast('已经是最后一题'); return; }
    wrcOpen((S.wrongIdx||0)+1); return;
  }
  if(wact==='redo'){
    if(k0){ delete S.answers[k0]; if(S.rpending) delete S.rpending[k0]; if(S.wpending) delete S.wpending[k0]; save(); renderWrong(); toast('已重置本题，可以直接作答'); } return;
  }
  if(wact==='master'){ if(k0) wrcSetMaster(k0, !((S.wrc[k0]||{}).m===1)); return; }
  if(wact==='remove'){ if(k0) wrcRemove(k0); return; }
  if(wact==='list'){ S.wrongMode='list'; save(); renderWrong(); return; }
  var host=b.closest('.qcard');
  var qid=host? host.dataset.q : '';
  var qq=qid? findQ(qid) : null;
  var act=b.getAttribute('data-act');
  if(act==='ropt'){
    if(!qq) return;
    if(S.answers[qq.id]){ toast('本题已作答，点「重做本题」再答一次'); return; }
    var kk=b.getAttribute('data-k');
    if(qq.t==='多选题'){
      if(!S.rpending) S.rpending={};
      var pp=S.rpending[qq.id]||(S.rpending[qq.id]={});
      if(pp[kk]) delete pp[kk]; else pp[kk]=1;
      var boxx=b.closest('.wrc-pcard') || b.closest('#wrcDrillCard');
      if(boxx){ boxx.querySelectorAll('.qc-opt').forEach(function(x){ x.classList.toggle('sel', !!pp[x.getAttribute('data-k')]); }); var cb=boxx.querySelector('[data-act="rcon"]'); if(cb){ var n=Object.keys(pp).length; cb.disabled=!n; cb.textContent='确认答案（已选 '+n+' 项）'; } }
      return;
    }
    wrcCommit(qq, kk); return;
  }
  if(act==='rcon'){
    if(!qq) return;
    var p2=(S.rpending && S.rpending[qq.id]) || {};
    var ks=Object.keys(p2).sort().join('');
    if(!ks){ toast('先选选项'); return; }
    wrcCommit(qq, ks); return;
  }
  if(act==='reveal'){
    if(qid && kp){ wrcShowSet(qid,1); return; }
    if(qid){ ovSet(qid,'ans',1); renderWrong(); } return;
  }
  if(act==='qset'){ if(qid) openOvPop(qid, b); return; }
  if(act==='ovclear'){ if(qid){ ovClear(qid); renderWrong(); } return; }
}
function renderWrongCard(){
  var box=$('#wrcDrillCard'); if(!box) return;
  var listBox=$('#wrcList');
  var mode=S.wrongMode||'page';
  var cardMode=(mode==='card');
  var pageMode=(mode==='page');
  var listMode=(mode==='list');
  box.style.display=cardMode? '' : 'none';
  if(listBox) listBox.style.display=listMode? '' : 'none';
  var bp=$('#wrcModePage'), bc=$('#wrcModeCard'), bl=$('#wrcModeList');
  if(bp){ bp.classList.toggle('btn-pri', pageMode); bp.classList.toggle('btn-gh', !pageMode); }
  if(bc){ bc.classList.toggle('btn-pri', cardMode); bc.classList.toggle('btn-gh', !cardMode); }
  if(bl){ bl.classList.toggle('btn-pri', listMode); bl.classList.toggle('btn-gh', !listMode); }
  var prog=$('#wrcProgTxt');
  if(!cardMode){ box.innerHTML=''; if(!pageMode && prog) prog.textContent=''; return; }
  var ids=wrcFiltered();
  if(!ids.length){
    if(prog) prog.textContent='';
    box.innerHTML='<div class="wrc-empty">'+(wrcAllIds().length? '当前筛选下没有错题。<br>试试关掉「只看未掌握」或清空搜索。' : '错题库是空的。<br>练习和模拟考里答错的题会自动进来，打开就能直接刷。')+'</div>';
    return;
  }
  if(S.wrongIdx>=ids.length) S.wrongIdx=ids.length-1;
  if(S.wrongIdx<0) S.wrongIdx=0;
  var k=ids[S.wrongIdx], q=findQ(k), r=S.wrc[k]||{};
  if(prog) prog.textContent='第 '+(S.wrongIdx+1)+' / '+ids.length+' 题';
  if(!q){
    box.innerHTML='<div class="wrc-empty">题号 '+esc(k)+' 不在当前题库源<br><button class="btn btn-gh btn-sm" data-wact="remove">移出错题库</button></div>';
    return;
  }
  var h='<div class="wrc-flash">';
  h+='<div class="wrc-fbar">';
  h+='<span class="wrc-step">错题强化</span>';
  h+='<span class="wrc-cnt">错 <b class="e">'+(r.n||0)+'</b> 对 <b class="r">'+(r.c||0)+'</b> 连对 <b class="s">'+(r.s||0)+'</b></span>';
  h+='<span class="wrc-tip">'+(r.m===1? '已掌握 · 仍可继续练' : '连对 2 次自动掌握并离开错题池')+'</span>';
  h+='<span class="sp"></span>';
  h+='<button class="btn btn-gh btn-sm" data-wact="prev">上一题</button>';
  h+='<button class="btn btn-gh btn-sm" data-wact="next">下一题</button>';
  h+='</div>';
  h+='<div class="wrc-progbar"><i style="width:'+Math.round((S.wrongIdx+1)/ids.length*100)+'%"></i></div>';
  h+=qCard(q, false);
  h+='<div class="wrc-fact">';
  h+='<button class="btn btn-gh btn-sm" data-wact="redo">重做本题</button>';
  h+='<button class="btn btn-pri btn-sm" data-wact="master">'+(r.m===1? '取消掌握':'标记掌握')+'</button>';
  h+='<button class="btn btn-gh btn-sm" data-wact="remove">移出错题库</button>';
  h+='<span class="sp"></span>';
  h+='<button class="btn btn-gh btn-sm" data-wact="list">列表管理</button>';
  h+='</div></div>';
  box.innerHTML=h;
}
function wrcSetMaster(k, on){
  var r=wrcRec(k);
  if(!r) return;
  r.m = on? 1 : 0;
  if(!on) r.s=0;
  save(); renderWrong(); renderChips();
  if(S.scope==='wrong'){ refreshPool(true); renderQ(); }
  toast(on? '已标记掌握':'已取消掌握');
}
function wrcRemove(k){
  if(!S.wrc[k]) return;
  delete S.wrc[k];
  save(); wrcBadge(); renderWrong(); renderChips();
  if(S.scope==='wrong'){ refreshPool(true); renderQ(); }
  toast('已移出错题库');
}
function wrcMasterAll(){
  var ids=wrcOpenIds();
  if(!ids.length){ toast('没有未掌握的错题'); return; }
  if(!confirm('把 '+ids.length+' 条未掌握的错题全部标记为已掌握？')) return;
  for(var i=0;i<ids.length;i++){ var r=S.wrc[ids[i]]; if(r) r.m=1; }
  save(); renderWrong(); renderChips();
  if(S.scope==='wrong'){ refreshPool(true); renderQ(); }
  toast('已标记 '+ids.length+' 条');
}
function wrcClear(){
  var n=wrcAllIds().length;
  if(!n){ toast('错题库已经是空的'); return; }
  if(!confirm('清空错题库（'+n+' 条记录）？作答记录不受影响，不可恢复。')) return;
  S.wrc={}; S.wrcV=2;
  save(); wrcBadge(); renderWrong(); renderChips();
  if(S.scope==='wrong'){ refreshPool(true); renderQ(); }
  toast('错题库已清空');
}
function wrcExportJson(){
  var data={v:1, kind:'ai3-wrongbook', exportAt:new Date().toISOString(), wrc:S.wrc};
  var blob=new Blob([JSON.stringify(data,null,1)], {type:'application/json'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='错题库-'+todayKey()+'.json';
  a.click();
  toast('已导出错题库');
}
function wrcExportCsv(){
  var ids=wrcAllIds();
  if(!ids.length){ toast('错题库还是空的'); return; }
  function cell(v){
    var s=String(v==null?'':v);
    return /[",\r\n]/.test(s)? '"'+s.replace(/"/g,'""')+'"' : s;
  }
  var rows=[['题号','题型','模块','难度','题干','正确答案','错次','对次','连续对','首次','最近','已掌握']];
  for(var i=0;i<ids.length;i++){
    var k=ids[i], r=S.wrc[k]||{}, q=findQ(k)||{};
    rows.push([k, q.t||'', q.m||'', q.d||'', q.q||'', q.a||'', r.n||0, r.c||0, r.s||0,
      r.f? new Date(r.f).toISOString().slice(0,19).replace('T',' ') : '',
      r.l? new Date(r.l).toISOString().slice(0,19).replace('T',' ') : '',
      r.m===1? '是':'否']);
  }
  var csv='\uFEFF'+rows.map(function(r){ return r.map(cell).join(','); }).join('\r\n');
  var blob=new Blob([csv], {type:'text/csv;charset=utf-8'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='错题库-'+todayKey()+'.csv';
  a.click();
  toast('已导出 CSV（'+ids.length+' 条）');
}
function wrcImportFile(file){
  if(!file) return;
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var o=JSON.parse(rd.result);
      var inc=o && (o.wrc||o);
      if(!inc || typeof inc!=='object') throw new Error('bad');
      var n=0;
      for(var k in inc){
        var r=inc[k];
        if(!r || typeof r!=='object' || !(r.n>0)) continue;
        var cur=wrcRec(k, true);
        cur.n=Math.max(cur.n||0, r.n||0);
        cur.c=Math.max(cur.c||0, r.c||0);
        cur.s=r.s||0;
        cur.l=Math.max(cur.l||0, r.l||0);
        cur.f=Math.min(cur.f||r.f||0, r.f||0)||r.f||0;
        if(r.m===1) cur.m=1;
        n++;
      }
      S.wrcV=2;
      save(); renderWrong(); renderChips();
      if(S.scope==='wrong'){ refreshPool(true); renderQ(); }
      toast('已合并 '+n+' 条错题记录');
    }catch(err){ toast('文件格式不对'); }
  };
  rd.readAsText(file);
}
window.__knowApi = {
  state:function(){ return S; },
  stat:kwStat,
  tiers:kwTiers,
  rows:function(){ return kwStat().rows; },
  render:renderKnow,
  drill:kwDrill,
  tier:function(t){ if(t==='60'||t==='80'||t==='full'){ S.knowTier=t; save(); renderKnow(); } return S.knowTier; },
  expand:function(aid,on){
    if(arguments.length<2){ if(S.knowOpen[aid]) delete S.knowOpen[aid]; else S.knowOpen[aid]=1; }
    else { if(on) S.knowOpen[aid]=1; else delete S.knowOpen[aid]; }
    renderKnow();
  },
  filter:function(o){
    o=o||{};
    if(typeof o.q==='string') S.knowQ=o.q;
    if(typeof o.mod==='string') S.knowMod=o.mod;
    if(typeof o.sort==='string') S.knowSort=o.sort;
    if(typeof o.only==='number') S.knowOnly=o.only;
    renderKnow();
  },
  aidOf:kwAid,
  done:kwDrillDone,
  back:kwDrillBack,
  tabDone:syncKnowDone,
  drillState:function(){ return S.knowDrill; },
  extra:function(){ return KNOW_EX; },
  bar:function(){ syncKnowBar(); return POOL.length; },
  reset:function(){ S.know=''; S.knowTier='60'; S.knowQ=''; S.knowMod=''; S.knowSort='pct'; S.knowOnly=0; S.knowOpen={}; S.knowDrill=null; S.kwJust=null; save(); renderKnow(); }
};
window.__wrcApi = {
  state:function(){ return S; },
  pool:function(){ return POOL; },
  stats:wrcStats,
  rec:wrcRec,
  openIds:wrcOpenIds,
  allIds:wrcAllIds,
  tally:wrcTally,
  migrate:wrcMigrate,
  filtered:wrcFiltered,
  render:renderWrong,
  drill:startDrill,
  go:wrcGoQ,
  master:wrcSetMaster,
  remove:wrcRemove,
  find:findQ,
  exportJson:wrcExportJson, exportCsv:wrcExportCsv,
  chips:renderChips,
  mode:function(m){ if(m==='card'||m==='list'||m==='page'){ S.wrongMode=m; save(); renderWrong(); } return S.wrongMode||'page'; },
  pages:renderWrongPages, pageGo:wrcPageGo, scrollTop:wrcScrollTop,
  show:function(k,on){ if(arguments.length<2){ if(!S.wrcShow) S.wrcShow={}; S.wrcShow[k]=1; } else wrcShowSet(k,on); renderWrong(); },
  shownN:wrcShowN, act:wrcAct, curId:wrcCurId,
  card:renderWrongCard,
  open:wrcOpen,
  commit:wrcCommit,
  reset:function(){ S.wrc={}; S.wrcV=2; S.wrongOnly=1; S.wrongType=''; S.wrongQ=''; S.wrongSort='n'; S.wrongMode='page'; S.wrongIdx=0; S.wrongPage=0; S.wrcShow={}; save(); renderWrong(); }
};
function bindWrong(){
  var root=$('#view-wrong');
  var onceBound = !!(root && root.__wb);
  if(root) root.__wb=1;
  var d=$('#wrcDrill'); if(d) d.onclick=function(){ startDrill(false); };
  var da=$('#wrcDrillAll'); if(da) da.onclick=function(){ startDrill(true); };
  var ma=$('#wrcMasterAll'); if(ma) ma.onclick=wrcMasterAll;
  var ex=$('#wrcExp'); if(ex) ex.onclick=wrcExportJson;
  var ec=$('#wrcExpCsv'); if(ec) ec.onclick=wrcExportCsv;
  var im=$('#wrcImp'); if(im) im.onclick=function(){ var fi=$('#wrcFile'); if(fi) fi.click(); };
  var fl=$('#wrcFile'); if(fl) fl.onchange=function(e){ wrcImportFile(e.target.files && e.target.files[0]); e.target.value=''; };
  var cl=$('#wrcClear'); if(cl) cl.onclick=wrcClear;
  var si=$('#wrcSearch');
  if(si && !si.__kb){
    /* 只重绘列表会让「刷题 / 分页」模式看不见搜索结果（P22）；绑定只做一次，避免每次重绘重建防抖闭包 */
    si.__kb=1;
    var tm=null;
    si.oninput=function(){
      clearTimeout(tm);
      tm=setTimeout(function(){ S.wrongQ=si.value; S.wrongPage=0; S.wrongIdx=0; renderWrong(); }, 220);
    };
  }
  var only=$('#wrcOnly'); if(only) only.onclick=function(){ S.wrongOnly=S.wrongOnly? 0:1; save(); renderWrong(); };
  [['#wrcSortN','n'],['#wrcSortL','l'],['#wrcSortM','m']].forEach(function(p){
    var b=$(p[0]); if(b) b.onclick=function(){ S.wrongSort=p[1]; save(); renderWrong(); };
  });
  var tc=$('#wrcTypeChips');
  if(tc && !onceBound) tc.addEventListener('click', function(e){
    var b=e.target.closest? e.target.closest('.chip') : null;
    if(!b) return;
    var label=b.getAttribute('data-label')||'';
    S.wrongType = (label==='全部')? '' : label;
    renderWrong();
  });
  var list=$('#wrcList');
  if(list && !onceBound) list.addEventListener('click', function(e){
    var b=e.target.closest? e.target.closest('button') : null;
    if(!b) return;
    var go=b.getAttribute('data-wgo'), gm=b.getAttribute('data-wgm'), gx=b.getAttribute('data-wgx');
    if(go) wrcGoQ(go);
    else if(gm) wrcSetMaster(gm, !((S.wrc[gm]||{}).m===1));
    else if(gx) wrcRemove(gx);
  });
  var mp=$('#wrcModePage'); if(mp) mp.onclick=function(){ S.wrongMode='page'; save(); renderWrong(); wrcScrollTop(); };
  var mc=$('#wrcModeCard'); if(mc) mc.onclick=function(){ S.wrongMode='card'; save(); renderWrong(); };
  var ml=$('#wrcModeList'); if(ml) ml.onclick=function(){ S.wrongMode='list'; save(); renderWrong(); };
  var per=$('#wrcPer');
  if(per){ per.value=String(S.wrongPer||10); per.onchange=function(){ S.wrongPer=parseInt(per.value,10)||10; S.wrongPage=0; if(S.wrcShow) S.wrcShow={}; save(); renderWrong(); }; }
  var dc=$('#wrcDrillCard');
  if(dc && !dc.__wb){ dc.__wb=1; dc.addEventListener('click', wrcAct); }
  var pg=$('#wrcPages');
  if(pg && !pg.__wb){ pg.__wb=1; pg.addEventListener('click', wrcAct); }
  wrcBadge();
}

/* ================== 知识点体系 ================== */
var KW_W = { '判断题':0.5, '单选题':1.0, '多选题':1.5 };
/* 标签用「≥60 分」：按分值累加切档，实际覆盖略高于目标（60.11 / 80.22），写成「60 分档」会被读成正好 60（P29） */
var KW_TIER_DEF = [['60','≥60 分档',60],['80','≥80 分档',80],['full','满分档',100]];
var KNOW_EX = {};
function mergeExplainV2(){
  try{
    var el2=document.getElementById('explain-v2');
    var o=window.__D_EXPLAIN || (el2? JSON.parse(el2.textContent||'{}') : null);
    if(!o) return;
    var cnt=0;
    for(var k in o){
      var q=(typeof QMAP!=='undefined' && QMAP[k]) ? QMAP[k] : findQ(k);
      if(!q) continue;
      var v=o[k];
      if(v && typeof v.e==='string' && v.e.length>10){ q.e=v.e; cnt++; }
      if(v && v.w && q.op){
        for(var kk in v.w){ if(q.op[kk]) q.op[kk].why=v.w[kk]; }
      }
    }
    if(typeof EXPLAIN_V2_N!=='undefined') EXPLAIN_V2_N=cnt;
  }catch(e){}
}
function loadKnowExtra(){
  try{
    var el3=document.getElementById('know-extra');
    var o=window.__D_KNOW || (el3? JSON.parse(el3.textContent||'{}') : null);
    if(!o) return;
    if(o && typeof o==='object') KNOW_EX=o;
  }catch(e){}
}
function kwAid(q){ return q.a_id || q.m || '未归类'; }
function kwW(q){ return KW_W[q.t]||1; }
function kwRow(rows, aid){ for(var i=0;i<rows.length;i++){ if(rows[i].aid===aid) return rows[i]; } return null; }

function kwStat(){
  var tot=0, i, q, aid, r, a, wr;
  for(i=0;i<BANK.length;i++) tot += kwW(BANK[i]);
  var map={}, order=[];
  for(i=0;i<BANK.length;i++){
    q=BANK[i]; aid=kwAid(q); r=map[aid];
    if(!r){ r=map[aid]={aid:aid, n:0, w:0, ok:0, done:0, wrong:0, d:{}}; order.push(aid); }
    r.n += 1;
    r.w += kwW(q);
    r.d[q.d] = (r.d[q.d]||0) + 1;
    a=S.answers[q.id];
    if(a){ r.done += 1; if(a.ok) r.ok += 1; }
    wr=wrcRec(q.id);
    if(wr && wr.n && wr.m!==1) r.wrong += 1;
  }
  var rows=[];
  for(i=0;i<order.length;i++){
    aid=order[i]; r=map[aid];
    var info=ANCHOR.map[aid]||{};
    r.name = info.n || aid;
    r.mod  = info.m || '';
    r.pin  = info.p || '';
    r.text = info.t || '';
    r.pct  = tot? r.w/tot*100 : 0;
    r.cost = r.n * (1 + 0.6*((r.d['挑战']||0)/r.n) + 0.3*((r.d['进阶']||0)/r.n));
    r.density = r.cost>0? r.pct/r.cost : 0;
    r.acc = r.done? Math.round(r.ok/r.done*100) : -1;
    r.must = (r.wrong>0 || (r.acc>=0 && r.acc<100))? 1 : 0;
    rows.push(r);
  }
  return {tot:tot, rows:rows, map:map};
}

function kwTiers(st){
  st = st || kwStat();
  // 选点依据是「分值」而不是「收益密度」：密度把题量当成本，会把题量大的核心知识点排到后面。
  // 实测按密度选，60 分档要 71 个点、还把第二大知识点挤出档外；按分值选只要 42 个点，且都在分值最高那一批。
  var sorted = st.rows.slice().sort(function(a,b){
    return (b.pct-a.pct) || (b.density-a.density) || (b.n-a.n);
  });
  var out={bands:{}, sorted:sorted, tot:st.tot, rows:st.rows};
  var t, need, ids, i, r, acc, qs, wq, must, done, ok;
  for(t=0;t<KW_TIER_DEF.length;t++){
    need=KW_TIER_DEF[t][2];
    ids=[]; acc=0; qs=0; wq=0; must=0; done=0; ok=0;
    for(i=0;i<sorted.length;i++){
      if(acc>=need && ids.length) break;
      r=sorted[i];
      ids.push(r.aid);
      acc += r.pct; qs += r.n; wq += r.wrong; must += r.must; done += r.done; ok += r.ok;
    }
    out.bands[KW_TIER_DEF[t][0]] = {
      key:KW_TIER_DEF[t][0], label:KW_TIER_DEF[t][1], need:need,
      ids:ids, pct:acc, qs:qs, wq:wq, must:must, done:done, ok:ok
    };
  }
  return out;
}

function kwTierHtml(T){
  var keys=['60','80','full'], h='', i, b;
  for(i=0;i<keys.length;i++){
    b=T.bands[keys[i]];
    h+='<button class="kw-btn'+(S.knowTier===keys[i]?' on':'')+'" data-kt="'+keys[i]+'" type="button">'+esc(b.label)+' · '+b.ids.length+' 个知识点</button>';
  }
  return h;
}

function kwBodyHtml(r){
  var ex=KNOW_EX[r.aid]||null;
  var h='';
  h+='<h4>这个知识点到底在说什么</h4>';
  var intro = (ex && ex.what) ? ex.what : (r.text || '');
  if (!intro) intro = '（题库里这一条还没写讲解，先用口诀记住：' + (r.pin || '—') + '）';
  h+='<p>'+esc(intro)+'</p>';
  if(ex && ex.ex && ex.ex.length){
    h+='<h4>举几个例子（照着例子理解，比背定义快）</h4><ul>';
    for(var i=0;i<ex.ex.length;i++) h+='<li>'+esc(ex.ex[i])+'</li>';
    h+='</ul>';
  }
  if(ex && ex.use && ex.use.length){
    h+='<h4>什么时候会用到 / 应用范围</h4><ul>';
    for(var j=0;j<ex.use.length;j++) h+='<li>'+esc(ex.use[j])+'</li>';
    h+='</ul>';
  }
  if(ex && ex.trap){
    h+='<h4>最容易错在哪</h4><p>'+esc(ex.trap)+'</p>';
  }
  h+='<h4>题目范围</h4>';
  h+='<p>本知识点在'+(SRC==='org'?'机构题库':'主题库')+'共 '+r.n+' 题（判断 '+(r.d['判断题']||0)+' / 单选 '+(r.d['单选题']||0)+' / 多选 '+(r.d['多选题']||0)+'），难度 基础 '+(r.d['基础']||0)+' / 进阶 '+(r.d['进阶']||0)+' / 挑战 '+(r.d['挑战']||0)+'，合计占全库 '+r.pct.toFixed(2)+' 分。</p>';
  return h;
}

function kwRowHtml(r, open, just){
  var tags='';
  if(r.wrong) tags+='<span class="kw-tag bad">待巩固 '+r.wrong+' 题</span>';
  if(r.acc===100 && r.done>0) tags+='<span class="kw-tag good">已全对</span>';
  else if(r.acc>=0) tags+='<span class="kw-tag">正确率 '+r.acc+'%（'+r.ok+'/'+r.done+'）</span>';
  else tags+='<span class="kw-tag">未练</span>';
  if(just) tags+='<span class="kw-tag">刚练完 · 正确率 '+just.pc+'%（'+just.ok+'/'+just.n+'）</span>';
  var h='<div class="kw-row'+(open?' open':'')+(just?' justdone':'')+'" data-kaid="'+esc(r.aid)+'">';
  h+='<div class="h" data-kact="toggle">';
  h+='<span class="aid">'+esc(r.aid)+'</span>';
  h+='<span class="nm">'+esc(r.name)+'</span>';
  h+=tags;
  h+='<span class="meta">'+r.pct.toFixed(2)+' 分 · '+r.n+' 题 · 密度 '+r.density.toFixed(2)+'</span>';
  h+='</div>';
  h+='<div class="pin">'+esc(r.pin||'—')+'</div>';
  h+='<div class="kw-bar"><i style="width:'+Math.min(100, r.pct*10).toFixed(1)+'%"></i></div>';
  h+='<div class="kw-body">'+kwBodyHtml(r);
  h+='<div class="kw-act">';
  h+='<button class="kw-btn pri sm" data-kact="drill" type="button">练这 '+r.n+' 题</button>';
  if(r.wrong) h+='<button class="kw-btn sm" data-kact="drillwrong" type="button">只练错过的 '+r.wrong+' 题</button>';
  h+='</div></div></div>';
  return h;
}

function renderKnowList(T, band, st){
  var box=$('#kwList');
  if(!box) return;
  st = st || kwStat();
  var set={}, i, r;
  for(i=0;i<band.ids.length;i++) set[band.ids[i]]=1;
  var list=[];
  for(i=0;i<st.rows.length;i++){ if(set[st.rows[i].aid]) list.push(st.rows[i]); }
  var q=(S.knowQ||'').toLowerCase();
  if(q) list=list.filter(function(x){ return (x.name+' '+x.pin+' '+x.text+' '+x.mod).toLowerCase().indexOf(q)>=0; });
  if(S.knowMod) list=list.filter(function(x){ return x.mod===S.knowMod; });
  if(S.knowOnly) list=list.filter(function(x){ return x.must; });
  var so=S.knowSort||'pct';
  list.sort(function(a,b){
    if(so==='pct') return (b.pct-a.pct) || (b.n-a.n);
    if(so==='n') return (b.n-a.n) || (b.pct-a.pct);
    if(so==='acc'){ var x=(a.acc<0?101:a.acc), y=(b.acc<0?101:b.acc); return (x-y) || (b.pct-a.pct); }
    return (b.density-a.density) || (b.pct-a.pct);
  });
  if(!list.length){
    box.innerHTML='<div class="kw-empty">这一档里没有匹配的知识点。<br>试试换档位、清掉搜索、或关掉「只看待巩固」。</div>';
    return;
  }
  var h='', just=null;
  if(S.kwJust && S.kwJust.aid && (Date.now()-(S.kwJust.t||0) < 30*60*1000) && S.kwJust.n){
    just={ ok:S.kwJust.ok, n:S.kwJust.n, pc:Math.round(S.kwJust.ok/S.kwJust.n*100) };
  }
  for(i=0;i<list.length;i++){
    h+=kwRowHtml(list[i], !!(S.knowOpen[list[i].aid]), (just && S.kwJust.aid===list[i].aid)? just : null);
  }
  box.innerHTML=h;
}

/* ================= 关键词页（第 7 页签） =================
   数据源：术语表脚本块（id=kw-terms）里的术语 + 当前 BANK 的题干与选项 + 当前 BANK 的题干与选项，
   全部在浏览器端实时计算 —— 切「900 题库 / 机构题库」自动重算，不嵌预计算结果。
   分档口径与「知识点」页是同一个分：判断 0.5 / 单选 1 / 多选 1.5，全库合计 = 满分。
   词是重叠集合（一道题能命中多个词），所以档位用贪心集合覆盖，不是按分值排序累加 ——
   排序累加会把「满分档」压成 27 个词（虚高），贪心才是「用最少的词覆盖目标分值」。 */
/* ================= 冲刺页（第 8 页签） =================
   依据：SuperMemo 20 条（理解先行 / 最小信息 / 单向填空）、检索练习 + 间隔 + 交错、
   SM-2 调度、Anki 卡片设计。数据全部来自现有题库与错题记录，不引入外部依赖。 */
var SP_CACHE=null;
var SP_TR_LABEL={ '概念挪用':'概念挪用','近似干扰':'近似干扰','同族词干扰':'同族词干扰','选项绝对化':'选项绝对化' };
var SP_TR_DESC={
  '概念挪用':'把 A 的定义套到 B 身上。识别：先问「主语是谁、说的是哪件事」，再看定义词是否被换掉。',
  '近似干扰':'只动一两个限定词（一定→普通、活动→职业）。识别：逐字比对选项与题干，找被替换的那个词。',
  '同族词干扰':'在术语家族里换成近义成员（标签/标注/标注流程）。识别：先定词义边界，再对号入座。',
  '选项绝对化':'加「所有 / 必须 / 一定 / 只能 / 无法」。识别：找一个反例，找得到就是 ×。'
};
var SP_KW_DESC={
  'abs':{ t:'绝对词', words:'所有 / 必须 / 一定 / 只能 / 完全 / 无法 / 任何 / 均', how:'判断题里出现绝对词，先找反例：现实里只要有一个例外，这句就是 ×。' },
  'neg':{ t:'否定词', words:'不 / 无 / 非 / 未 / 否 / 避免 / 防止 / 禁止', how:'先把否定词圈出来，弄清它否定的是哪半句，再看整句是否成立。' },
  'en': { t:'英文 / 术语', words:'Excel / Python / TensorFlow / API / ETL …', how:'中英混排最容易偷换：看清是「工具名」还是「功能名」，别把软件当方法。' },
  'num':{ t:'数字 / 时间', words:'100% / 每年一次 / 3 天 / 6 个月 / 5%', how:'数字是硬判据：频率、期限、比例只要错一个数字，整句就错。' }
};

function spAnchor(aid){ return (ANCHOR.map && ANCHOR.map[aid]) || null; }

/* 星级：按「分值秩」切分位（不按绝对阈值 —— 126 个点平均只有 0.79%，
   固定阈值会把 ★★★★★ 压成 1 个）。前 10% = 5★（约 13 个），前 28% = 4★ … */
function spStarByRank(rank, total, n){
  var q = rank / Math.max(1,total);
  var s = q<0.10 ? 5 : q<0.28 ? 4 : q<0.55 ? 3 : q<0.80 ? 2 : 1;
  if(n>=25 && s<5) s+=1;
  return Math.max(1, Math.min(5, s));
}
function spStars(k){ var o=''; for(var i=0;i<5;i++) o+= i<k? '★':'☆'; return o; }

/* 全量统计：126 个点的分值 / 题量 / 星级 / 口诀 / 错题数 */
function spStat(){
  if(SP_CACHE) return SP_CACHE;
  var st=kwStat(), tot=st.tot, map={}, i, q, aid, r;
  var score={}, cnt={}, mods={};
  for(i=0;i<BANK.length;i++){
    q=BANK[i]; aid=kwAid(q);
    score[aid]=(score[aid]||0)+kwW(q); cnt[aid]=(cnt[aid]||0)+1; mods[aid]=q.m||'';
  }
  var wrcWrong={};
  for(i=0;i<BANK.length;i++){
    q=BANK[i]; r=wrcRec(q.id);
    if(r && r.n>0 && r.m!==1) wrcWrong[kwAid(q)]=(wrcWrong[kwAid(q)]||0)+1;
  }
  var rows=[];
  for(var k in ANCHOR.map){
    var a=ANCHOR.map[k];
    var pct=(score[k]||0)/tot*100;
    rows.push({
      aid:k, name:a.n||k, mod:a.m||'', tip:a.p||'', n:cnt[k]||0, pct:pct,
      star:1, wrong:wrcWrong[k]||0, done:!!(S.sprintDone&&S.sprintDone[k])
    });
  }
  rows.sort(function(x,y){ return (y.pct-x.pct)||(y.n-x.n); });
  for(i=0;i<rows.length;i++){ rows[i].star=spStarByRank(i, rows.length, rows[i].n); }
  SP_CACHE={ tot:tot, rows:rows, byId:rows.reduce(function(m,x){ m[x.aid]=x; return m; },{}) };
  return SP_CACHE;
}
function spReset(){ SP_CACHE=null; }

/* 干扰类型聚合：哪几类坑最集中 */
function spTrStat(){
  var byType={}, i, q, aid;
  for(i=0;i<BANK.length;i++){
    q=BANK[i]; aid=kwAid(q);
    (q.tr||[]).forEach(function(t){
      if(!byType[t]) byType[t]={ n:0, byAid:{} };
      byType[t].n++; byType[t].byAid[aid]=(byType[t].byAid[aid]||0)+1;
    });
  }
  var out=[];
  for(var t in byType){
    var aids=Object.keys(byType[t].byAid).sort(function(a,b){ return byType[t].byAid[b]-byType[t].byAid[a]; });
    out.push({ type:t, n:byType[t].n, top:aids.slice(0,5).map(function(a){ return { aid:a, n:byType[t].byAid[a] }; }) });
  }
  out.sort(function(a,b){ return b.n-a.n; });
  return out;
}

/* 逻辑词聚合：判断题套路 */
function spKwStat(){
  var byKind={}, i, q;
  for(i=0;i<BANK.length;i++){
    q=BANK[i];
    (q.kw||[]).forEach(function(w){
      if(!byKind[w.k]) byKind[w.k]={ n:0, sample:null, byAid:{} };
      byKind[w.k].n++;
      var aid=kwAid(q); byKind[w.k].byAid[aid]=(byKind[w.k].byAid[aid]||0)+1;
      if(!byKind[w.k].sample) byKind[w.k].sample=q;
    });
  }
  return byKind;
}

function renderSprint(){
  var box=$('#view-sprint'); if(!box) return;
  spReset();
  var S1=spStat(), rows=S1.rows;
  var doneN=rows.filter(function(x){ return x.done; }).length;
  var wrongPts=rows.filter(function(x){ return x.wrong>0; });
  var star5=rows.filter(function(x){ return x.star>=5; });

  var el;
  el=$('#spHero');
  if(el){
    var done=0; for(var i=0;i<rows.length;i++) if(rows[i].done) done++;
    el.innerHTML=
      '<h2>⚡ 考前冲刺记忆</h2>'+
      '<p>126 个考点 → 一句口诀一条；按分值排星级；错题会反向点名「你该背哪几个」。先口诀、再错题、再易混、最后看判断套路。</p>'+
      '<div class="sp-count">'+
        '<div><b>'+rows.length+'</b>考点总数</div>'+
        '<div><b>'+star5.length+'</b>★★★★★ 必背</div>'+
        '<div><b>'+done+'</b>已背</div>'+
        '<div><b>'+wrongPts.length+'</b>错题点名</div>'+
        '<div class="sp-timer off" id="spTimerBox"><b id="spTimerTxt">--:--</b>倒计时</div>'+
      '</div>';
  }
  spRenderTimerBtns();
  spRenderCards(rows);
  spRenderMatrix(rows);
  spRenderWrong(wrongPts, rows);
  spRenderTr();
  spRenderKw();
  spRenderFocus(rows);
  bindSprint();
}

function spRenderTimerBtns(){
  var el=$('#spTimerBtns'); if(!el) return;
  var opts=[5,10,15,30];
  el.innerHTML=opts.map(function(m){
    return '<button class="kw-btn sm" type="button" data-spmin="'+m+'">⏱ '+m+' 分钟</button>';
  }).join('')+'<button class="kw-btn sm" type="button" data-spmin="0">停止</button>';
}

function spFilterRows(rows){
  var f=S.sprintFilter||'all';
  if(f==='5') return rows.filter(function(x){ return x.star>=5; });
  if(f==='todo') return rows.filter(function(x){ return !x.done; });
  if(f==='wrong') return rows.filter(function(x){ return x.wrong>0; });
  return rows;
}

function spRenderCards(rows){
  var el=$('#spCards'); if(!el) return;
  var list=spFilterRows(rows);
  var doneN=rows.filter(function(x){ return x.done; }).length;
  var pct=rows.length? Math.round(doneN/rows.length*100):0;
  var head='<div class="sp-bar"><i style="width:'+pct+'%"></i></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px" id="spFilters">'+
    [['all','全部 '+rows.length],['5',spStars(5)+' '+rows.filter(function(x){return x.star>=5;}).length],
     ['todo','未背 '+rows.filter(function(x){return !x.done;}).length],['wrong','错题点名 '+rows.filter(function(x){return x.wrong>0;}).length]]
      .map(function(p){ return '<button class="chip'+(S.sprintFilter===p[0]||(!S.sprintFilter&&p[0]==='all')?' on':'')+'" data-spf="'+p[0]+'" type="button">'+p[1]+'</button>'; }).join('')+
    '</div>';
  if(!list.length){ el.innerHTML=head+'<div class="kw-empty">这个筛选下没有考点，换个筛选试试。</div>'; return; }
  var h=head;
  for(var i=0;i<list.length;i++){
    var r=list[i];
    h+='<div class="sp-card" data-spk="'+esc(r.aid)+'">'+
      '<div class="h" data-spact="toggle">'+
        '<span class="kid">'+esc(r.aid)+'</span>'+
        '<span class="nm">'+esc(r.name)+'</span>'+
        '<span class="star">'+spStars(r.star)+'</span>'+
        (r.done? '<span class="done">已背</span>':'')+
        (r.wrong? '<span class="bad">错 '+r.wrong+'</span>':'')+
        '<span class="meta">'+r.pct.toFixed(2)+' 分 · '+r.n+' 题</span>'+
      '</div>'+
      '<div class="tip" data-spact="unmask"><span class="tip-txt">'+esc(r.tip||'（该点暂无口诀，看展开里的四段讲解）')+'</span><span class="tip-mask">🙈 想一下再点开（点击显示口诀）</span></div>'+
      '<div class="act">'+
        '<button class="kw-btn sm '+(r.done?'':'pri')+'" type="button" data-spact="mark">'+(r.done?'↩ 取消「已背」':'✓ 记住了')+'</button>'+
        '<button class="kw-btn sm" type="button" data-spact="mask">遮挡自测</button>'+
        '<button class="kw-btn sm" type="button" data-spact="toggle">展开四段讲解</button>'+
      '</div>'+
      '<div class="body">'+spBody(r)+'</div>'+
    '</div>';
  }
  el.innerHTML=h;
}

function spBody(r){
  var k=(typeof KNOW_EX!=='undefined'&&KNOW_EX)? KNOW_EX[r.aid] : null;
  var h='';
  if(k){
    if(k.what) h+='<div class="kw-sec"><b>这个点在说什么</b><div>'+esc(k.what)+'</div></div>';
    if(k.ex&&k.ex.length) h+='<div class="kw-sec"><b>举几个例子</b><div>'+k.ex.map(function(x){ return '· '+esc(x); }).join('<br>')+'</div></div>';
    if(k.use&&k.use.length) h+='<div class="kw-sec"><b>什么时候用得上</b><div>'+k.use.map(function(x){ return '· '+esc(x); }).join('<br>')+'</div></div>';
    if(k.trap) h+='<div class="kw-sec"><b>最容易错在哪</b><div>'+esc(k.trap)+'</div></div>';
  }else{
    h+='<div class="kw-sec"><b>这个点没有额外讲解</b><div>口诀与题量已在上方，直接练这个点的题最快。</div></div>';
  }
  var qs=[], i;
  for(i=0;i<BANK.length && qs.length<3;i++){ if(kwAid(BANK[i])===r.aid) qs.push(BANK[i]); }
  if(qs.length){
    h+='<div class="kw-sec"><b>原题语境（读一遍就知道它怎么考）</b>';
    qs.forEach(function(q){ h+='<div class="kw-eg">'+esc(q.q.length>90? q.q.slice(0,88)+'…' : q.q)+'</div>'; });
    h+='</div>';
  }
  return h;
}

function spRenderMatrix(rows){
  var el=$('#spMatrix'); if(!el) return;
  var h='<table class="sp-matrix"><thead><tr><th>★</th><th>考点</th><th>分值 / 题量</th><th>口诀（前 18 字）</th></tr></thead><tbody>';
  for(var i=0;i<rows.length;i++){
    var r=rows[i];
    h+='<tr><td style="white-space:nowrap;color:#f59e0b">'+spStars(r.star)+'</td>'+
      '<td><b>'+esc(r.aid)+'</b> '+esc(r.name)+'</td>'+
      '<td style="white-space:nowrap">'+r.pct.toFixed(2)+'%<br><span style="color:var(--r-tx3,#485a78);font-size:11.8px">'+r.n+' 题</span></td>'+
      '<td style="font-size:12.8px;color:var(--r-tx2,#28374d)">'+esc((r.tip||'').slice(0,18))+(r.tip&&r.tip.length>18?'…':'')+'</td></tr>';
  }
  h+='</tbody></table>';
  el.innerHTML=h;
}

function spRenderWrong(wrongPts, rows){
  var el=$('#spWrong'); if(!el) return;
  if(!wrongPts || !wrongPts.length){
    el.innerHTML='<div class="kw-empty">错题本是空的。先做 10 道练习或一套模拟考，错题会自动进这里，这一栏就会反向点名「你该背哪几个点」。</div>';
    return;
  }
  var sorted=wrongPts.slice().sort(function(a,b){ return (b.wrong*b.pct)-(a.wrong*a.pct); }).slice(0,12);
  var total=wrongPts.reduce(function(a,x){ return a+x.wrong; },0);
  var h='<div class="sp-item"><div class="t">你错了 '+total+' 题，集中在 '+wrongPts.length+' 个点</div>'+
    '<div class="d">按「错题数 × 分值」排序 —— 先背前排这几个，同样的时间能多拿更多分。</div></div>';
  h+='<div class="sp-list" style="margin-top:10px">';
  sorted.forEach(function(r){
    h+='<div class="sp-item" data-spw="'+esc(r.aid)+'">'+
      '<span class="cnt">错 '+r.wrong+' 题</span>'+
      '<div class="t"><span class="kid" style="font-family:var(--mono);color:var(--r-acc,#1d4ed8)">'+esc(r.aid)+'</span> '+esc(r.name)+' <span style="color:#f59e0b">'+spStars(r.star)+'</span></div>'+
      '<div class="d">'+esc(r.tip||'（暂无口诀）')+'</div>'+
      '<div style="margin-top:7px"><button class="kw-btn sm" type="button" data-spwact="open">看这 '+r.wrong+' 道错题</button></div>'+
      '<div class="sp-wq" style="display:none"></div>'+
      '</div>';
  });
  h+='</div>';
  el.innerHTML=h;
}

function spRenderTr(){
  var el=$('#spTr'); if(!el) return;
  var stats=spTrStat(), S1=spStat();
  var h='<div class="sp-item"><div class="t">题库里只有 4 类坑</div><div class="d">下面按命中题数排序。做题时先认清是哪一类，比死记答案快。</div></div>';
  h+='<div class="sp-list" style="margin-top:10px">';
  stats.forEach(function(t){
    var d=SP_TR_DESC[t.type]||'';
    h+='<div class="sp-item"><span class="cnt">'+t.n+' 题</span>'+
      '<div class="t">'+esc(t.type)+'</div>'+
      '<div class="d">'+esc(d)+'</div>';
    if(t.top.length){
      h+='<div class="d" style="margin-top:6px;font-size:12.8px;color:var(--r-tx3,#485a78)">最集中的点：';
      h+=t.top.map(function(x){ var a=S1.byId[x.aid]; return esc((a?a.name:x.aid))+'('+x.n+')'; }).join(' · ');
      h+='</div>';
    }
    h+='</div>';
  });
  h+='</div>';
  el.innerHTML=h;
}

function spRenderKw(){
  var el=$('#spKw'); if(!el) return;
  var st=spKwStat();
  var order=['abs','neg','en','num'];
  var h='<div class="sp-item"><div class="t">判断题只有 4 种判法</div><div class="d">题库里有 391 道题带逻辑标记词。看到触发词就走对应那条，比逐句读快 3 倍。</div></div>';
  h+='<div class="sp-list" style="margin-top:10px">';
  order.forEach(function(k){
    var d=SP_KW_DESC[k]; if(!d) return;
    var s=st[k]||{n:0};
    h+='<div class="sp-item"><span class="cnt">'+s.n+' 题</span>'+
      '<div class="t">'+(k==='abs'?'①':(k==='neg'?'②':(k==='en'?'③':'④')))+' '+esc(d.t)+'</div>'+
      '<div class="d">触发词：<b>'+esc(d.words)+'</b></div>'+
      '<div class="d">'+esc(d.how)+'</div>'+
      (s.sample? '<div class="kw-eg" style="margin-top:6px">'+esc(s.sample.q.length>86? s.sample.q.slice(0,84)+'…' : s.sample.q)+'</div>':'')+
      '</div>';
  });
  h+='</div>';
  el.innerHTML=h;
}

function spRenderFocus(rows){
  var el=$('#spFocus'); if(!el) return;
  var pool=rows.filter(function(x){ return x.star>=5; });
  if(!pool.length) pool=rows.slice(0,15);
  var i=(S.sprintIdx||0)%pool.length;
  S.sprintIdx=i;
  var r=pool[i];
  el.innerHTML='<div class="fk">'+esc(r.aid)+' · 第 '+(i+1)+' / '+pool.length+' · '+spStars(r.star)+'</div>'+
    '<div class="fn">'+esc(r.name)+'</div>'+
    '<div class="ft">'+esc(r.tip||'（暂无口诀）')+'</div>'+
    '<div class="fp">'+r.pct.toFixed(2)+' 分 · '+r.n+' 题 · 模块 '+esc(r.mod)+'</div>';
  var btns=$('#spFocusBtns');
  if(btns) btns.innerHTML='<button class="kw-btn sm" type="button" data-spfocus="prev">← 上一条</button>'+
    '<button class="kw-btn sm pri" type="button" data-spfocus="next">下一条 →</button>'+
    '<button class="kw-btn sm" type="button" data-spplay="'+(SP_PLAY?'stop':'start')+'">'+(SP_PLAY?'⏸ 停止自动':'▶ 自动播放 8s')+'</button>';
}

/* 计时器 */
/* 速览自动播放：每 8 秒切一条 */
var SP_PLAY=null;
function spPlayStart(){
  if(SP_PLAY) clearInterval(SP_PLAY);
  SP_PLAY=setInterval(function(){
    var S1=spStat(), pool=S1.rows.filter(function(x){ return x.star>=5; });
    if(!pool.length) pool=S1.rows.slice(0,15);
    S.sprintIdx=((S.sprintIdx||0)+1)%pool.length;
    spRenderFocus(S1.rows);
  }, 8000);
}
function spPlayStop(){ if(SP_PLAY){ clearInterval(SP_PLAY); SP_PLAY=null; } }

var SP_T=null;
function spTimerStart(min){
  if(SP_T){ clearInterval(SP_T); SP_T=null; }
  var box=$('#spTimerBox'), txt=$('#spTimerTxt');
  if(!min){ if(box) box.className='sp-timer off'; if(txt) txt.textContent='--:--'; return; }
  var left=min*60;
  function tick(){
    var m=Math.floor(left/60), s=left%60;
    if(txt) txt.textContent=(m<10?'0':'')+m+':'+(s<10?'0':'')+s;
    if(left<=0){ clearInterval(SP_T); SP_T=null; if(txt) txt.textContent='00:00'; try{ toast('⏱ 时间到 · 进入下一步'); }catch(e){} return; }
    left--;
  }
  if(box) box.className='sp-timer';
  tick();
  SP_T=setInterval(tick,1000);
}

function bindSprint(){
  var v=$('#view-sprint'); if(!v || v.__spb) return; v.__spb=1;
  v.addEventListener('click', function(e){
    var t=e.target; if(!t||!t.closest) return;
    /* 筛选 */
    var f=t.closest('[data-spf]');
    if(f){ S.sprintFilter=f.getAttribute('data-spf'); save(); renderSprint(); return; }
    /* 星级筛选卡（步骤） */
    var st=t.closest('[data-spgo]');
    if(st){ var to=st.getAttribute('data-spgo'); var el=document.getElementById(to); if(el&&el.scrollIntoView) el.scrollIntoView({block:'start'}); return; }
    /* 计时器 */
    var tm=t.closest('[data-spmin]');
    if(tm){ spTimerStart(parseInt(tm.getAttribute('data-spmin'),10)); return; }
    /* 卡片动作 */
    var a=t.closest('[data-spact]');
    if(a){
      var card=a.closest('.sp-card'); if(!card) return;
      var k=card.getAttribute('data-spk');
      var act=a.getAttribute('data-spact');
      if(act==='toggle'){ card.classList.toggle('open'); return; }
      if(act==='mask'){ card.classList.add('masked'); return; }
      if(act==='unmask'){ if(card.classList.contains('masked')){ card.classList.remove('masked'); } return; }
      if(act==='mark'){
        S.sprintDone=S.sprintDone||{};
        if(S.sprintDone[k]) delete S.sprintDone[k]; else S.sprintDone[k]=1;
        save(); renderSprint(); return;
      }
    }
    /* 错题点名：展开该点的错题 */
    var wb=t.closest('[data-spwact]');
    if(wb){
      var witem=wb.closest('[data-spw]'); if(!witem) return;
      var waid=witem.getAttribute('data-spw');
      var boxw=witem.querySelector('.sp-wq');
      if(boxw && !boxw.getAttribute('data-filled')){
        var list=[];
        for(var qi=0;qi<BANK.length;qi++){
          var qq=BANK[qi];
          if(kwAid(qq)!==waid) continue;
          var rec=wrcRec(qq.id);
          if(!rec || !rec.n || rec.m===1) continue;
          list.push(qq);
        }
        list=list.slice(0,8);
        var wh='';
        list.forEach(function(qq,ii){
          wh+='<div class="kw-eg" style="margin-top:8px">'+
            '<b>'+(ii+1)+'. </b>'+esc(qq.q.length>80? qq.q.slice(0,78)+'…' : qq.q)+
            '<div style="margin-top:3px;color:var(--r-tx2,#28374d);font-size:12.6px">答：<b>'+esc(qq.t==='判断题'? qq.a : String(qq.a).split('').join('、'))+'</b>'+
            (qq.e? ' · '+esc(qq.e.slice(0,56))+'…' : '')+'</div></div>';
        });
        if(!list.length) wh='<div class="kw-empty" style="padding:8px 0">这些题已被判为「已掌握」，去错题本看更全。</div>';
        boxw.innerHTML=wh; boxw.setAttribute('data-filled','1');
      }
      var show = boxw.style.display==='none';
      boxw.style.display = show? 'block':'none';
      wb.textContent = show? '收起 ↑' : '看这 '+witem.querySelector('.cnt').textContent.replace('错 ','').replace(' 题','')+' 道错题';
      return;
    }
    /* 自动播放开关 */
    var pb=t.closest('[data-spplay]');
    if(pb){
      var cmd=pb.getAttribute('data-spplay');
      if(cmd==='start') spPlayStart(); else spPlayStop();
      var S2=spStat(); spRenderFocus(S2.rows);
      return;
    }
    /* 30 分钟速览翻页 */
    var fc=t.closest('[data-spfocus]');
    if(fc){
      var S1=spStat(), pool=S1.rows.filter(function(x){ return x.star>=5; });
      if(!pool.length) pool=S1.rows.slice(0,15);
      var dir=fc.getAttribute('data-spfocus');
      S.sprintIdx=((S.sprintIdx||0)+(dir==='next'?1:-1)+pool.length)%pool.length;
      save(); spRenderFocus(S1.rows); return;
    }
  });
}
try{ window.__sprintApi={ stat:function(){ return spStat(); }, tr:spTrStat, kw:spKwStat, timer:spTimerStart, render:renderSprint }; }catch(e){}

var KWT=null, KWC=null;
var KW_CATN={data:'数据',model:'模型算法',tool:'工具平台',design:'设计交互',biz:'业务运营',pro:'职业素养',train:'培训教学'};

function kwTerms(){
  if(KWT) return KWT;
  try{ var e4=document.getElementById('kw-terms'); KWT=((window.__D_KWTERMS || (e4? JSON.parse(e4.textContent||'{}') : {})).terms)||[]; }catch(e){ KWT=[]; }
  return KWT;
}
/* 归一化：小写 + 去掉空格 / 连字符 / 下划线 / 点 / 斜杠，所以 Write 与 Write 一致、Power BI 与 PowerBI 一致 */
function kwCn(s){ return String(s==null?'':s).toLowerCase().replace(/[\s\-_.\/]/g,''); }
function kwAsc(s){ return /^[a-z0-9+]+$/.test(s); }
/* 英文别名必须过词边界，否则 AI 会命中 AIM、BI 会命中 BIG */
function kwIn(T,A){
  if(!A) return false;
  if(kwAsc(A)){
    var i=T.indexOf(A);
    while(i>=0){
      var b=i>0? T.charAt(i-1):'', c=(i+A.length<T.length)? T.charAt(i+A.length):'';
      if(!(b && /[a-z0-9]/.test(b)) && !(c && /[a-z0-9]/.test(c))) return true;
      i=T.indexOf(A,i+1);
    }
    return false;
  }
  return T.indexOf(A)>=0;
}

function kwBuild(){
  var terms=kwTerms();
  if(KWC && KWC.src===SRC && KWC.n===BANK.length && KWC.first===BANK[0].id) return KWC;
  var i,j,q,ks,jj, t, al, A=[];
  for(i=0;i<terms.length;i++){ t=terms[i]; al=[]; for(j=0;j<t.alias.length;j++) al.push(kwCn(t.alias[j])); A.push(al); }
  var rows={}, idx={}, tot=0;
  for(i=0;i<terms.length;i++){
    t=terms[i];
    rows[t.id]={id:t.id,name:t.name,cat:t.cat,catn:KW_CATN[t.cat]||t.cat,n:0,sc:0,stem:0,types:{},mods:{},anchors:{},samples:[],qs:[]};
  }
  for(i=0;i<BANK.length;i++){
    q=BANK[i]; tot+=kwW(q);
    var stem=kwCn(q.q), opt='', ks2=q.o? Object.keys(q.o):[];
    for(j=0;j<ks2.length;j++) opt+=kwCn(q.o[ks2[j]])+'|';
    var tel=stem+'|'+opt, hit=[];
    for(t=0;t<terms.length;t++){
      al=A[t]; var ok=false, inS=false;
      for(j=0;j<al.length;j++){ if(kwIn(tel,al[j])){ ok=true; if(kwIn(stem,al[j])) inS=true; break; } }
      if(!ok) continue;
      var id=terms[t].id; hit.push(id);
      var r=rows[id]; r.n++; r.sc+=kwW(q); if(inS) r.stem++;
      if(q.t) r.types[q.t]=(r.types[q.t]||0)+1;
      if(q.m) r.mods[q.m]=(r.mods[q.m]||0)+1;
      var aid=kwAid(q); r.anchors[aid]=(r.anchors[aid]||0)+1;
      r.qs.push(q.id);
      if(r.samples.length<3 && q.q && q.q.length>12) r.samples.push(q.q.length>90? q.q.slice(0,88)+'…' : q.q);
    }
    if(hit.length) idx[q.id]=hit;
  }
  var list=[], am, top, tn, sh;
  for(i=0;i<terms.length;i++){
    var rr=rows[terms[i].id]; if(!rr.n) continue;
    am=Object.keys(rr.anchors); top=0; tn='';
    for(j=0;j<am.length;j++){ if(rr.anchors[am[j]]>top){ top=rr.anchors[am[j]]; tn=am[j]; } }
    rr.pct=+(rr.sc/tot*100).toFixed(2);
    rr.anchorN=am.length; rr.topAid=tn; rr.topShare=+(top/rr.n).toFixed(2);
    /* 通用词 = 横跨 ≥5 个知识点、且最强锚点占比 < 25%：这类词（测试 / 评估 / 效率）覆盖分高但不指向具体考点 */
    rr.generic=(rr.anchorN>=5 && rr.topShare<0.25);
    list.push(rr);
  }
  list.sort(function(a,b){ return (b.pct-a.pct)||(b.n-a.n); });
  KWC={src:SRC,n:BANK.length,first:BANK[0].id,tot:tot,list:list,idx:idx,byId:rows};
  KWC.tiers=kwTiersOf(KWC);
  return KWC;
}

function kwTiersOf(C){
  var idW={}, i;
  for(i=0;i<BANK.length;i++) idW[BANK[i].id]=kwW(BANK[i]);
  /* 档位只在考点词上切：通用词（测试 / 评估 / 效率 / 监控）横跨多模块、不指向具体考点，
     算进档位会让 60 分档只剩一两个术语、失去突击意义 —— 它们单列，不参与档位。 */
  var focus=[], fi;
  for(fi=0;fi<C.list.length;fi++){ if(!C.list[fi].generic) focus.push(C.list[fi]); }
  function greedy(target){
    var un={}, k; for(k in idW) un[k]=idW[k];
    var pool=focus.slice(), chosen=[], acc=0, qs=0;
    while(acc<target-1e-9 && pool.length){
      var bi=-1, bg=-1, p, jj, g;
      for(p=0;p<pool.length;p++){
        g=0; var qq=pool[p].qs;
        for(jj=0;jj<qq.length;jj++){ if(un[qq[jj]]) g+=un[qq[jj]]; }
        if(g>bg){ bg=g; bi=p; }
      }
      if(bi<0||bg<=0) break;
      var sel=pool[bi];
      for(jj=0;jj<sel.qs.length;jj++){ if(un[sel.qs[jj]]){ delete un[sel.qs[jj]]; qs++; } }
      acc+=bg; chosen.push(sel.id); pool.splice(bi,1);
    }
    return {ids:chosen, score:+acc.toFixed(2), qs:qs};
  }
  var out={tot:C.tot, focusN:focus.length, genericN:C.list.length-focus.length};
  out['60']=greedy(C.tot*0.6); out['80']=greedy(C.tot*0.8);
  var gAll=greedy(C.tot), allIds=[];
  for(fi=0;fi<focus.length;fi++) allIds.push(focus[fi].id);
  out.full={ids:allIds, score:gAll.score, qs:gAll.qs};
  out.capScore=gAll.score;
  return out;
}

function kwRecName(aid){
  var m=(typeof ANCHOR!=='undefined' && ANCHOR && ANCHOR.map)? ANCHOR.map[aid]:null;
  return (m && m.n) || aid;
}

/* ===== 词典式渲染：清单 + 卡片 + 图谱（无练题入口） ===== */
var KWD=null;
function kwDefs(){
  if(KWD) return KWD;
  try{ var e5=document.getElementById('kw-defs'); KWD=((window.__D_KWDEFS || (e5? JSON.parse(e5.textContent||'{}') : {})).defs)||{}; }catch(e){ KWD={}; }
  return KWD;
}
function kwMd(s){
  return esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
}
function kwTypesTxt(r){
  var t=[]; ['判断题','单选题','多选题'].forEach(function(k){ if(r.types[k]) t.push(k+' '+r.types[k]); });
  return t.join(' / ');
}
function kwBands(C,T){
  var allIds=[]; for(var i=0;i<C.list.length;i++) allIds.push(C.list[i].id);
  return {
    '60':{ids:T['60'].ids, score:T['60'].score, qs:T['60'].qs, tgt:T.tot*0.6},
    '80':{ids:T['80'].ids, score:T['80'].score, qs:T['80'].qs, tgt:T.tot*0.8},
    'full':{ids:T.full.ids, score:T.full.score, qs:T.full.qs, tgt:T.tot},
    'all':{ids:allIds, score:T.full.score, qs:T.full.qs, tgt:T.tot}
  };
}
function renderKw(){
  var box=$('#view-kw'); if(!box) return;
  var C=kwBuild(), T=C.tiers, bands=kwBands(C,T);
  var tier=S.kwTier||'60';
  if(['all','60','80','full'].indexOf(tier)<0){ tier='60'; S.kwTier='60'; }
  var band=bands[tier], defs=kwDefs();

  var meta={'60':['60 分档','先保 60 分要背的'],'80':['80 分档','再往上冲 80 分'],'full':['满分档','全部考点词'],'all':['全部术语','连通用词一起查（词典模式）']};
  var bt='';
  ['60','80','full','all'].forEach(function(k){
    var b=bands[k], m=meta[k];
    bt+='<button class="kw-tier'+(tier===k?' on':'')+'" data-wt="'+k+'" type="button"><b>'+m[0]+'</b><span>'+
        b.ids.length+' 个术语'+(k==='all'?'':' · 覆盖 '+b.score.toFixed(1)+' / 目标 '+b.tgt.toFixed(0)+' 分')+
        '<i>'+m[1]+'</i></span></button>';
  });
  $('#kwTiers2').innerHTML=bt;

  var withDef=0, defN=0;
  for(var i=0;i<C.list.length;i++){ if(defs[C.list[i].id]) withDef++; }
  for(var k in defs) defN++;
  var kv='';
  kv+='<div><b>'+band.ids.length+'</b><span>本档术语 / 全库 '+C.list.length+' 个</span></div>';
  kv+='<div><b>'+withDef+'</b><span>其中有精讲的</span></div>';
  kv+='<div><b>'+band.score.toFixed(1)+'</b><span>覆盖分值（全库 '+C.tot+' 分）</span></div>';
  kv+='<div><b>'+band.qs+'</b><span>覆盖题量 / 全库 '+BANK.length+'</span></div>';
  kv+='<div><b>'+T.capScore.toFixed(0)+'</b><span>术语覆盖上限（分）</span></div>';
  kv+='<div><b>'+defN+'</b><span>精讲词条总数（跨题库通用）</span></div>';
  $('#kwKv2').innerHTML=kv;

  var basis='';
  basis+='<b>这个页面是「术语词典」，不是刷题页</b> —— 它回答三件事：这个词**是什么**、怎么**记住它**、考试**用在哪**。<br>';
  basis+='<div class="bstep"><i>①</i> 术语表共 <code>'+kwTerms().length+'</code> 条，覆盖数据、模型算法、统计、评估指标、NLP、计算机视觉、数据工程、标注质检、工具语言、设计交互、业务运营、职业法务、培训教学 13 类；在本题库里出现的有 <code>'+C.list.length+'</code> 个。</div>';
  basis+='<div class="bstep"><i>②</i> 词从**题干和选项**里抽：一题只要有任一处出现该词就计一次，按题型折算分值（判断 0.5 / 单选 1 / 多选 1.5），与「知识点」页同一个分，所以「60 分档」和卷面的 60 分是同一个 60 分。</div>';
  basis+='<div class="bstep"><i>③</i> 一道题能同时命中多个词，所以档位用**贪心集合覆盖**（每轮挑新增未覆盖分值最多的词），不是排序累加——排序累加会把同一道题的分算四遍，满分档虚高到几十个词。</div>';
  basis+='<div class="bstep"><i>④</i> 档位**只在考点词上切**：横跨 ≥5 个知识点、最强锚点占比不到 25% 的词（测试 / 评估 / 效率 / 监控）判为通用词，单列、不入档，否则 60 分档只剩一两个术语。代价是术语覆盖有天花板：本库 <code>'+T.capScore.toFixed(1)+'</code> 分（'+(T.capScore/C.tot*100).toFixed(1)+'%），余下 '+(C.tot-T.capScore).toFixed(1)+' 分是没术语的纯理解题。</div>';
  basis+='<div class="btip"><b>怎么背（给突击用）</b>：先按 <b>60 分档</b> 从上往下过一遍，每张卡只读三句——「是什么」抓住概念、「怎么记住」抓住抓手、「考/用在哪」抓住出题方式；第二遍只看「是什么」一行速记，能自己说出剩下两句就算过。</div>';
  $('#kwBasis2').innerHTML=String(basis).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');

  var cnt=$('#kwCount2');
  if(cnt) cnt.textContent='本档 '+band.ids.length+' 个术语'+(tier==='all'?'':' · 覆盖 '+band.score.toFixed(1)+' 分 / '+band.qs+' 题');

  renderKwGraph(C, band);
  renderKwList(C, band);
  bindKw();
}
function renderKwList(C, band){
  var box=$('#kwList2'); if(!box) return;
  var defs=kwDefs(), set={}, i, x;
  for(i=0;i<band.ids.length;i++) set[band.ids[i]]=1;
  var rows=[];
  for(i=0;i<C.list.length;i++){ x=C.list[i]; if(set[x.id]) rows.push(x); }
  var q=(S.kwQ||'').toLowerCase();
  if(q) rows=rows.filter(function(r){
    var df=defs[r.id]||{};
    return (r.name+' '+r.catn+' '+(df.d||'')+' '+(df.u||'')).toLowerCase().indexOf(q)>=0;
  });
  if(S.kwCat) rows=rows.filter(function(r){ return r.cat===S.kwCat; });
  if(S.kwOnly) rows=rows.filter(function(r){ return !!defs[r.id]; });
  var so=S.kwSort||'pct';
  rows.sort(function(a,b){
    if(so==='pct') return (b.pct-a.pct)||(b.n-a.n);
    if(so==='n') return (b.n-a.n)||(b.pct-a.pct);
    if(so==='name') return String(a.name).localeCompare(String(b.name),'zh');
    return (a.anchorN-b.anchorN)||(b.pct-a.pct);
  });
  if(!rows.length){ box.innerHTML='<div class="kw-empty">这一档没有匹配的术语。<br>试试换档位、清空搜索、或取消「只看有精讲的」。</div>'; return; }
  var h='', open=S.kwOpen||{};
  for(i=0;i<rows.length;i++) h+=kwTermRowHtml(rows[i], !!open[rows[i].id], defs[rows[i].id]);
  box.innerHTML=h;
}
function kwTermRowHtml(r, open, def){
  var h='<div class="kw-row'+(open?' open':'')+'" data-wid="'+esc(r.id)+'">';
  h+='<div class="h" data-wact="toggle">';
  h+='<span class="aid">'+esc(r.name)+'</span>';
  h+='<span class="kw-tag">'+esc(r.catn)+'</span>';
  if(def) h+='<span class="kw-tag good">精讲</span>';
  if(r.generic) h+='<span class="kw-tag warn">通用</span>';
  h+='<span class="meta">'+r.pct.toFixed(2)+' 分 · '+r.n+' 题</span>';
  h+='</div>';
  h+='<div class="kw-oneline">'+(def? kwMd(def.d) : '<i>本词在题库出现 '+r.n+' 题，暂无精讲</i>')+'</div>';
  h+='<div class="kw-body">'+kwCardBody(r, def)+'</div></div>';
  return h;
}
function kwCardBody(r, def){
  var h='';
  if(!def){
    h+='<div class="kw-sec"><b>本词暂无精讲</b><div>它在本题库出现 '+r.n+' 题、折算 '+r.pct.toFixed(2)+' 分，题型：'+kwTypesTxt(r)+'。可先看它映射的知识点：</div>';
    h+='<div class="kw-map">'+kwAncHtml(r)+'</div></div>';
    return h;
  }
  h+='<div class="kw-sec"><b>是什么</b><div>'+kwMd(def.d)+'</div></div>';
  if(def.m) h+='<div class="kw-sec"><b>怎么记住</b><div>'+kwMd(def.m)+'</div></div>';
  if(def.u) h+='<div class="kw-sec"><b>考 / 用在哪</b><div>'+kwMd(def.u)+'</div></div>';
  if(def.x) h+='<div class="kw-sec"><b>别和它混</b><div>'+kwMd(def.x)+'</div></div>';
  h+='<div class="kw-sec"><b>题库位置</b><div>出现 '+r.n+' 题（题干含 '+r.stem+' 题、只在选项里 '+(r.n-r.stem)+' 题），折算 '+r.pct.toFixed(2)+' 分；题型：'+kwTypesTxt(r)+'；映射 '+r.anchorN+' 个知识点</div></div>';
  if(r.samples && r.samples.length){
    h+='<div class="kw-sec"><b>原题语境</b>';
    for(var i=0;i<Math.min(2,r.samples.length);i++) h+='<div class="kw-eg">'+esc(r.samples[i])+'</div>';
    h+='</div>';
  }
  h+='<div class="kw-sec"><b>它对应的知识点</b><div class="kw-map">'+kwAncHtml(r)+'</div></div>';
  return h;
}
function kwAncHtml(r){
  var am=Object.keys(r.anchors).sort(function(a,b){ return r.anchors[b]-r.anchors[a]; }).slice(0,6), h='';
  for(var i=0;i<am.length;i++) h+='<span class="kw-anc">'+esc(am[i]+' '+kwRecName(am[i]))+'<i>'+r.anchors[am[i]]+' 题</i></span>';
  return h;
}
function renderKwGraph(C, band){
  var box=$('#kwGraph'); if(!box) return;
  var set={}, i, j;
  for(i=0;i<band.ids.length;i++) set[band.ids[i]]=1;
  var words=[];
  for(i=0;i<C.list.length;i++){ var w=C.list[i]; if(set[w.id]) words.push(w); }
  words=words.slice(0,28);
  var sub=$('#kwGraphSub');
  if(sub) sub.textContent='外圈术语 × 内圈知识点，画本档覆盖分值最高的 '+words.length+' 个';
  if(!words.length){ box.innerHTML='<div class="kw-empty">本档没有术语可画，换个档位试试。</div>'; return; }
  var aScore={};
  for(i=0;i<words.length;i++){
    var an=Object.keys(words[i].anchors);
    for(j=0;j<an.length;j++) aScore[an[j]]=(aScore[an[j]]||0)+words[i].anchors[an[j]];
  }
  var aids=Object.keys(aScore).sort(function(a,b){ return aScore[b]-aScore[a]; }).slice(0,15);
  var W=820, H=560, cx=W/2, cy=H/2, wN=words.length, aN=aids.length, wp=[], ap=[];
  for(i=0;i<wN;i++){ var a1=-Math.PI/2+i*2*Math.PI/wN; wp.push([cx+322*Math.cos(a1), cy+220*Math.sin(a1)]); }
  for(i=0;i<aN;i++){ var a2=-Math.PI/2+i*2*Math.PI/aN; ap.push([cx+126*Math.cos(a2), cy+88*Math.sin(a2)]); }
  var ai={}; for(i=0;i<aN;i++) ai[aids[i]]=i;
  var lines='';
  for(i=0;i<words.length;i++){
    var ks=Object.keys(words[i].anchors);
    for(j=0;j<ks.length;j++){
      var ai2=ai[ks[j]]; if(ai2===undefined) continue;
      var cw=words[i].anchors[ks[j]];
      lines+='<line x1="'+wp[i][0].toFixed(1)+'" y1="'+wp[i][1].toFixed(1)+'" x2="'+ap[ai2][0].toFixed(1)+'" y2="'+ap[ai2][1].toFixed(1)+'" stroke="currentColor" stroke-opacity="'+(0.07+Math.min(0.33,cw/14)).toFixed(2)+'" stroke-width="'+(0.6+Math.min(2.4,cw/7)).toFixed(1)+'"/>';
    }
  }
  var wg='', ag='';
  for(i=0;i<words.length;i++){
    var rr=7+Math.min(11,words[i].pct*1.6), up=(i%2===0);
    var ty=up? (wp[i][1]-rr-6) : (wp[i][1]+rr+13);
    wg+='<g class="kg-w" data-wid="'+esc(words[i].id)+'"><circle cx="'+wp[i][0].toFixed(1)+'" cy="'+wp[i][1].toFixed(1)+'" r="'+rr.toFixed(1)+'"/>'+
        '<text x="'+wp[i][0].toFixed(1)+'" y="'+ty.toFixed(1)+'">'+esc(words[i].name)+'</text></g>';
  }
  for(i=0;i<aN;i++){
    ag+='<g class="kg-a"><circle cx="'+ap[i][0].toFixed(1)+'" cy="'+ap[i][1].toFixed(1)+'" r="4.5"/>'+
        '<text x="'+ap[i][0].toFixed(1)+'" y="'+(ap[i][1]+16).toFixed(1)+'">'+esc(aids[i])+'</text></g>';
  }
  box.innerHTML='<svg class="kg-svg" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="术语与知识点关系图">'+lines+ag+wg+'</svg>'+
    '<div class="kw-legend">外圈＝术语（圆越大覆盖分值越高，最多 '+words.length+' 个）；内圈＝知识点锚点（K 编号）；连线＝该词在这些知识点的题里出现过，线越粗出现越多。点术语直接展开它的词条。</div>';
}
function bindKw(){
  var v=$('#view-kw'); if(!v || v.__kb) return; v.__kb=1;
  v.addEventListener('click', function(e){
    var t=e.target; if(!t || !t.closest) return;
    var tb=t.closest('[data-wt]');
    if(tb){ S.kwTier=tb.getAttribute('data-wt'); save(); renderKw(); return; }
    var gw=t.closest('.kg-w');
    if(gw){ var wid0=gw.getAttribute('data-wid'); if(wid0){ S.kwOpen=S.kwOpen||{}; S.kwOpen[wid0]=1; renderKw(); } return; }
    var a=t.closest('[data-wact]');
    if(!a) return;
    var row=a.closest('.kw-row'), wid=row? row.getAttribute('data-wid'):'';
    var act=a.getAttribute('data-wact');
    if(act==='toggle'){ if(wid){ S.kwOpen=S.kwOpen||{}; if(S.kwOpen[wid]) delete S.kwOpen[wid]; else S.kwOpen[wid]=1; renderKw(); } return; }
  });
  var si=$('#kwSearch2');
  if(si && !si.__kb){ si.__kb=1; var tm=null;
    si.addEventListener('input', function(){ clearTimeout(tm); tm=setTimeout(function(){ S.kwQ=si.value||''; renderKw(); },140); }); }
  var ca=$('#kwCat2');
  if(ca && !ca.__kb){
    ca.__kb=1;
    var C=kwBuild(), cats={}, i, k;
    for(i=0;i<C.list.length;i++) cats[C.list[i].cat]=KW_CATN[C.list[i].cat]||C.list[i].cat;
    var oh='<option value="">全部类别</option>';
    for(k in cats) oh+='<option value="'+esc(k)+'">'+esc(cats[k])+'</option>';
    ca.innerHTML=oh; ca.value=S.kwCat||'';
    ca.onchange=function(){ S.kwCat=ca.value||''; save(); renderKw(); };
  }
  var so=$('#kwSort2');
  if(so && !so.__kb){ so.__kb=1; so.value=S.kwSort||'pct'; so.onchange=function(){ S.kwSort=so.value; save(); renderKw(); }; }
  var on=$('#kwOnly2');
  if(on && !on.__kb){ on.__kb=1; on.checked=S.kwOnly!==0; on.onchange=function(){ S.kwOnly=on.checked?1:0; save(); renderKw(); }; }
  var ex=$('#kwExpand2');
  if(ex && !ex.__kb){
    ex.__kb=1;
    ex.onclick=function(){
      var C=kwBuild(), bands=kwBands(C,C.tiers), band=bands[S.kwTier||'60'];
      var allOpen=true, i, id;
      for(i=0;i<band.ids.length;i++){ id=band.ids[i]; if(!(S.kwOpen||{})[id]){ allOpen=false; break; } }
      S.kwOpen={};
      if(!allOpen){ for(i=0;i<band.ids.length;i++) S.kwOpen[band.ids[i]]=1; }
      save(); renderKw(); ex.textContent=allOpen? '全部展开':'全部收起';
    };
  }
}
try{ window.__kwApi={ build:kwBuild, terms:kwTerms, defs:kwDefs, tiers:function(){ return kwBuild().tiers; }, list:function(){ return kwBuild().list; }, tier0:function(){ return S.kwTier; }, render:renderKw }; }catch(e){}

function renderKnow(){
  var box=$('#view-know');
  if(!box) return;
  var st=kwStat(), T=kwTiers(st);
  var tier=S.knowTier;
  if(tier!=='60' && tier!=='80' && tier!=='full'){ tier='60'; S.knowTier='60'; }
  var band=T.bands[tier];
  var el;
  el=$('#kwTiers'); if(el) el.innerHTML=kwTierHtml(T);

  var accTxt = band.done? Math.round(band.ok/band.done*100)+'%' : '—';
  var kv='';
  kv+='<div><b>'+band.pct.toFixed(1)+'</b><span>本档覆盖分值（满分 100）</span></div>';
  kv+='<div><b>'+band.ids.length+'</b><span>知识点个数 / 全库 '+st.rows.length+'</span></div>';
  kv+='<div><b>'+band.qs+'</b><span>覆盖题量 / 全库 '+BANK.length+'</span></div>';
  kv+='<div><b>'+band.must+'</b><span>待巩固知识点</span></div>';
  kv+='<div><b>'+accTxt+'</b><span>你在这档的正确率（'+band.ok+'/'+band.done+'）</span></div>';
  kv+='<div><b>'+(100-band.pct).toFixed(1)+'</b><span>距离满分还差（分）</span></div>';
  el=$('#kwKv'); if(el) el.innerHTML=kv;

  var basis='';
  basis+='<b>怎么推出来的（换个题库也成立，不是给这套题量身定的）</b><br>';
  basis+='<div class="bstep"><i>①</i> 每道题按题型折算成分：判断题 <code>0.5</code> 分、单选题 <code>1</code> 分、多选题 <code>1.5</code> 分 —— 判得多、选得多，但最难的是多选（少选、错选都不得分），所以权重最高。全库合计 <code>'+st.tot+'</code> 分。</div>';
  basis+='<div class="bstep"><i>②</i> 某个知识点的分值 = 它名下所有题的分数之和 ÷ 全库总分 × 100。所以「分值」不是题量，而是你答对它能拿到的分。</div>';
  basis+='<div class="bstep"><i>③</i> 学习成本 = 题量 × (1 + 0.6×挑战占比 + 0.3×进阶占比) —— 同样 10 题，全是挑战题的知识点，要比全是基础题的难啃得多，成本按难度加权抬高。</div>';
  basis+='<div class="bstep"><i>④</i> 档位怎么切：把知识点按「分值」从高到低排队，一个个加进来，累计刚好过 60 分就是 60 分档，过 80 分是 80 分档，全加完是满分档。这样保证「用最少的知识点覆盖目标分值」——实测 60 分档只要 '+T.bands['60'].ids.length+' 个点。</div>';
  basis+='<div class="bstep"><i>⑤</i> 列表里的「收益密度」= 分值 ÷ 成本，衡量学它划不划算，用来在一批分值相近的点里挑更省力的。它不参与档位切分：若按密度选点，题量大的核心知识点（比如 30 题的「业务流程管理与优化」）会因为成本高被排到后面，60 分档反而要 71 个点还漏掉大点，得不偿失。</div>';
  basis+='<div class="btip"><b>怎么用</b>：时间不够就只啃 60 分档（约 '+T.bands['60'].ids.length+' 个知识点、'+T.bands['60'].qs+' 题），先把稳拿的分拿到；有余力再往 80 分档推。每一档都能直接点进题目练，练完的正确率会回填到这里的「你在这档的正确率」。</div>';
  el=$('#kwBasis'); if(el) el.innerHTML=basis;

  var mods={}, mo='<option value="">全部模块</option>', any=false;
  for(var i=0;i<st.rows.length;i++){ if(st.rows[i].mod) mods[st.rows[i].mod]=1; }
  for(var m in mods){ any=true; mo+='<option value="'+esc(m)+'">'+esc(m)+'</option>'; }
  el=$('#kwMod');
  if(el){ el.innerHTML=mo; el.value=S.knowMod||''; }
  /* 用户清空输入框后不把旧值填回去（P27）：只在输入框没焦点且值真的不一致时同步 */
  el=$('#kwSearch');
  if(el && document.activeElement!==el && el.value !== (S.knowQ||'')) el.value = S.knowQ||'';
  el=$('#kwSort'); if(el) el.value=S.knowSort||'pct';
  el=$('#kwOnly'); if(el) el.className='kw-btn sm'+(S.knowOnly?' on':'');
  el=$('#kwCount'); if(el) el.textContent=band.ids.length+' 个 · '+band.qs+' 题 · '+band.pct.toFixed(1)+' 分'+(S.knowOnly?' · 只看待巩固':'');

  renderKnowList(T, band, st);
}

/* ---------- 知识点练习：练完提示 + 自动回到原位 ----------
   场景：知识点页点「练这 N 题」→ 练习视图答题；池子里每题都作答过 → 弹提示并倒计时
   自动回到知识点页同一个档位/筛选/展开状态/滚动位置，接着挑下一个知识点。
   为什么要有：练完 30 题后停在最后一题的解析上，用户得自己切回知识点页、再重新找
   那个知识点、再滚一遍列表。这一步完全是机械操作。 */

/* 池子里每道题都作答过才算「练完」；返回 { aid, n, ok } 或 null */
function kwDrillDone(){
  if((S.scope!=='know' && S.scope!=='kw') || !S.knowDrill) return null;
  if(!POOL.length) return null;
  var i, n=POOL.length, ok=0;
  for(i=0;i<n;i++){
    var a=S.answers[POOL[i].id];
    if(!a) return null;
    if(a.ok) ok++;
  }
  return { aid:S.knowDrill.aid, n:n, ok:ok };
}

var KD_TIMER=null, KD_LEFT=0;
function kdStopTimer(){ if(KD_TIMER){ clearInterval(KD_TIMER); KD_TIMER=null; } }
function kdStartTimer(){
  if(KD_TIMER) return;
  KD_LEFT=5;
  KD_TIMER=setInterval(function(){
    /* 用户已经切到别的视图（统计/知识点/错题本）说明不想回去，别抢他的屏 */
    if(S.view!=='practice' || !kwDrillDone()){ kdStopTimer(); return; }
    KD_LEFT--;
    var el=$('#view-practice .kd-done .kd-cd');
    if(el) el.textContent = KD_LEFT>0 ? (KD_LEFT+' 秒后自动回知识点页') : '正在返回…';
    if(KD_LEFT<=0){ kdStopTimer(); kwDrillBack(); }
  }, 1000);
}

/* 回到知识点页并还原进入练习前的位置 */
function kwDrillBack(){
  kdStopTimer();
  var kd=S.knowDrill;
  if(kd){
    if(kd.tier==='60'||kd.tier==='80'||kd.tier==='full') S.knowTier=kd.tier;
    if(typeof kd.q==='string') S.knowQ=kd.q;
    S.knowMod = (typeof kd.mod==='string')? kd.mod : '';
    S.knowSort = kd.sort || 'pct';
    S.knowOpen = {};
    (kd.open||[]).forEach(function(a){ if(a) S.knowOpen[a]=1; });
    var st=kwDrillDone();
    S.kwJust = st? { aid:kd.aid, ok:st.ok, n:st.n, t:Date.now() } : null;
  }
  S.knowDrill=null;
  S.scope='all'; S.knowOnly=0; S.know='';
  save();
  setView('know');
  renderChips();
  /* 练习视图里还留着知识点提示条与练完卡：重画一次题卡让 syncKnowBar/syncKnowDone 把它们收掉 */
  renderQ();
  /* setView 会先把 #main 归零，所以滚动恢复必须放在它后面 */
  var main=$('#main');
  if(main && kd && typeof kd.scroll==='number') main.scrollTop=kd.scroll;
  var nm = kd? (((ANCHOR.map[kd.aid]||{}).n) || kd.aid) : '';
  toast(nm? '已回到知识点页 · '+nm+' 练完了，接着挑下一个' : '已回到知识点页');
}

function kdDoneHtml(st){
  var nm=((ANCHOR.map[st.aid]||{}).n) || st.aid;
  var pc=st.n? Math.round(st.ok/st.n*100) : 0;
  return '<b class="kd-t">这个知识点练完了</b>'+
    '<span class="kd-s">'+esc(nm)+' · '+st.n+' 题 · 答对 '+st.ok+' · 正确率 '+pc+'%</span>'+
    '<span class="sp"></span>'+
    '<span class="kd-cd">5 秒后自动回知识点页</span>'+
    '<button class="kw-btn pri sm" type="button" data-kd="back">现在回去接着挑</button>'+
    '<button class="kw-btn sm" type="button" data-kd="stay">留在这里看解析</button>'+
    (st.ok<st.n ? '<button class="kw-btn sm" type="button" data-kd="wrong">只看做错的 '+(st.n-st.ok)+' 题</button>' : '');
}

/* 每次 renderQ 末尾维护这张卡（幂等：内容没变就不重绘，免得倒计时被重置） */
function syncKnowDone(){
  var wrap=$('#view-practice');
  if(!wrap) return;
  var st=kwDrillDone();
  var card=wrap.querySelector('.kd-done');
  if(!st){
    if(card && card.parentNode) card.parentNode.removeChild(card);
    kdStopTimer();
    return;
  }
  if(!card){
    card=document.createElement('div');
    card.className='kd-done';
    var qc=wrap.querySelector('#qCard');
    if(qc && qc.parentNode===wrap) wrap.insertBefore(card, qc.nextSibling);
    else wrap.appendChild(card);
  }
  var sig=st.aid+'|'+st.n+'|'+st.ok;
  if(card.getAttribute('data-sig')!==sig){
    card.setAttribute('data-sig', sig);
    card.innerHTML=kdDoneHtml(st);
  }
  kdStartTimer();
}

function bindKnowDone(){
  var v=$('#view-practice');
  if(!v || v.__kdb) return;
  v.__kdb=1;
  v.addEventListener('click', function(e){
    var b=e.target && e.target.closest? e.target.closest('[data-kd]') : null;
    if(!b) return;
    var act=b.getAttribute('data-kd');
    if(act==='back'){ kwDrillBack(); }
    else if(act==='stay'){
      kdStopTimer();
      var cd=v.querySelector('.kd-done .kd-cd');
      if(cd) cd.textContent='已留在这里，想回去就点左边的按钮';
      toast('留在练习页了，随时可以回去接着挑' );
    }
    else if(act==='wrong'){
      var aid=(S.knowDrill && S.knowDrill.aid) || S.know;
      if(aid) kwDrill(aid, true);
    }
  });
}

function kwDrill(aid, onlyWrong){
  var ids=[], i, q, r;
  for(i=0;i<BANK.length;i++){
    q=BANK[i];
    if(kwAid(q)!==aid) continue;
    if(onlyWrong){ r=wrcRec(q.id); if(!r || !r.n || r.m===1) continue; }
    ids.push(q.id);
  }
  if(!ids.length){ toast(onlyWrong? '这个知识点下还没有错过的题' : '这个知识点下没有题目'); return; }
  /* 记录「从知识点页哪个位置进来的」：练完要能原样回去。
     若已经在同一个知识点的练习里点「只看做错的」，保留原位置（不回滚到练习页的滚动值）。 */
  var _prev=S.knowDrill, _keep = !!(_prev && _prev.aid===aid && S.view!=='know');
  if(_keep){ _prev.only=onlyWrong?1:0; }
  else {
    var _m=$('#main');
    S.knowDrill={
      aid:aid, only:onlyWrong?1:0,
      tier:S.knowTier, q:S.knowQ||'', mod:S.knowMod||'', sort:S.knowSort||'pct',
      open:Object.keys(S.knowOpen||{}),
      scroll:_m? _m.scrollTop : 0,
      t:Date.now()
    };
  }
  S.kwJust=null;
  S.scope='know'; S.know=aid; S.knowOnly=onlyWrong?1:0;
  S.types={}; S.diffs={}; S.mods={};
  TYPES.forEach(function(t){ S.types[t]=1; });
  DIFFS.forEach(function(d){ S.diffs[d]=1; });
  modsOf().forEach(function(mm){ S.mods[mm]=1; });
  S.query=''; S.idx=0;
  save();
  setView('practice');
  renderChips();
  refreshPool();
  renderQ();
  var nm=(ANCHOR.map[aid]||{}).n || aid;
  toast('知识点练习 · '+nm+' · '+ids.length+' 题'+(onlyWrong?'（只含错过的）':''));
}

function syncKnowBar(){
  var wrap=$('#view-practice');
  if(!wrap) return;
  var bar=wrap.querySelector('.kn-note');
  if(S.scope!=='know' && S.scope!=='kw'){
    if(bar && bar.parentNode) bar.parentNode.removeChild(bar);
    return;
  }
  var nm=(S.kwWord && (kwBuild().byId[S.kwWord]||{}).name) || (ANCHOR.map[S.know]||{}).n || S.know || '知识点';
  if(!bar){
    bar=document.createElement('div');
    bar.className='kn-note';
    var head=wrap.querySelector('.p-head');
    if(head && head.nextSibling) wrap.insertBefore(bar, head.nextSibling);
    else wrap.insertBefore(bar, wrap.firstChild);
  }
  bar.innerHTML='<b>'+(S.scope==='kw'?'关键词强化':'知识点强化')+'</b><span>'+esc(nm)+' · 当前池 '+currentPool().length+' 题'+(S.knowOnly?'（只含错过的题）':'（全部）')+'</span>'+
    '<span class="sp"></span>'+
    '<button class="kw-btn sm" type="button" data-kn="toggle">'+(S.knowOnly?'改为含已掌握':'改为只看未掌握')+'</button>'+
    '<button class="kw-btn sm" type="button" data-kn="all">重置筛选并看全部</button>'+
    '<button class="kw-btn sm" type="button" data-kn="exit">退出知识点模式</button>';
  var tg=bar.querySelector('[data-kn="toggle"]');
  if(tg) tg.onclick=function(){ S.knowOnly=S.knowOnly?0:1; save(); refreshPool(); renderQ(); };
  var al=bar.querySelector('[data-kn="all"]');
  if(al) al.onclick=function(){
    S.knowOnly=0; S.query=''; S.types={}; S.diffs={}; S.mods={};
    TYPES.forEach(function(t){ S.types[t]=1; });
    DIFFS.forEach(function(d){ S.diffs[d]=1; });
    modsOf().forEach(function(mm){ S.mods[mm]=1; });
    save(); renderChips(); refreshPool(); renderQ();
  };
  var ex=bar.querySelector('[data-kn="exit"]');
  if(ex) ex.onclick=function(){ S.scope='all'; S.knowOnly=0; S.know=''; save(); renderChips(); refreshPool(); renderQ(); };
}

function bindKnow(){
  var v=$('#view-know');
  if(!v) return;
  if(!v.__kb){
    v.__kb=1;
    v.addEventListener('click', function(e){
      var t=e.target;
      if(!t || !t.closest) return;
      var tb=t.closest('[data-kt]');
      if(tb){ S.knowTier=tb.getAttribute('data-kt'); save(); renderKnow(); return; }
      var a=t.closest('[data-kact]');
      if(!a) return;
      var row=a.closest('.kw-row');
      var aid=row? row.getAttribute('data-kaid') : '';
      var act=a.getAttribute('data-kact');
      if(act==='toggle'){
        if(aid){ if(S.knowOpen[aid]) delete S.knowOpen[aid]; else S.knowOpen[aid]=1; renderKnow(); }
        return;
      }
      if(act==='drill'){ kwDrill(aid, false); return; }
      if(act==='drillwrong'){ kwDrill(aid, true); return; }
    });
  }
  var q=$('#kwSearch');
  if(q && !q.__kb){
    q.__kb=1;
    var tm=null;
    q.addEventListener('input', function(){ clearTimeout(tm); tm=setTimeout(function(){ S.knowQ=q.value.trim(); renderKnow(); }, 220); });
  }
  var mo=$('#kwMod');
  if(mo && !mo.__kb){ mo.__kb=1; mo.addEventListener('change', function(){ S.knowMod=mo.value; renderKnow(); }); }
  var so=$('#kwSort');
  if(so && !so.__kb){ so.__kb=1; so.addEventListener('change', function(){ S.knowSort=so.value; save(); renderKnow(); }); }
  var ol=$('#kwOnly');
  if(ol && !ol.__kb){ ol.__kb=1; ol.onclick=function(){ S.knowOnly=S.knowOnly?0:1; renderKnow(); }; }
  var ea=$('#kwExpandAll');
  if(ea && !ea.__kb){
    ea.__kb=1;
    ea.onclick=function(){
      var any=false, k;
      for(k in S.knowOpen){ any=true; break; }
      S.knowOpen={};
      if(!any){ var st=kwStat(); for(var i=0;i<st.rows.length;i++) S.knowOpen[st.rows[i].aid]=1; }
      renderKnow();
    };
  }
}

/* ================== 学习记录 ================== */
var QMAP={};
function rebuildQmap(){ QMAP={}; for(var i=0;i<BANK.length;i++){ QMAP[BANK[i].id]=BANK[i]; } }
rebuildQmap();

function logAnswer(q, ok){
  if(!S.log) S.log=[];
  S.log.push({t:Date.now(), id:q.id, ok:ok?1:0, a:q.a_id});
  if(S.log.length>3000) S.log=S.log.slice(-3000);
  wrcTally(q, ok);
  updateSideExtra();
}
function dayKey(ts){
  var d=(ts===undefined||ts===null)? new Date() : new Date(ts);
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function dayShift(key, n){
  var p=String(key).split('-');
  var d=new Date(+p[0], (+p[1])-1, +p[2]);
  d.setDate(d.getDate()+n);
  return dayKey(d.getTime());
}
function hhmm(ts){ var d=new Date(ts); return pad(d.getHours())+':'+pad(d.getMinutes()); }
function todayLogN(){
  var t=dayKey(), n=0;
  for(var i=0;i<S.log.length;i++){ if(dayKey(S.log[i].t)===t) n++; }
  return n;
}

/* ================== SM-2 间隔重复 ================== */
function srsOf(aid){
  return S.srs[aid] || {ef:2.5, iv:0, rp:0, due:'', last:''};
}
function gradeAnchor(aid, g){
  var r=srsOf(aid);
  if(g===0){ r.rp=0; r.iv=1; r.ef=Math.max(1.3, +(r.ef-0.28).toFixed(2)); }
  else if(g===1){ r.rp=r.rp+1; r.iv=r.rp<=1?3:Math.max(3, Math.round(r.iv*1.35)); r.ef=Math.max(1.3, +(r.ef-0.12).toFixed(2)); }
  else { r.rp=r.rp+1; r.iv=r.rp===1?4:(r.rp===2?8:Math.min(120, Math.round(r.iv*r.ef))); }
  r.last=dayKey();
  r.due=dayShift(r.last, r.iv);
  S.srs[aid]=r;
  save();
}
function dueList(){
  var t=dayKey(), out=[];
  for(var k in S.srs){ if(S.srs[k].due && S.srs[k].due<=t) out.push(k); }
  return out;
}
function learnedN(){
  /* 只数当前题库的锚点：S.srs 是跨题库共用的 key 空间，直接用 Object.keys 会把
     另一套题库的锚点也算进来，出现「已学 130 / 126 个」（P16） */
  var n=0;
  for(var i=0;i<ANCHOR.order.length;i++){ if(S.srs[ANCHOR.order[i]]) n++; }
  return n;
}

/* ================== 锚点统计 ================== */
function aCountAll(){
  var m={};
  for(var i=0;i<BANK.length;i++){ var a=BANK[i].a_id; m[a]=(m[a]||0)+1; }
  return m;
}
function aStats(){
  var m={};
  for(var i=0;i<BANK.length;i++){
    var q=BANK[i], a=q.a_id, r=m[a]||(m[a]={n:0,dn:0,ok:0});
    r.n++;
    var rec=S.answers[q.id];
    if(rec){ r.dn++; if(rec.ok) r.ok++; }
  }
  return m;
}

/* ================== 背题池 ================== */
function recFilters(){
  var n=ANCHOR.order.length, out=[];
  if(SRC!=='org'){ out.push(['must30','必背30']); out.push(['must60','必背60']); }
  out.push(['all','全部'+n]);
  out.push(['due','今日待复习']); out.push(['weak','薄弱']); out.push(['new','未学']);
  return out;
}
/* 通过「元筛选（题型/难度/模块/版本）+ 练习范围」后的题，按锚点分组。
   这是「左侧栏组合选择同时作用于练习与背题」的落点：
   背题卡里只剩通过筛选的题，题目全被筛掉的锚点自动退出背题池。 */
var _aimCache=null, _aimKey='';
function anchorItemsMap(){
  var key=S.src+'|'+S.ver+'|'+S.scope+'|'+JSON.stringify(S.types)+'|'+JSON.stringify(S.diffs)+'|'+JSON.stringify(S.mods)+'|'+Object.keys(S.answers).length+'|'+Object.keys(S.favs).length+'|'+Object.keys(S.marks).length;
  if(_aimCache && _aimKey===key) return _aimCache;
  var m={}, i, q;
  for(i=0;i<BANK.length;i++){
    q=BANK[i];
    if(!metaFilter(q)) continue;
    if(!scopePass(q)) continue;
    if(!m[q.a_id]) m[q.a_id]=[];
    m[q.a_id].push(q);
  }
  _aimCache=m; _aimKey=key;
  return m;
}
function scopePass(q){
  var sc=S.scope;
  if(sc==='undone') return !S.answers[q.id];
  if(sc==='done') return !!S.answers[q.id];
  if(sc==='wrong'){ var a=S.answers[q.id]; return !!(a && !a.ok); }
  if(sc==='fav') return !!S.favs[q.id];
  if(sc==='marked') return !!S.marks[q.id];
  return true;
}
function reciteSeq(){
  var m=anchorItemsMap(), out=[];
  for(var i=0;i<ANCHOR.order.length;i++){
    var a=ANCHOR.order[i];
    if(m[a] && m[a].length) out.push(a);
  }
  return out;
}
function recitePool(){
  var f=S.recFilter, t=dayKey(), st=aStats(), seq=reciteSeq(), out=[];
  if(f==='must30') return seq.slice(0,30);
  if(f==='must60') return seq.slice(0,60);
  if(f==='all') return seq;
  for(var i=0;i<seq.length;i++){
    var a=seq[i], s=S.srs[a];
    if(f==='due' && !(s && s.due && s.due<=t)) continue;
    if(f==='weak'){ var r=st[a]; if(!r || !r.dn) continue; if(r.ok/r.dn>=0.6) continue; }
    if(f==='new' && s) continue;
    out.push(a);
  }
  return out;
}
function reciteCountFor(f){
  var bak=S.recFilter; S.recFilter=f;
  var n=recitePool().length;
  S.recFilter=bak;
  return n;
}
function renderChipsRec(){
  var h='', st=aStats();
  recFilters().forEach(function(p){
    var n=reciteCountFor(p[0]);
    h+=chipHtml(p[1], S.recFilter===p[0], '', n, p[0]);
  });
  var el=$('#recChips'); if(!el) return;
  el.innerHTML=h;
  $$('#recChips .chip').forEach(function(b){
    b.onclick=function(){
      S.recFilter=b.dataset.v||'all'; S.recIdx=0; save();
      renderChipsRec(); renderRecite();
    };
  });
  var rc=$('#recCnt'); if(rc) rc.textContent=recitePool().length+' 个';
}
function recPoolNow(){ return recitePool(); }

/* ================== 背题卡渲染 ================== */
function recEmpty(){
  var w=SRC==='org'?'模块卡':'锚点';
  var msg='这个范围里没有'+w, sub='试试把背题范围切到「全部'+ANCHOR.order.length+'」';
  if(S.recFilter==='due'){ msg='今天没有要复习的'+w; sub=SRC==='org'?'切到「全部'+ANCHOR.order.length+'」从头开始':'切到「必背30」开始新的一轮'; }
  if(S.recFilter==='weak'){ msg='还没有薄弱'+w; sub='先做一批题，正确率低于 60% 的'+w+'会自动进来'; }
  if(S.recFilter==='new'){ msg='所有'+w+'都已开始复习'; sub='切到「今日待复习」看看该复习什么'; }
  return '<div class="card" style="text-align:center;padding:52px 20px">'+
    '<div style="font-size:40px;opacity:.4;margin-bottom:12px">✓</div>'+
    '<div style="font-size:15px;font-weight:700;color:var(--tx2);margin-bottom:6px">'+msg+'</div>'+
    '<div style="font-size:13px;color:var(--tx3)">'+sub+'</div></div>';
}
function renderRecite(){
  var pool=recPoolNow();
  if(S.recIdx>=pool.length) S.recIdx=Math.max(0,pool.length-1);
  var card=$('#recCard');
  if(!card) return;
  renderChipsRec();
  var total=ANCHOR.order.length;
  var learned=learnedN();
  var due=dueList().length;
  var todayN=todayLogN();
  $('#recBar').style.width=(total? learned/total*100:0)+'%';
  $('#recProgTxt').textContent='已学 '+learned+' / '+total+' 锚点';
  $('#recHint').textContent = '今日已作答 '+todayN+' 题 · 待复习 '+due+' 个锚点' +
    (pool.length? ' · 当前范围 '+pool.length+' 个' : '') +
    ' · 选「忘记」1 天后重现，「模糊」3 天后，「记住」按 4→8→间隔递增';
  renderRecGrid(pool);
  if(!pool.length || !pool[S.recIdx]){ card.innerHTML=recEmpty(); return; }
  var aid=pool[S.recIdx];
  var an=ANCHOR.map[aid] || {n:aid, m:'', p:'', c:0};
  var st=aStats()[aid] || {n:0,dn:0,ok:0};
  var s=srsOf(aid);
  var items=[];
  for(var i=0;i<BANK.length;i++){ if(BANK[i].a_id===aid) items.push(BANK[i]); }
  var showN=S.recShow? Math.min(items.length, 8) : Math.min(items.length, 2);
  var h='<div class="rec-card">';
  h+='<div class="rec-meta">';
  h+='<span class="badge b-mod">'+esc(an.m)+'</span>';
  h+='<span class="badge" style="background:var(--pri-soft);color:var(--pri)">第 '+(S.recIdx+1)+' / '+pool.length+' 个</span>';
  h+='<span class="b-no">题库命中 '+st.n+' 题</span>';
  if(st.dn) h+='<span class="b-no">已做 '+st.dn+' 题 · 正确率 '+Math.round(st.ok/st.dn*100)+'%</span>';
  if(s.iv) h+='<span class="b-no">复习间隔 '+s.iv+' 天 · 下次 '+s.due+'</span>';
  h+='</div>';
  h+='<div class="rec-name"><span class="kid">'+aid+'</span>'+esc(an.n)+'</div>';
  h+='<div class="rec-lbl">一句话口诀</div>';
  h+='<div class="rec-tip">'+esc(an.p)+'</div>';
  h+='<div class="rec-lbl">这道锚点在题库里长这样</div>';
  h+='<div class="rec-qbox">';
  for(var j=0;j<showN;j++){
    var q=items[j];
    var ans=q.t==='判断题'? (q.a==='√'?'正确':'错误') : q.a;
    h+='<div class="rec-q"><span class="qn">'+q.t[0]+q.no+'</span>'+esc(q.q)+'<br><span class="an">答案 '+esc(ans)+'</span>'+
       (q.t!=='判断题'? '　<span style="color:var(--tx3);font-size:12px">'+esc(Object.keys(q.o).map(function(k){ return k+'.'+q.o[k]; }).join('　'))+'</span>':'')+
       '</div>';
  }
  h+='</div>';
  h+='<div class="act-row" style="margin-bottom:14px">';
  h+='<button class="btn btn-gh btn-sm" data-act="more">'+(S.recShow?'收起题目':'看更多题（'+items.length+'）')+'</button>';
  h+='<div class="spacer"></div>';
  h+='<button class="btn btn-gh btn-sm" data-act="prev">上一张</button>';
  h+='<button class="btn btn-gh btn-sm" data-act="next">下一张</button>';
  h+='</div>';
  h+='<div class="grade-row">';
  h+='<button class="g0" data-act="g" data-g="0">忘记了<span>1 天后再来</span></button>';
  h+='<button class="g1" data-act="g" data-g="1">有点模糊<span>3 天后再来</span></button>';
  h+='<button class="g2" data-act="g" data-g="2">记住了<span>按间隔拉长</span></button>';
  h+='</div>';
  h+='</div>';
  card.innerHTML=h;
  updateSideExtra();
}
function renderRecGrid(pool){
  var el=$('#recGrid'); if(!el) return;
  var t=dayKey(), inPool={};
  for(var i=0;i<pool.length;i++) inPool[pool[i]]=1;
  var h='';
  for(var j=0;j<ANCHOR.order.length;j++){
    var a=ANCHOR.order[j], s=S.srs[a], cls='rec-chip';
    if(inPool[a]) cls+=' on';
    else if(s && s.due && s.due<=t) cls+=' due';
    else if(s) cls+=' done';
    h+='<button class="'+cls+'" data-a="'+a+'" title="'+esc(ANCHOR.map[a]? ANCHOR.map[a].n : a)+'">'+a+'</button>';
  }
  el.innerHTML=h;
  $$('#recGrid .rec-chip').forEach(function(b){
    b.onclick=function(){
      var idx=pool.indexOf(b.dataset.a);
      if(idx<0){
        S.recFilter='all'; save(); renderChipsRec();
        var all=recPoolNow();
        idx=all.indexOf(b.dataset.a);
        if(idx<0) idx=0;
        S.recIdx=idx; renderRecite(); return;
      }
      S.recIdx=idx; renderRecite();
    };
  });
}
function bindRecite(){
  var card=$('#recCard');
  if(!card) return;
  card.addEventListener('click', function(e){
    var b=e.target.closest('[data-act]'); if(!b) return;
    var act=b.dataset.act, pool=recPoolNow(), aid=pool[S.recIdx];
    if(act==='g'){
      if(!aid) return;
      gradeAnchor(aid, parseInt(b.dataset.g,10));
      if(S.recIdx<pool.length-1) S.recIdx++;
      renderRecite();
      renderChipsRec();
      return;
    }
    if(act==='next'){ if(S.recIdx<pool.length-1){ S.recIdx++; renderRecite(); } else toast('已经是最后一张'); return; }
    if(act==='prev'){ if(S.recIdx>0){ S.recIdx--; renderRecite(); } else toast('已经是第一张'); return; }
    if(act==='more'){ S.recShow=!S.recShow; renderRecite(); return; }
  });
  var rs=$('#recReset');
  if(rs) rs.onclick=function(){
    if(!confirm('重置所有锚点的复习排期？已答题记录不受影响。')) return;
    S.srs={}; S.recIdx=0; save(); renderRecite(); renderChipsRec(); toast('排期已重置');
  };
}

/* ================== 学习日历热力图 ================== */
function renderHeat(){
  var el=$('#statsHeat'); if(!el) return;
  var cnt={};
  for(var i=0;i<S.log.length;i++){
    var k=dayKey(S.log[i].t);
    cnt[k]=(cnt[k]||0)+1;
  }
  var today=dayKey();
  var dow=new Date().getDay();
  var back=(dow+6)%7;
  var start=dayShift(today, -(11*7+back));
  var h='', max=1;
  for(var k2 in cnt){ if(cnt[k2]>max) max=cnt[k2]; }
  for(var d=0; d<12*7; d++){
    var day=dayShift(start, d);
    var n=cnt[day]||0, lv=0;
    if(n>0) lv = n>=60?4 : n>=30?3 : n>=10?2 : 1;
    h+='<b class="'+(lv?'l'+lv:'')+(day===today?' td':'')+'" title="'+day+' · '+n+' 题"></b>';
  }
  el.innerHTML=h;
  var note=$('#heatNote');
  if(note){
    var streak=0, cur=cnt[today]?today:dayShift(today,-1);
    while(cnt[cur]){ streak++; cur=dayShift(cur,-1); }
    var wk=0, mon=dayShift(today,-back);
    for(var w=0; w<7; w++){ wk += cnt[dayShift(mon,w)]||0; }
    note.textContent='连续 '+streak+' 天 · 本周 '+wk+' 题 · 累计 '+S.log.length+' 题';
  }
}

/* ================== 最近学习记录 ================== */
function renderLog(){
  var el=$('#statsLog'); if(!el) return;
  if(!S.log.length){
    el.innerHTML='<div style="color:var(--tx3);font-size:13px;padding:6px 0">还没有作答记录。去练习或者背题，这里会自动记流水。</div>';
    return;
  }
  var arr=S.log.slice(-30).reverse(), h='';
  for(var i=0;i<arr.length;i++){
    var r=arr[i], q=QMAP[r.id];
    var stem=q? q.q : '(题 '+r.id+')';
    if(stem.length>66) stem=stem.slice(0,66)+'…';
    h+='<div class="log-row">';
    h+='<div class="tm">'+hhmm(r.t)+'</div>';
    h+='<div class="st '+(r.ok?'ok':'no')+'">'+(r.ok?'正确':'错误')+'</div>';
    h+='<div class="tx">'+esc(stem)+'</div>';
    h+='<div class="bd"><span class="badge b-mod" style="font-size:10.5px">'+esc(r.a||'')+'</span></div>';
    h+='</div>';
  }
  el.innerHTML=h;
}

/* ================== 锚点掌握度 ================== */
function renderAnchorStats(){
  var el=$('#statsAnchor'); if(!el) return;
  var st=aStats(), rows=[];
  for(var j=0;j<ANCHOR.order.length;j++){
    var a=ANCHOR.order[j], r=st[a]||{n:0,dn:0,ok:0};
    rows.push({a:a, n:r.n, dn:r.dn, ok:r.ok, pc:r.dn? r.ok/r.dn*100 : -1});
  }
  var ord={}; ANCHOR.order.forEach(function(a,i){ ord[a]=i; });
  rows.sort(function(x,y){
    if(x.pc<0 && y.pc>=0) return -1;   /* 未作答优先：还没学的最该看 */
    if(y.pc<0 && x.pc>=0) return 1;
    if(x.pc!==y.pc) return x.pc-y.pc;
    return ord[x.a]-ord[y.a];
  });
  var h='';
  rows.slice(0,32).forEach(function(r){
    var an=ANCHOR.map[r.a]||{n:r.a};
    var pc=r.pc<0?0:Math.round(r.pc);
    var col=r.pc<0?'var(--line2)':(pc>=80?'var(--ok)':pc>=60?'var(--warn)':'var(--bad)');
    h+='<div class="anchor-row">';
    h+='<div class="nm"><span style="color:var(--tx3);font-size:11px">'+r.a+'</span> '+esc(an.n)+'</div>';
    h+='<div class="bar"><i style="width:'+(r.pc<0?0:pc)+'%;background:'+col+'"></i></div>';
    h+='<div class="pc">'+(r.pc<0? '未作答' : r.ok+'/'+r.dn+' · '+pc+'%')+'</div>';
    h+='</div>';
  });
  el.innerHTML=h;
  $$('#statsAnchor .anchor-row').forEach(function(row, idx){
    row.style.cursor='pointer';
    row.onclick=function(){
      var a=rows[idx].a;
      var order=ANCHOR.order, pos=order.indexOf(a);
      S.recFilter='all'; S.recIdx=pos<0?0:pos; S.recShow=false;
      save(); setView('recite'); renderRecite();
    };
  });
}

/* ================== 侧栏补充 ================== */
function updateSideExtra(){
  var a=$('#stToday'), b=$('#stDue'), c=$('#recCnt');
  if(a) a.textContent=todayLogN();
  if(b) b.textContent=dueList().length;
  if(c) c.textContent=recitePool().length+' 个';
}


/* ================== 背题精讲 v2（app5） ==================
   目标：每个选项都给出判据、答案可开关、题眼高亮、坑题标注、术语白话
   覆盖 app4 的 renderRecite / bindRecite（同作用域后声明覆盖前者）
*/
var KW_CLS = {abs:'kw-abs', neg:'kw-neg', num:'kw-num', en:'kw-en'};
var TRAP_COLOR = {'近似干扰':'#e11d48','同族词干扰':'#7c3aed','概念挪用':'#0891b2','选项绝对化':'#d97706'};

function recShowAns(){ return S.settings.showAns !== false; }

/* 题干 + 题眼高亮 + 空格占位 */
function hlStem(q){
  var s = q.q || '', kw = q.kw || [], out = '', cur = 0;
  for (var i=0;i<kw.length;i++){
    var h = kw[i];
    if (h.p == null || h.p < cur) continue;
    if (h.p + h.t.length > s.length) continue;
    if (s.substr(h.p, h.t.length) !== h.t) continue;
    out += esc(s.slice(cur, h.p));
    out += '<mark class="' + (KW_CLS[h.k]||'') + '">' + esc(h.t) + '</mark>';
    cur = h.p + h.t.length;
  }
  out += esc(s.slice(cur));
  return out.replace(/[（(][\s\u3000]*[)）]/g, '<span class="ph">（　　）</span>');
}

function ansLetters(q){
  if (q.t === '判断题') return q.a === '√' ? '正确 √' : '错误 ×';
  return String(q.a||'').split('').sort().join(' ');
}

function trapChips(q){
  var tr = q.tr || [], h = '';
  for (var i=0;i<tr.length;i++){
    var c = TRAP_COLOR[tr[i]] || 'var(--tx3)';
    h += '<span class="trap-tag" style="color:'+c+';border-color:'+c+'33;background:'+c+'12">'+esc(tr[i])+'</span>';
  }
  return h;
}

/* 选项区：未作答可点、作答后给出对错、答错标出「你选的」。
   revealed = 答案与解析是否展开（由「全局讲解模式」与单题三态覆盖共同决定）。 */
function ansLetters2(q, u){
  if (q.t === '判断题') return u === '√' ? '正确 √' : '错误 ×';
  return String(u||'').split('').sort().join(' ');
}
function recFb(q, rec){
  var ok = !!rec.ok;
  var h = '<div class="fb ' + (ok ? 'ok' : 'no') + '">';
  h += '<div class="fb-h">' + (ok ? SVG_OK : SVG_NO) + (ok ? '回答正确' : '回答错误') + '</div>';
  h += '<div class="fb-ans">正确答案：<b class="a">' + esc(ansLetters(q)) + '</b>';
  if (!ok) h += '　你的答案：<b class="u">' + esc(ansLetters2(q, rec.u)) + '</b>';
  h += '</div>';
  if (!ok) h += '<div class="fb-auto">答错，已自动展开解析</div>';
  h += '</div>';
  return h;
}
function recOpts(q, rec, revealed){
  var done = !!rec;
  var wrong = done && !rec.ok;
  var ans = String(q.a||'');
  if (q.t === '判断题'){
    var usel = done ? rec.u : '';
    function jc(k){
      var cl = 'jbtn';
      if (done){ cl += ' locked'; if (q.a === k) cl += ' right'; else if (usel === k) cl += ' wrong'; }
      else cl += ' act';
      return cl;
    }
    var jh = '<div class="judge-row">' +
      '<button class="' + jc('√') + '" data-act="ropt" data-k="√">' + SVG_OK + '<span>正确</span>' + (done && usel === '√' ? '<em class="umark">你选的</em>' : '') + '</button>' +
      '<button class="' + jc('×') + '" data-act="ropt" data-k="×">' + SVG_NO + '<span>错误</span>' + (done && usel === '×' ? '<em class="umark">你选的</em>' : '') + '</button>' +
      '</div>';
    return done ? jh + recFb(q, rec) : jh;
  }
  var keys = Object.keys(q.o||{});
  if (!keys.length) return '';
  var pend = (S.rpending && S.rpending[q.id]) || {};
  var h = '<div class="qc-opts">';
  for (var i=0;i<keys.length;i++){
    var k = keys[i], v = q.o[k], isOk = ans.indexOf(k) >= 0, isMy = done && String(rec.u).indexOf(k) >= 0;
    var cl = 'qc-opt';
    if (!done) cl += ' act';
    if (done){
      if (isOk) cl += ' ok';
      else if (isMy) cl += ' mywrong';
      else cl += ' dim';
    } else {
      if (pend[k]) cl += ' sel';
      else if (revealed && isOk) cl += ' ok';
    }
    h += '<div class="' + cl + '"' + (done ? '' : ' data-act="ropt" data-k="' + k + '"') + '>';
    h += '<span class="qc-k">' + k + '</span><span class="qc-v">' + esc(v) + '</span>';
    if (done && isOk) h += '<span class="qc-m" style="color:var(--ok)">✓ 正确</span>';
    else if (done && isMy) h += '<span class="qc-m" style="color:var(--bad)">✗ 你选的</span>';
    else if (!done && revealed && isOk) h += '<span class="qc-m" style="color:var(--ok)">✓</span>';
    h += '</div>';
    var wy = (q.op||{})[k] || {};
    if (revealed && wy.why && eff(q.id, 'why', wrong)) h += '<div class="qc-why' + (wy.why === '非本题考点' ? ' dim' : '') + '">' + esc(wy.why) + '</div>';
  }
  h += '</div>';
  if (q.t === '多选题' && !done){
    var n = Object.keys(pend).length;
    h += '<div class="act-row" style="margin-top:8px"><button class="btn btn-pri btn-sm" data-act="rcon" ' + (n ? '' : 'disabled') + '>确认答案（已选 ' + n + ' 项）</button><span style="font-size:12px;color:var(--tx3)">多选题选全才得分</span></div>';
  }
  if (done) h += recFb(q, rec);
  return h;
}

function glHtml(q){
  var gl = q.gl || [];
  if (!gl.length) return '';
  var h = '<div class="qc-gl">';
  for (var i=0;i<gl.length;i++)
    h += '<span class="gl-i"><b>'+esc(gl[i].t)+'</b>'+esc(gl[i].d)+'</span>';
  return h + '</div>';
}

function expSkip(q){
  if (!q.op) return false;
  var ks = Object.keys(q.op);
  if (!ks.length) return false;
  for (var i = 0; i < ks.length; i++) {
    if (String((q.op[ks[i]] || {}).why || '').indexOf('【原文】') !== 0) return false;
  }
  return true;
}
function qDetail(){
  var d = (S.settings && S.settings.detail) || 'full';
  return (d === 'lean' || d === 'min') ? d : 'full';
}
function qCard(q, compact, opts){
  opts = opts || {};
  var rec = S.answers[q.id] || null;
  var wrong = !!(rec && !rec.ok);
  var dv = qDetail();
  var nOv = ovCount(q.id);
  /* 展开 = 已作答（答错强制）或本题/全局设为讲解模式 */
  var revealed = opts.hideAns ? (!!opts.shown || !!rec) : (!!rec || eff(q.id, 'ans', false) === 1);
  var h = '<div class="qcard" data-q="' + q.id + '">';
  h += '<div class="qc-top"><span class="qn">' + q.t[0] + q.no + '</span>';
  if (eff(q.id, 'trap', false)) h += trapChips(q);
  h += '<span class="qc-sp"></span>';
  if (nOv) h += '<button class="qc-ovb" data-act="ovclear" title="清除本题自定义，回到跟随全局">已自定义 ' + nOv + ' 项</button>';
  h += '<button class="qc-set" data-act="qset" title="本题设置（答案/解析/判据/题眼可单独开关）">⋯</button>';
  h += '<span class="qc-mod">' + esc(q.m || '') + ' · ' + esc(q.d || '') + '</span></div>';
  h += '<div class="qc-stem">' + (eff(q.id, 'kw', false) ? hlStem(q) : fmtStem(q)) + '</div>';
  if (dv !== 'min') h += recOpts(q, rec, revealed);
  if (revealed){
    h += '<div class="qc-ans"><span class="lb">答案</span><b>' + esc(ansLetters(q)) + '</b>';
    if (rec) h += '<span class="qc-mine ' + (rec.ok ? 'ok' : 'no') + '">' + (rec.ok ? '你答对了' : '你选的 ' + esc(ansLetters2(q, rec.u))) + '</span>';
    h += '</div>';
    if (dv === 'full' && !compact && q.rc && eff(q.id, 'rc', wrong)) h += '<div class="qc-rc"><span class="lb">怎么选</span>' + esc(q.rc) + '</div>';
    if (eff(q.id, 'exp', wrong)){
      if (q.e && q.e !== '暂无' && !expSkip(q)) h += '<div class="qc-exp"><span class="lb">解析原文</span>' + esc(q.e) + '</div>';
      else if (dv === 'full' && !compact && (!q.e || q.e === '暂无')) h += '<div class="qc-noexp">机构题库没给这道题解析 —— 按上面的选项判据记住这个配对，不必找原文。</div>';
    }
    if (dv === 'full' && !compact && eff(q.id, 'gl', wrong)) h += glHtml(q);
  } else {
    h += '<button class="btn btn-gh btn-sm qc-reveal" data-act="reveal">显示答案与解析</button>';
  }
  return h + '</div>';
}

function renderRecite(){
  try { renderReciteInner(); } catch(e){
    var c = $('#recCard');
    if (c) c.innerHTML = '<div style="padding:20px;color:#e11d48">这张卡渲染出错，点「重置排期」或刷新页面即可恢复。<br><small style="opacity:.6">'+String(e && e.message || e).slice(0,120)+'</small></div>';
  }
}
function renderReciteInner(){
  var pool = recPoolNow();
  if (S.recIdx >= pool.length) S.recIdx = Math.max(0, pool.length-1);
  var card = $('#recCard');
  if (!card) return;
  renderChipsRec();
  var total = ANCHOR.order.length, learned = learnedN(), due = dueList().length, todayN = todayLogN();
  var bar = $('#recBar'); if (bar) bar.style.width = (total ? learned/total*100 : 0) + '%';
  var UW = SRC === 'org' ? '张卡' : '个锚点';
  var pt = $('#recProgTxt'); if (pt) pt.textContent = '已学 '+learned+' / '+total+' '+UW;
  var hint = $('#recHint');
  if (hint) hint.textContent = '今日已作答 '+todayN+' 题 · 待复习 '+due+' '+UW +
    (pool.length ? ' · 当前范围 '+pool.length+' 个' : '') +
    ' · 选「忘记」1 天后重现，「模糊」3 天后，「记住」按 4→8→间隔递增';
  renderRecGrid(pool);
  if (!pool.length || !pool[S.recIdx]){ card.innerHTML = recEmpty(); return; }
  var aid = pool[S.recIdx];
  var an = ANCHOR.map[aid] || {n:aid, m:'', p:'', c:0};
  var st = aStats()[aid] || {n:0, dn:0, ok:0};
  var s = srsOf(aid);
  var items = [];
  var ORD = {'单选题':0, '多选题':1, '判断题':2};
  var _im = anchorItemsMap()[aid] || [];
  for (var i=0;i<_im.length;i++) items.push(_im[i]);
  function ordOf(q){ return ORD[q.t] === undefined ? 9 : ORD[q.t]; }
  items.sort(function(x, y){ return ordOf(x) - ordOf(y) || (x.no - y.no); });
  if (!items.length){ card.innerHTML = recEmpty(); return; }
  var showN = S.recShow ? items.length : Math.min(items.length, 3);
  var noTip = 0;
  for (var k=0;k<items.length;k++){ if (!items[k].cv) noTip++; }
  var h = '<div class="rec-card">';
  h += '<div class="rec-meta">';
  h += '<span class="badge b-mod">'+esc(an.m)+'</span>';
  h += '<span class="badge" style="background:var(--pri-soft);color:var(--pri)">第 '+(S.recIdx+1)+' / '+pool.length+' 个</span>';
  h += '<span class="b-no">题库命中 '+st.n+' 题</span>';
  if (items.length !== st.n) h += '<span class="b-no" style="color:var(--pri)">当前筛选 '+items.length+' 题</span>';
  if (st.dn) h += '<span class="b-no">已做 '+st.dn+' 题 · 正确率 '+Math.round(st.ok/st.dn*100)+'%</span>';
  if (s.iv) h += '<span class="b-no">复习间隔 '+s.iv+' 天 · 下次 '+s.due+'</span>';
  h += '</div>';
  h += '<div class="rec-name"><span class="kid">'+aid+'</span>'+esc(an.n)+'</div>';
  var isOrgSrc = SRC === 'org';
  var lblTxt = isOrgSrc ? '这个模块考什么' : '一句话口诀';
  var lblWarn = (noTip && !isOrgSrc) ? '<span class="lbl-warn">其中 '+noTip+' 题口诀套不上，直接看下面的解析</span>' : '';
  h += '<div class="rec-lbl">' + lblTxt + lblWarn + '</div>';
  h += '<div class="rec-tip">'+esc(an.p)+'</div>';
  if (an.t) h += '<div class="rec-how"><span class="lb">怎么背这个模块</span>'+esc(an.t)+'</div>';
  var nOvCard = 0;
  for (var z=0;z<items.length;z++){ if (ovCount(items[z].id)) nOvCard++; }
  var modeTxt = recShowAns() ? '讲解模式：答案直接摊开，选项仍可点来自测' : '自测模式：点选项作答，答完自动展开答案与解析';
  h += '<div class="rec-lbl">逐题精讲 · ' + modeTxt + '</div>';
  if (nOvCard) h += '<div class="ov-sum">本卡有 '+nOvCard+' 道题用了单题设置（不再跟随全局）<button class="btn btn-gh btn-sm" data-act="ovclearAll">全部恢复跟随全局</button></div>';
  for (var j=0;j<showN;j++) h += qCard(items[j], false);
  h += '<div class="act-row" style="margin:14px 0">';
  h += '<button class="btn btn-gh btn-sm" data-act="more">'+(S.recShow ? '只看前 3 题' : '展开全部 '+items.length+' 题')+'</button>';
  h += '<button class="btn btn-gh btn-sm'+(recShowAns()?' on':'')+'" data-act="ans" title="讲解模式=所有题默认展开答案与解析；自测模式=先作答再展开">'+(recShowAns() ? '讲解模式：开' : '讲解模式：关')+'</button>';
  var DVN = {full:'详略：完整', lean:'详略：精炼', min:'详略：极限'};
  h += '<button class="btn btn-gh btn-sm" data-act="det" title="完整=题干+选项判据+答案+解析+术语；精炼=去判据与术语；极限=只看题干和答案">'+DVN[qDetail()]+'</button>';
  h += '<div class="spacer"></div>';
  h += '<button class="btn btn-gh btn-sm" data-act="prev">上一张</button>';
  h += '<button class="btn btn-gh btn-sm" data-act="next">下一张</button>';
  h += '</div>';
  h += '<div class="grade-row">';
  h += '<button class="g0" data-act="g" data-g="0">忘记了<span>1 天后再来</span></button>';
  h += '<button class="g1" data-act="g" data-g="1">有点模糊<span>3 天后再来</span></button>';
  h += '<button class="g2" data-act="g" data-g="2">记住了<span>按间隔拉长</span></button>';
  h += '</div>';
  h += '</div>';
  card.innerHTML = h;
  updateSideExtra();
}

function recScrollTop(){ var m = $('#main'); if (m) m.scrollTo({ top: 0 }); }
function recCommit(q, u){
  var ok = judge(q, u);
  S.answers[q.id] = { u: u, ok: ok, t: Date.now() };
  if (S.rpending) delete S.rpending[q.id];
  logAnswer(q, ok);
  save();
  renderRecite();
  renderQ();
  toast(ok ? '回答正确' : '答错了，正确答案与解析已自动展开');
}
function bindRecite(){
  var card = $('#recCard');
  if (!card) return;
  card.addEventListener('click', function(e){
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.dataset.act, pool = recPoolNow(), aid = pool[S.recIdx];
    var host = b.closest('.qcard');
    var qid = host ? host.dataset.q : '';
    var qq = qid ? QMAP[qid] : null;
    if (act === 'ropt'){
      if (!qq) return;
      if (S.answers[qq.id]){ toast('本题已作答，点「重做本题」再答一次'); return; }
      var k = b.dataset.k;
      if (qq.t === '多选题'){
        if (!S.rpending) S.rpending = {};
        var p = S.rpending[qq.id] || (S.rpending[qq.id] = {});
        if (p[k]) delete p[k]; else p[k] = 1;
        $$('.qcard[data-q="' + qq.id + '"] .qc-opt').forEach(function(x){
          x.classList.toggle('sel', !!p[x.dataset.k]);
        });
        var cb = host.querySelector('[data-act="rcon"]');
        if (cb){ var n = Object.keys(p).length; cb.disabled = !n; cb.textContent = '确认答案（已选 ' + n + ' 项）'; }
        return;
      }
      recCommit(qq, k);
      return;
    }
    if (act === 'rcon'){
      if (!qq) return;
      var p2 = (S.rpending && S.rpending[qq.id]) || {};
      var ks = Object.keys(p2).sort().join('');
      if (!ks){ toast('先选选项'); return; }
      recCommit(qq, ks);
      return;
    }
    if (act === 'reveal'){ if (qid){ ovSet(qid, 'ans', 1); renderRecite(); } return; }
    if (act === 'qset'){ if (qid) openOvPop(qid, b); return; }
    if (act === 'ovclear'){ if (qid){ ovClear(qid); renderRecite(); toast('本题已恢复跟随全局'); } return; }
    if (act === 'ovclearAll'){ var n0 = ovTotal(); ovClearAll(); renderRecite(); toast('已清除 ' + n0 + ' 道题的单题设置'); return; }
    if (act === 'redo'){ if (qid){ delete S.answers[qid]; if (S.rpending) delete S.rpending[qid]; save(); renderRecite(); renderQ(); } return; }
    if (act === 'g'){
      if (!aid) return;
      gradeAnchor(aid, parseInt(b.dataset.g, 10));
      if (S.recIdx < pool.length-1) S.recIdx++;
      renderRecite(); renderChipsRec(); recScrollTop();
      return;
    }
    if (act === 'ans'){
      S.settings.showAns = !recShowAns();
      save(); renderRecite();
      toast(recShowAns() ? '已切到讲解模式：答案直接摊开（单题设置过的题不受影响）' : '已切到自测：点选项作答，答完自动展开');
      return;
    }
    if (act === 'next'){ if (S.recIdx < pool.length-1){ S.recIdx++; renderRecite(); recScrollTop(); } else toast('已经是最后一张'); return; }
    if (act === 'prev'){ if (S.recIdx > 0){ S.recIdx--; renderRecite(); recScrollTop(); } else toast('已经是第一张'); return; }
    if (act === 'more'){ S.recShow = !S.recShow; renderRecite(); return; }
    if (act === 'det'){
      var cyc = {full:'lean', lean:'min', min:'full'};
      S.settings.detail = cyc[qDetail()];
      save(); renderRecite();
      toast({full:'完整：题干+选项判据+答案+解析+术语', lean:'精炼：去选项判据与术语', min:'极限：只看题干和答案'}[S.settings.detail]);
      return;
    }
  });
  var rs = $('#recReset');
  if (rs) rs.onclick = function(){
    if (!confirm('重置所有锚点的复习排期？已答题记录不受影响。')) return;
    S.srs = {}; S.recIdx = 0; save(); renderRecite(); renderChipsRec(); toast('排期已重置');
  };
}

/* ---------------- 记忆方法说明页 ---------------- */
function memoHtml(){
  var rows = [
    ['① 以考点为单位，不以题为单位',
     '当前题库 ' + BANK.length + ' 题只对应 ' + ANCHOR.order.length + ' 个' + (SRC === 'org' ? '模块' : '考点（锚点）') + '。同一张卡里的题互相印证，背会一张卡等于拿下好几题。所以背题页按' + (SRC === 'org' ? '模块' : '锚点') + '分卡，不按题号。'],
    ['② 三档自评驱动间隔重复',
     '看完一张卡后自评：忘记 → 1 天后必定重现；有点模糊 → 3 天后；记住了 → 间隔按 4→8→16 天递增。系统按 SM-2 变体排期，没人替你判断，自评要诚实，觉得"眼熟"就选模糊。'],
    ['③ 题眼定位法',
     '题干里的红色词是否定词（不、未、非），黄色词是绝对化词（只能、必须、全部、仅），蓝色是数值，紫色是英文术语。判断题九成的坑在红黄两色词上：先圈词，再判对错。'],
    ['④ 坑题标签先看再选',
     '标着「近似干扰」的题，四个选项只差一两个限定词，必须回到题干找限定语；标「概念挪用」的，解析提过那个词，但它不是本题问的点；标「选项绝对化」的，先把带绝对词的划掉。'],
    ['⑤ 单选题的排除顺序',
     '①带绝对化词的先划掉 → ②和答案只差一个限定词的重点核对 → ③解析里没提的直接排除。不要靠印象选"最像正解"的那个。'],
    ['⑥ 多选题只认教材条数',
     '多选题按教材原文列出的条数给分，多选少选都算错。所以记的是"这一条教材列了几项"，不是"哪几个听起来对"。答案行会直接告诉你本次只有几条。'],
    ['⑦ 错题与薄弱考点自动汇聚',
     '答错的题会进错题本，对应' + (SRC === 'org' ? '模块' : '锚点') + '标记为薄弱。左侧「薄弱」筛选器只列这些' + (SRC === 'org' ? '模块' : '锚点') + '，考前两天只刷它。'],
    ['⑧ 一天该背多少',
     '按 30 天周期算：每天新学 ' + Math.max(1, Math.ceil(ANCHOR.order.length / 30)) + '~' + Math.max(2, Math.ceil(ANCHOR.order.length / 15)) + ' 张卡 + 处理当天到期的复习卡，单日 40~60 分钟。前 1/3 天只学新卡，之后复习量会超过新学量，这是正常的，说明间隔重复在起作用。']
  ];
  var h = '<h3 style="margin:0 0 12px">这套背题法怎么用</h3>';
  for (var i=0;i<rows.length;i++){
    h += '<div style="margin-bottom:14px"><div style="font-weight:700;margin-bottom:4px;color:var(--pri)">'+esc(rows[i][0])+'</div>'+
         '<div style="color:var(--tx2);line-height:1.75;font-size:13.5px">'+esc(rows[i][1])+'</div></div>';
  }
  h += '<div style="border-top:1px solid var(--line);padding-top:10px;color:var(--tx3);font-size:12.5px">'+
       '本页内容对应左侧筛选器：' + (SRC === 'org'
         ? '「全部 ' + ANCHOR.order.length + '」是全部模块卡清单，按考频排序；机构题库没有逐题口诀，卡片顶部写的是这个模块考什么。'
         : '必背30 / 必背60 是按考点权重排的前 30、前 60 个锚点，「全部 ' + ANCHOR.order.length + '」是完整清单。') + '</div>';
  return h;
}
(function(){
  var b = $('#recMemoBtn');
  if (!b) return;
  b.addEventListener('click', function(){ if (typeof modal === 'function') modal(memoHtml()); });
})();
/* ---------------- 单题设置浮层（三态：跟随全局 / 开 / 关） ----------------
   这是「全局给默认值、单题可覆盖」的入口：默认不渲染任何控件，
   只有点了卡片角上的 ⋯ 才出现；覆盖过的题在卡顶显示「已自定义 N 项」。 */
function ovPopHtml(q){
  var h = '<div class="ov-h">本题设置<span>只影响第 ' + q.t[0] + q.no + ' 题</span></div>';
  for (var i = 0; i < OVR_KEYS.length; i++){
    var k = OVR_KEYS[i], ov = ovGet(q.id, k), glob = gDef(k);
    h += '<div class="ov-row">';
    h += '<div class="ov-n">' + OVR_LABEL[k] + '<span class="ov-g">全局' + (glob ? '开' : '关') + (ov === null ? '' : ' · 本题已改') + '</span></div>';
    h += '<div class="ov-tri">';
    h += '<button class="' + (ov === null ? 'on' : '') + '" data-ov="' + k + '" data-v="n">跟随全局</button>';
    h += '<button class="' + (ov === 1 ? 'on' : '') + '" data-ov="' + k + '" data-v="1">开</button>';
    h += '<button class="' + (ov === 0 ? 'on' : '') + '" data-ov="' + k + '" data-v="0">关</button>';
    h += '</div></div>';
  }
  var n = ovCount(q.id);
  h += '<div class="ov-f"><span>当前生效：' + (n ? '本题有 ' + n + ' 项自定义' : '全部跟随全局') + '</span>';
  if (n) h += '<button class="btn btn-gh btn-sm" data-ov="__clear">全部恢复跟随</button>';
  h += '</div>';
  return h;
}
var _ovQid = '';
function openOvPop(qid, btn){
  var pop = $('#ovPop'), q = QMAP[qid];
  if (!pop || !q) return;
  _ovQid = qid;
  pop.innerHTML = ovPopHtml(q);
  pop.classList.remove('hidden');
  pop.style.position = 'fixed';
  var r = btn.getBoundingClientRect();
  var vw = window.innerWidth, vh = window.innerHeight, w = 320;
  if (vw <= 560){
    pop.style.left = '8px'; pop.style.right = '8px'; pop.style.width = 'auto';
    pop.style.top = 'auto'; pop.style.bottom = '10px';
  } else {
    pop.style.right = 'auto'; pop.style.bottom = 'auto';
    var left = Math.min(Math.max(8, r.right - w), vw - w - 8);
    var top = r.bottom + 8;
    if (top + 300 > vh) top = Math.max(8, r.top - 300);
    pop.style.width = w + 'px';
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
}
function closeOvPop(){ var pop = $('#ovPop'); if (pop) pop.classList.add('hidden'); _ovQid = ''; }
function bindOvPop(){
  var pop = $('#ovPop');
  if (!pop) return;
  pop.addEventListener('click', function(e){
    var b = e.target.closest('[data-ov]');
    if (!b) return;
    var k = b.dataset.ov;
    if (k === '__clear'){ ovClear(_ovQid); renderRecite(); closeOvPop(); toast('本题已恢复跟随全局'); return; }
    var v = b.dataset.v;
    ovSet(_ovQid, k, v === 'n' ? null : (v === '1' ? 1 : 0));
    var q = QMAP[_ovQid];
    if (q) pop.innerHTML = ovPopHtml(q);
    renderRecite();
  });
  document.addEventListener('click', function(e){
    if (pop.classList.contains('hidden')) return;
    if (pop.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-act="qset"]')) return;
    closeOvPop();
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeOvPop(); });
}
(function(){ bindOvPop(); })();

/* 调试/截图钩子（只读暴露，不改变行为） */
try{ window.__dbg = { QMAP: QMAP, S: S, eff: eff, ovSet: ovSet, ovGet: ovGet, recCommit: recCommit, qCard: qCard, recitePool: recitePool, BANK: BANK }; }catch(e){}


init();
})();
