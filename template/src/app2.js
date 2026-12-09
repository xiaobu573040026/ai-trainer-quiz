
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
  if(S.settings.showExp && q.e){ h+='<div class="fb-exp">'+esc(q.e)+'</div>'; }
  if(q.s){ h+='<div class="fb-src">答案来源：'+esc(q.s)+'</div>'; }
  h+='</div>';
  return h;
}

function renderQ(){
  refreshPool(true);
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
  if(S.settings.autoNext && ok){ setTimeout(function(){ nextQ(); }, 480); }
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
  MODS.forEach(function(m){ S.mods[m]=1; });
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
